package authzsignup_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignup"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitAuthSignUp(t *testing.T) {
	fn := &authzsignup.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "auth-sign-up", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientAuth, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Output)
	})

	t.Run("AuthSignUpId panic guard", func(t *testing.T) {
		var id authzsignup.AuthSignUpId
		require.Panics(t, func() {
			_, _ = id.AuthSignUp(t.Context(), fn)
		})
	})
}
