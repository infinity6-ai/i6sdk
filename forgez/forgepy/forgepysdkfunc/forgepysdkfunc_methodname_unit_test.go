package forgepysdkfunc_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every function, a method that Write emits on the function's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	fns := forgepysdkfunc.NewSdk().ParseSdkFuncs(ctx, sdkspecz.Funcs()).SdkFuncs
	require.NotEmpty(t, fns)
	out := forgepysdkfunc.Write(ctx, fns)

	for _, fn := range fns {
		grp := sdkspecz.FuncGroup(fn.Spec.Id)
		start := strings.Index(out, "\nclass "+strings.Title(grp)+"Funcs:")
		require.GreaterOrEqual(t, start, 0, "group class for %s", fn.Spec.Id)
		block := out[start+1:]
		if end := strings.Index(block, "\nclass "); end >= 0 {
			block = block[:end]
		}
		name := forgepysdkfunc.MethodName(fn)
		require.Contains(t, block, "    def "+name+"(", "func %s: method %q not on group %q", fn.Spec.Id, name, grp)
	}
}
