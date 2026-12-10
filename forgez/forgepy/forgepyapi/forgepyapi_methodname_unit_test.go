package forgepyapi_test

import (
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyapi"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every API, a method that WriteGroupPackage emits on the API's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	apis := forgepyapi.NewSdk().ParseApis(ctx, sdkspecz.Apis()).Apis
	require.NotEmpty(t, apis)

	groups := make(map[string][]*apispecz.Api)
	for _, api := range apis {
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		if grp == "" {
			grp = "misc"
		}
		groups[grp] = append(groups[grp], api)
	}

	for grp, groupApis := range groups {
		out := forgepyapi.WriteGroupPackage(ctx, grp, groupApis)
		for _, api := range groupApis {
			name := forgepyapi.MethodName(api)
			require.Contains(t, out, "    def "+name+"(", "api %s: method %q not on group %q", api.Spec.Id, name, grp)
		}
	}
}
