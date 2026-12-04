package authzme_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzme"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitAuthMe(t *testing.T) {
	fn := &authzme.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "auth-me", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientAuth, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Output)
	})

	t.Run("AuthMeId panic guard", func(t *testing.T) {
		var id authzme.AuthMeId
		require.Panics(t, func() {
			_, _ = id.AuthMe(t.Context(), fn)
		})
	})
}
