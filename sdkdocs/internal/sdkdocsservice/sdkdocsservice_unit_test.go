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
	require.Contains(t, string(bodyStatic), "Infinity6 SDK Reference")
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

func TestUnitSdkDocsServiceGeneratedDocs(t *testing.T) {
	srv := sdkdocsservice.Start(sdkdocsservice.Options{
		Context:      context.Background(),
		LocalAddress: "127.0.0.1:0",
	})
	defer srv.Stop()

	type testScenario struct {
		path string
		want string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		resp, err := http.Get(srv.Base() + s.path)
		require.NoError(t, err)
		defer resp.Body.Close()
		require.Equal(t, http.StatusOK, resp.StatusCode, s.path)
		body, err := io.ReadAll(resp.Body)
		require.NoError(t, err)
		require.Contains(t, string(body), s.want)
	}

	t.Run("Serves the stylesheet", func(t *testing.T) {
		check(t, testScenario{path: "/sdkdocs/docs.css", want: "#sidebar"})
	})

	t.Run("Index links the stylesheet and lists pages", func(t *testing.T) {
		check(t, testScenario{path: "/sdkdocs/index.html", want: `<link rel="stylesheet" href="/sdkdocs/docs.css">`})
		check(t, testScenario{path: "/sdkdocs/index.html", want: `<nav id="sidebar" aria-label="Documentation">`})
		check(t, testScenario{path: "/sdkdocs/search.json", want: `"k":"API"`})
		check(t, testScenario{path: "/sdkdocs/search.js", want: "search.json"})
		check(t, testScenario{path: "/sdkdocs/nav.js", want: "nav-toggle"})
	})

	t.Run("Serves a generated function page", func(t *testing.T) {
		check(t, testScenario{path: "/sdkdocs/docfuncs/relevance/relevance-fashion-fbt.html", want: "skus[].sku_id"})
	})
}
