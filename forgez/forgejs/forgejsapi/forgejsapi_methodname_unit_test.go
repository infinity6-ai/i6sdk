package forgejsapi_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every API, its file and a method on the API's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	apis := forgejsapi.NewSdk().ParseApis(ctx, sdkspecz.Apis()).Apis
	require.NotEmpty(t, apis)
	files := forgejsapi.WriteFiles(ctx, apis)

	for _, api := range apis {
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		require.Contains(t, files, "apis/"+grp+"/"+forgejsapi.MethodName(api)+".js")
		out := files["apis/"+grp+"/index.js"]
		start := strings.Index(out, "class "+strings.Title(grp)+"Apis {")
		require.GreaterOrEqual(t, start, 0, "group class for %s", api.Spec.Id)
		block := out[start:]
		block = block[:strings.Index(block, "\n}\n")]
		name := forgejsapi.MethodName(api)
		require.Contains(t, block, "  async "+name+"(", "api %s: method %q not on group %q", api.Spec.Id, name, grp)
	}
}
