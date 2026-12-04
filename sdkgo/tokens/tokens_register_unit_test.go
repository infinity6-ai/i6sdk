package tokens_test

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokens"
	"github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensRegister(t *testing.T) {
	ctx := t.Context()

	t.Run("Execute registers Ed25519 dataset robot key", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		_, privKey, err := ed25519.GenerateKey(rand.Reader)
		require.NoError(t, err)
		privKeyB64 := base64.RawURLEncoding.EncodeToString(privKey)

		fn := &tokenzregister.Func{
			Req: &tokenzregister.Req{
				Input: &tokenzregister.ReqInput{
					Token:   privKeyB64,
					Dataset: "test-ds",
				},
			},
		}

		status, err := mgr.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Equal(t, "dataset_refresh", fn.Resp.Output.Type)
		require.Equal(t, "test-ds", fn.Resp.Output.Dataset)
		require.Equal(t, "test-ds", fn.Resp.Output.Target)

		savedKey, err := mgr.GetDatasetRefreshToken(ctx, "test-ds")
		require.NoError(t, err)
		require.Equal(t, privKeyB64, savedKey)
	})

	t.Run("Execute registers offline dataset bearer token", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"none"}`))
		payload := base64.RawURLEncoding.EncodeToString([]byte(`{"dataset":"bearer-ds","exp":1895000000}`))
		jwt := fmt.Sprintf("%s.%s.sig", header, payload)

		fn := &tokenzregister.Func{
			Req: &tokenzregister.Req{
				Input: &tokenzregister.ReqInput{
					Token:   jwt,
					Offline: true,
				},
			},
		}

		status, err := mgr.Execute(ctx, fn)
		require.NoError(t, err)
		require.Equal(t, 200, status)
		require.NotNil(t, fn.Resp)
		require.NotNil(t, fn.Resp.Output)
		require.Equal(t, "dataset_bearer", fn.Resp.Output.Type)
		require.Equal(t, "bearer-ds", fn.Resp.Output.Dataset)
	})

	t.Run("Manager.Register convenience method", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		_, privKey, err := ed25519.GenerateKey(rand.Reader)
		require.NoError(t, err)
		privKeyB64 := base64.RawURLEncoding.EncodeToString(privKey)

		res, err := mgr.Register(ctx, privKeyB64, tokens.IngestOptions{Dataset: "conv-ds"})
		require.NoError(t, err)
		require.Equal(t, tokens.TokenTypeDatasetRefresh, res.Type)
		require.Equal(t, "conv-ds", res.Dataset)
	})

	t.Run("Execute returns 400 when input is missing or token is empty", func(t *testing.T) {
		store := tokenstore.NewMemory()
		mgr := tokens.New(tokens.ManagerOptions{Store: store})

		// Missing req
		status, err := mgr.Execute(ctx, &tokenzregister.Func{})
		require.Error(t, err)
		require.Equal(t, 400, status)

		// Empty token
		status, err = mgr.Execute(ctx, &tokenzregister.Func{
			Req: &tokenzregister.Req{
				Input: &tokenzregister.ReqInput{
					Token: "   ",
				},
			},
		})
		require.Error(t, err)
		require.Equal(t, 400, status)
	})
}
