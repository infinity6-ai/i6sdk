package forgejsapi_test

import (
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every API, a method that WriteGroupPackage emits on the API's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	apis := forgejsapi.NewSdk().ParseApis(ctx, sdkspecz.Apis()).Apis
	require.NotEmpty(t, apis)

	for _, api := range apis {
		name := forgejsapi.MethodName(api)
		require.NotEmpty(t, name)
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		if grp == "" {
			grp = "dummy"
		}
		pkg := forgejsapi.WriteGroupPackage(ctx, grp, []*apispecz.Api{api})
		require.Contains(t, pkg, "async "+name+"(", "api %s: method %q not on group %q", api.Spec.Id, name, grp)
	}
}
