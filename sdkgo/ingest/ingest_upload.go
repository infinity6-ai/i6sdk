package ingest

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
)

// UploadProgress represents the progress status of an in-flight upload.
type UploadProgress struct {
	IngestId         string  `json:"ingest_id"`
	Loaded           int64   `json:"loaded"`
	Total            int64   `json:"total"`
	Percent          float64 `json:"percent"`
	CompletedStreams int     `json:"completed_streams"`
	TotalStreams     int     `json:"total_streams"`
	StreamIndex      int     `json:"stream_index"`
}

// UploadResult represents the result of a completed upload operation.
type UploadResult struct {
	IngestId string `json:"ingest_id"`
	Count    int    `json:"count"`
}

// UploadOptions configures a multi-stream ingestion upload.
type UploadOptions struct {
	Dataset    string
	Table      string
	Partitions map[string]string
	Format     Format
	Streams    []StreamItem
	OnProgress func(progress UploadProgress)
	Timeout    time.Duration
	Workers    int
}

// Upload uploads one or more streams in parallel to the ingest service using signed PUT URLs.
func (c *Client) Upload(ctx context.Context, opts UploadOptions) (*UploadResult, error) {
	if opts.Dataset == "" {
		return nil, fmt.Errorf("ingest: dataset is required")
	}
	if opts.Table == "" {
		return nil, fmt.Errorf("ingest: table is required")
	}
	if len(opts.Streams) == 0 {
		return nil, fmt.Errorf("ingest: streams cannot be empty")
	}

	opts.Format.Check()

	count := len(opts.Streams)
	var totalBytesAll int64
	for _, s := range opts.Streams {
		if s.Size > 0 {
			totalBytesAll += s.Size
		}
	}

	urlInfo, err := c.GetUrl(ctx, opts.Dataset, opts.Table, opts.Partitions, count)
	if err != nil {
		return nil, err
	}

	if len(urlInfo.Urls) < count {
		return nil, fmt.Errorf("ingest: server returned %d upload URLs for %d streams", len(urlInfo.Urls), count)
	}

	workers := opts.Workers
	if workers <= 0 {
		workers = count
		if workers > 8 {
			workers = 8
		}
	}

	type uploadJob struct {
		index     int
		stream    StreamItem
		targetUrl string
	}

	jobs := make(chan uploadJob, count)
	for i := 0; i < count; i++ {
		jobs <- uploadJob{
			index:     i,
			stream:    opts.Streams[i],
			targetUrl: urlInfo.Urls[i],
		}
	}
	close(jobs)

	var mu sync.Mutex
	bytesPerStream := make([]int64, count)
	completedStreamsCount := 0

	updateProgress := func(streamIndex int, delta int64) {
		if opts.OnProgress == nil {
			return
		}
		mu.Lock()
		defer mu.Unlock()

		bytesPerStream[streamIndex] += delta
		var totalLoaded int64
		for _, b := range bytesPerStream {
			totalLoaded += b
		}

		pct := 100.0
		if totalBytesAll > 0 {
			pct = (float64(totalLoaded) / float64(totalBytesAll)) * 100.0
		}
		if pct > 100.0 {
			pct = 100.0
		}

		totalReport := totalBytesAll
		if totalReport <= 0 {
			totalReport = totalLoaded
		}

		opts.OnProgress(UploadProgress{
			IngestId:         urlInfo.IngestId,
			Loaded:           totalLoaded,
			Total:            totalReport,
			Percent:          pct,
			CompletedStreams: completedStreamsCount,
			TotalStreams:     count,
			StreamIndex:      streamIndex,
		})
	}

	uploadCtx, cancel := context.WithCancel(ctx)
	if opts.Timeout > 0 {
		uploadCtx, cancel = context.WithTimeout(ctx, opts.Timeout)
	}
	defer cancel()

	contentType := opts.Format.ContentType()
	mustGzip := opts.Format.MustGzip()

	var wg sync.WaitGroup
	var errOnce sync.Once
	var firstErr error

	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for job := range jobs {
				if uploadCtx.Err() != nil {
					return
				}

				pr := &progressReader{
					r: job.stream.Reader,
					onRead: func(n int) {
						updateProgress(job.index, int64(n))
					},
					ctx: uploadCtx,
				}

				var bodyReader io.Reader = pr
				var bodySize int64 = job.stream.Size

				if mustGzip {
					pipeReader, pipeWriter := io.Pipe()
					go func() {
						gw := gzip.NewWriter(pipeWriter)
						var copyErr error
						_, copyErr = io.Copy(gw, pr)
						if closeErr := gw.Close(); copyErr == nil {
							copyErr = closeErr
						}
						if copyErr != nil {
							_ = pipeWriter.CloseWithError(copyErr)
						} else {
							_ = pipeWriter.Close()
						}
					}()

					go func() {
						<-uploadCtx.Done()
						_ = pipeWriter.CloseWithError(uploadCtx.Err())
					}()

					bodyReader = pipeReader
					bodySize = 0
				}

				req := httpzrequest.New(http.MethodPut, job.targetUrl)
				req.SetBody(bodyReader)
				if bodySize > 0 {
					req.Headers.Set("Content-Length", strconv.FormatInt(bodySize, 10))
				}
				if contentType != "" {
					req.Headers.Set("Content-Type", contentType)
				}

				resp, err := c.client.Do(uploadCtx, req)
				if err != nil {
					errOnce.Do(func() {
						firstErr = fmt.Errorf("upload stream %d failed: %w", job.index, err)
						cancel()
					})
					return
				}
				_ = resp.Body.Close()

				if resp.StatusCode < 200 || resp.StatusCode >= 300 {
					errOnce.Do(func() {
						firstErr = fmt.Errorf("upload stream %d returned HTTP %d", job.index, resp.StatusCode)
						cancel()
					})
					return
				}

				mu.Lock()
				completedStreamsCount++
				mu.Unlock()
				updateProgress(job.index, 0)
			}
		}()
	}

	wg.Wait()

	if firstErr != nil {
		return nil, firstErr
	}
	if err := uploadCtx.Err(); err != nil {
		return nil, fmt.Errorf("ingest upload aborted: %w", err)
	}

	return &UploadResult{
		IngestId: urlInfo.IngestId,
		Count:    count,
	}, nil
}

func (c *Client) executeUpload(ctx context.Context, f *ingestzupload.Func) (int, error) {
	if f.Req == nil || f.Req.Input == nil {
		return 400, fmt.Errorf("ingest: upload input is required")
	}

	var streams []StreamItem
	if f.Req.Input.File != "" {
		st, err := FromFile(f.Req.Input.File)
		if err != nil {
			return 400, err
		}
		streams = append(streams, st)
	} else if len(f.Req.Input.Records) > 0 {
		var buf bytes.Buffer
		for _, rec := range f.Req.Input.Records {
			line, err := json.Marshal(rec)
			if err != nil {
				return 400, err
			}
			buf.Write(line)
			buf.WriteByte('\n')
		}
		streams = append(streams, FromBytes(buf.Bytes()))
	}

	var partitions map[string]string
	if f.Req.Partitions != nil {
		partitions = f.Req.Partitions.Partitions
	}

	res, err := c.Upload(ctx, UploadOptions{
		Dataset:    f.Req.Input.Dataset.Get(),
		Table:      f.Req.Input.Table.Get(),
		Partitions: partitions,
		Format:     FormatJsonl,
		Streams:    streams,
	})
	if err != nil {
		return 500, err
	}

	f.Resp = &ingestzupload.Resp{
		Output: &ingestzupload.RespOutput{
			BatchId:      res.IngestId,
			RecordsCount: res.Count,
			Status:       "ok",
		},
	}
	return 200, nil
}
