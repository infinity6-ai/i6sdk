package authzsignout_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignout"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitAuthSignOut(t *testing.T) {
	fn := &authzsignout.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "auth-sign-out", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientAuth, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Output)
	})

	t.Run("AuthSignOutId panic guard", func(t *testing.T) {
		var id authzsignout.AuthSignOutId
		require.Panics(t, func() {
			_, _ = id.AuthSignOut(t.Context(), fn)
		})
	})
}
