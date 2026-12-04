package sdkfuncz_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkFuncTyp(t *testing.T) {
	t.Run("Execution types are defined and distinct", func(t *testing.T) {
		types := []sdkfuncz.Typ{
			sdkfuncz.TypClientInfer,
			sdkfuncz.TypClientQuery,
			sdkfuncz.TypClientIngest,
			sdkfuncz.TypClientAuth,
			sdkfuncz.TypClientTokens,
		}
		seen := make(map[sdkfuncz.Typ]bool)
		for _, typ := range types {
			require.NotEmpty(t, string(typ))
			require.False(t, seen[typ], "duplicate type: %s", typ)
			seen[typ] = true
		}
	})

	t.Run("UnimplementedFunc panics as expected", func(t *testing.T) {
		var u sdkfuncz.UnimplementedFunc
		require.Panics(t, func() {
			_ = u.SdkFuncSpec()
		})
		require.Panics(t, func() {
			_ = u.SdkFuncDataRefs()
		})
	})
}
