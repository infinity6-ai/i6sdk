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
	sdk := forgepysdkfunc.NewSdk()
	var fns []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		fns = append(fns, sdk.ParseDashFunc(ctx, fn))
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		fns = append(fns, sdk.ParseInferFunc(ctx, fn))
	}
	require.NotEmpty(t, fns)

	groups := make(map[string][]*forgesdkfunc.SdkFunc)
	for _, fn := range fns {
		grp, ok := sdkspecz.FindDashFuncGroup(fn.Spec.Id)
		if !ok {
			grp, ok = sdkspecz.FindInferFuncGroup(fn.Spec.Id)
		}
		if !ok || grp == "" {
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
