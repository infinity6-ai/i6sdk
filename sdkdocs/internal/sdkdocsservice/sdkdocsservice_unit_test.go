package sdkdocsservice_test

import (
	"context"
	"io"
	"net/http"
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkdocs/internal/sdkdocsservice"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkDocsService(t *testing.T) {
	ctx := context.Background()
	srv := sdkdocsservice.Start(sdkdocsservice.Options{
		Context:      ctx,
		LocalAddress: "127.0.0.1:0",
	})
	defer srv.Stop()

	require.NotEmpty(t, srv.Address())
	require.NotEmpty(t, srv.Base())

	client := &http.Client{
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}

	// Test GET / redirects to /src/site/index.html
	resp, err := client.Get(srv.Base() + "/")
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusTemporaryRedirect, resp.StatusCode)
	require.Equal(t, "/sdkdocs/index.html", resp.Header.Get("Location"))

	// Test GET static /site/index.html
	respStatic, err := http.Get(srv.Base() + "/sdkdocs/index.html")
	require.NoError(t, err)
	defer respStatic.Body.Close()
	require.Equal(t, http.StatusOK, respStatic.StatusCode)
	bodyStatic, err := io.ReadAll(respStatic.Body)
	require.NoError(t, err)
	require.Contains(t, string(bodyStatic), "Infinity6 SDK Documentation")

	// Test GET disk /src/site/index.html
	// respDisk, err := http.Get(srv.Base() + "/src/site/index.html")
	// require.NoError(t, err)
	// defer respDisk.Body.Close()
	// require.Equal(t, http.StatusOK, respDisk.StatusCode)
	// bodyDisk, err := io.ReadAll(respDisk.Body)
	// require.NoError(t, err)
	// require.Contains(t, string(bodyDisk), "Infinity6 SDK Documentation")
}

func TestUnitSdkDocsServiceStartAndServe(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	srv := sdkdocsservice.Start(sdkdocsservice.Options{
		Context:      ctx,
		LocalAddress: "127.0.0.1:0",
	})

	done := make(chan struct{})
	go func() {
		srv.Serve()
		close(done)
	}()

	resp, err := http.Get(srv.Base() + "/sdkdocs/index.html")
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)

	cancel()
	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("Serve did not unblock after context cancel")
	}
}

func TestUnitSdkDocsServiceListenAndServe(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	srv := sdkdocsservice.Listen(sdkdocsservice.Options{
		Context:      ctx,
		LocalAddress: "127.0.0.1:0",
	})

	done := make(chan struct{})
	go func() {
		srv.Serve()
		close(done)
	}()

	resp, err := http.Get(srv.Base() + "/sdkdocs/index.html")
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)

	cancel()
	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("Serve did not unblock after context cancel")
	}
}
