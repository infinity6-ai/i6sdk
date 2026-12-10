package forgepysdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every function, a method that WriteGroupPackage emits on the function's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	fns := forgepysdkfunc.NewSdk().ParseSdkFuncs(ctx, sdkspecz.Funcs()).SdkFuncs
	require.NotEmpty(t, fns)

	groups := make(map[string][]*forgesdkfunc.SdkFunc)
	for _, fn := range fns {
		grp := sdkspecz.FuncGroup(fn.Spec.Id)
		if grp == "" {
			grp = "relevance"
		}
		groups[grp] = append(groups[grp], fn)
	}

	for grp, groupFuncs := range groups {
		out := forgepysdkfunc.WriteGroupPackage(ctx, grp, groupFuncs)
		for _, fn := range groupFuncs {
			name := forgepysdkfunc.MethodName(fn)
			require.Contains(t, out, "    def "+name+"(", "func %s: method %q not on group %q", fn.Spec.Id, name, grp)
		}
	}
}
