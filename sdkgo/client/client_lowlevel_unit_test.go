package client_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/stretchr/testify/require"
)

func TestUnitClientLowlevel(t *testing.T) {
	ctx := t.Context()

	cli, err := client.New(ctx)
	require.NoError(t, err)
	require.NotNil(t, cli)

	lowlevel := cli.Lowlevel()
	require.NotNil(t, lowlevel)

	t.Run("Infer capability", func(t *testing.T) {
		got := lowlevel.Infer()
		require.NotNil(t, got)
	})

	t.Run("Dash capability", func(t *testing.T) {
		got := lowlevel.Dash()
		require.NotNil(t, got)
	})

	t.Run("Downloader capability", func(t *testing.T) {
		got := lowlevel.Downloader()
		require.NotNil(t, got)
	})

	t.Run("Cache capability", func(t *testing.T) {
		got := lowlevel.Cache()
		require.NotNil(t, got)
	})

	t.Run("Statecache capability", func(t *testing.T) {
		got := lowlevel.Statecache()
		require.NotNil(t, got)
		require.NotNil(t, cli.Statecache())
	})
}
