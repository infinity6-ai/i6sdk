package cmdgetsqlite

import (
	"context"
	"database/sql"
	"fmt"
	"io"
	"os"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapigetsqlite"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/statecachez/statecachename"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/storeid"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/spf13/cobra"
	_ "modernc.org/sqlite"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'get-sqlite' command under 'statecache'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag string
		nameFlag    string
		storeIdFlag string
		outputFlag  string
		queryFlag   string
		preloadFlag float64
	)

	cmd := &cobra.Command{
		Use:   "get-sqlite",
		Short: "Download, cache, and query a state cache SQLite database",
		Long: `Downloads and caches the SQLite database file for a given dataset, cache name, and store ID.
Optionally writes the database file to an output path (--output) or executes a SQL query (--query) against it.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			if nameFlag == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("name is required; specify --name"))
			}
			if storeIdFlag == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("store-id is required; specify --store-id"))
			}

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			targetDataset, err := cliconfig.ResolveDataset(datasetFlag, cfg, c)
			if err != nil {
				return err
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			var ds lakedsz.Dataset
			if err := checked.Set(&ds, targetDataset); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid dataset %q: %w", targetDataset, err))
			}

			sid, err := storeid.Parse(storeIdFlag)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid store_id %q: %w", storeIdFlag, err))
			}

			cName, err := statecachename.Parse(nameFlag)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid name %q: %w", nameFlag, err))
			}

			dl := cli.Lowlevel().Downloader()
			if dl == nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("downloader is not configured on client"))
			}

			cacheName := statecacheapigetsqlite.CacheID(ds, sid, cName) + "-sqlite"
			preload := preloadFlag
			if preload <= 0 {
				preload = 300.0
			}

			cachedPath, ok := dl.GetFresh(c, cacheName, preload)
			if !ok {
				var token string
				if cli.Tokens() != nil {
					token, _ = cli.Tokens().GetValidDatasetAccessToken(c, targetDataset)
				}

				baseUrlStr := ""
				if cli.DecsuiteUrl() != nil {
					baseUrlStr = cli.DecsuiteUrl().String()
				}
				urlStr := fmt.Sprintf("%s/api/statecache/dataset/%s/statecache/%s/sqlite?store_id=%s",
					baseUrlStr,
					ds.String(),
					cName.String(),
					sid.String(),
				)

				var headers map[string]string
				if token != "" {
					headers = map[string]string{
						"Authorization": "Bearer " + token,
					}
				}

				var err error
				cachedPath, err = dl.Update(c, cacheName, urlStr, preload, downloader.BootstrapSqlite, headers)
				if err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("statecache download failed: %w", err))
				}
			}

			fileInfo, err := os.Stat(cachedPath)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to inspect cached file: %w", err))
			}

			if outputFlag != "" {
				if err := copyFile(cachedPath, outputFlag); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to copy database to output file %s: %w", outputFlag, err))
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			if queryFlag != "" {
				db, err := sql.Open("sqlite", cachedPath)
				if err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to open sqlite database: %w", err))
				}
				defer db.Close()

				queryData, err := executeQuery(c, db, queryFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to execute query %q: %w", queryFlag, err))
				}

				return outfmt.Render(cmd.OutOrStdout(), format, queryData)
			}

			data := outfmt.Data{
				Headers: []string{"Dataset", "Name", "Store ID", "Path", "Size (Bytes)"},
				Rows: [][]string{
					{targetDataset, nameFlag, storeIdFlag, cachedPath, fmt.Sprintf("%d", fileInfo.Size())},
				},
				JSON: map[string]any{
					"dataset":    targetDataset,
					"name":       nameFlag,
					"store_id":   storeIdFlag,
					"path":       cachedPath,
					"size_bytes": fileInfo.Size(),
				},
				QuietId: []string{cachedPath},
			}

			if outputFlag != "" {
				data.Headers = append(data.Headers, "Output")
				data.Rows[0] = append(data.Rows[0], outputFlag)
				data.JSON.(map[string]any)["output"] = outputFlag
				data.QuietId = []string{outputFlag}
			}

			logger.Debug(c, "statecache-get-sqlite-complete", map[string]any{
				"dataset":    targetDataset,
				"name":       nameFlag,
				"store_id":   storeIdFlag,
				"size_bytes": fileInfo.Size(),
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Dataset identifier (defaults to profile default dataset)")
	cmd.Flags().StringVar(&nameFlag, "name", "", "Objective or custom cache name")
	cmd.Flags().StringVar(&storeIdFlag, "store-id", "", "Store identifier")
	cmd.Flags().StringVarP(&outputFlag, "output", "o", "", "Destination file path to copy the downloaded SQLite file")
	cmd.Flags().StringVarP(&queryFlag, "query", "q", "", "SQL query to execute against the SQLite database")
	cmd.Flags().Float64Var(&preloadFlag, "preload", 300.0, "Cache revalidation time-to-live in seconds")

	return cmd
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return fmt.Errorf("failed to open source file: %w", err)
	}
	defer in.Close()

	out, err := os.Create(dst)
	if err != nil {
		return fmt.Errorf("failed to create destination file: %w", err)
	}
	defer out.Close()

	if _, err := io.Copy(out, in); err != nil {
		return fmt.Errorf("failed to copy file contents: %w", err)
	}
	return nil
}

func executeQuery(ctx context.Context, db *sql.DB, query string) (outfmt.Data, error) {
	rows, err := db.QueryContext(ctx, query)
	if err != nil {
		return outfmt.Data{}, fmt.Errorf("query execution failed: %w", err)
	}
	defer rows.Close()

	columns, err := rows.Columns()
	if err != nil {
		return outfmt.Data{}, fmt.Errorf("failed to read columns: %w", err)
	}

	var allRows [][]string
	var jsonList []map[string]any

	for rows.Next() {
		values := make([]any, len(columns))
		valuePtrs := make([]any, len(columns))
		for i := range values {
			valuePtrs[i] = &values[i]
		}

		if err := rows.Scan(valuePtrs...); err != nil {
			return outfmt.Data{}, fmt.Errorf("failed to scan row: %w", err)
		}

		strRow := make([]string, len(columns))
		jsonRow := make(map[string]any)

		for i, col := range columns {
			val := values[i]
			if val == nil {
				strRow[i] = "NULL"
				jsonRow[col] = nil
			} else if b, ok := val.([]byte); ok {
				strRow[i] = string(b)
				jsonRow[col] = string(b)
			} else {
				strRow[i] = fmt.Sprintf("%v", val)
				jsonRow[col] = val
			}
		}

		allRows = append(allRows, strRow)
		jsonList = append(jsonList, jsonRow)
	}

	return outfmt.Data{
		Headers: columns,
		Rows:    allRows,
		JSON:    jsonList,
	}, nil
}
