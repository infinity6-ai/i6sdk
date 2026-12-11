package ingest_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/httpz/httpzclient"
	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitIngestClient(t *testing.T) {
	ctx := context.Background()

	t.Run("New creates client with provided or default http client", func(t *testing.T) {
		apis := &sdkspecz.SdkApis{}
		hzClient := httpzclient.New(ctx, httpzclient.Options{})

		client := ingest.New(ctx, ingest.Options{
			Apis:   apis,
			Client: hzClient,
		})

		require.NotNil(t, client)
		require.Equal(t, hzClient, client.Client())
	})

	t.Run("New creates default http client when omitted", func(t *testing.T) {
		client := ingest.New(ctx, ingest.Options{})
		require.NotNil(t, client)
		require.NotNil(t, client.Client())
	})
}
