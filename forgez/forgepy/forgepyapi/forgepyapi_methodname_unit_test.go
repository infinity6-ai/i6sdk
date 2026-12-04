package forgepyapi_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyapi"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every API, a method that Write emits on the API's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	apis := forgepyapi.NewSdk().ParseApis(ctx, sdkspecz.Apis()).Apis
	require.NotEmpty(t, apis)
	out := forgepyapi.Write(ctx, apis)

	for _, api := range apis {
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		start := strings.Index(out, "\nclass "+strings.Title(grp)+"Apis:")
		require.GreaterOrEqual(t, start, 0, "group class for %s", api.Spec.Id)
		block := out[start+1:]
		if end := strings.Index(block, "\nclass "); end >= 0 {
			block = block[:end]
		}
		name := forgepyapi.MethodName(api)
		require.Contains(t, block, "    def "+name+"(", "api %s: method %q not on group %q", api.Spec.Id, name, grp)
	}
}
