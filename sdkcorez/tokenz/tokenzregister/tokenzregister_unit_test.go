package tokenzregister_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
	"github.com/stretchr/testify/require"
)

func TestUnitTokensRegister(t *testing.T) {
	fn := &tokenzregister.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "tokens-register", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientTokens, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Output)
	})

	t.Run("TokensRegisterId panic guard", func(t *testing.T) {
		var id tokenzregister.TokensRegisterId
		require.Panics(t, func() {
			_, _ = id.TokensRegister(t.Context(), fn)
		})
	})
}
