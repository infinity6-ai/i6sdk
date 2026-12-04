package tokenzingest_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzingest"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensIngest(t *testing.T) {
	fn := &tokenzingest.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "tokens-ingest", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientTokens, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Output)
	})

	t.Run("TokensIngestId panic guard", func(t *testing.T) {
		var id tokenzingest.TokensIngestId
		require.Panics(t, func() {
			_, _ = id.TokensIngest(t.Context(), fn)
		})
	})
}
