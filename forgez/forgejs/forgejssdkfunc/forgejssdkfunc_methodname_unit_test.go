package forgejssdkfunc_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

// TestUnitMethodName checks that MethodName gives, for every function, a method that Write emits on the function's group class.
func TestUnitMethodName(t *testing.T) {
	ctx := t.Context()
	fns := forgejssdkfunc.NewSdk().ParseSdkFuncs(ctx, sdkspecz.Funcs()).SdkFuncs
	require.NotEmpty(t, fns)
	out := forgejssdkfunc.Write(ctx, fns)

	for _, fn := range fns {
		grp := sdkspecz.FuncGroup(fn.Spec.Id)
		start := strings.Index(out, "class "+strings.Title(grp)+"Funcs {")
		require.GreaterOrEqual(t, start, 0, "group class for %s", fn.Spec.Id)
		block := out[start:]
		block = block[:strings.Index(block, "\n}\n")]
		name := forgejssdkfunc.MethodName(fn)
		require.Contains(t, block, "  async "+name+"(", "func %s: method %q not on group %q", fn.Spec.Id, name, grp)
	}
}
