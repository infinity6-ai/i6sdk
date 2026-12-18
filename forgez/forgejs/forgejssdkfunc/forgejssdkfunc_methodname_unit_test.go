package forgejssdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every function, a method that WriteGroupPackage emits on the function's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	sdk := forgejssdkfunc.NewSdk()
	var fns []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		fns = append(fns, sdk.ParseDashFunc(ctx, fn))
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		fns = append(fns, sdk.ParseInferFunc(ctx, fn))
	}
	require.NotEmpty(t, fns)

	for _, fn := range fns {
		name := forgejssdkfunc.MethodName(fn)
		require.NotEmpty(t, name)
		grp, ok := sdkspecz.FindDashFuncGroup(fn.Spec.Id)
		if !ok {
			grp, ok = sdkspecz.FindInferFuncGroup(fn.Spec.Id)
		}
		if !ok || grp == "" {
			grp = "relevance"
		}
		pkg := forgejssdkfunc.WriteGroupPackage(ctx, grp, []*forgesdkfunc.SdkFunc{fn})
		require.Contains(t, pkg, "async "+name+"(", "func %s: method %q not on group %q", fn.Spec.Id, name, grp)
	}
}
