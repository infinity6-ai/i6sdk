package sdkspecz_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkFuncs(t *testing.T) {
	funcs := sdkspecz.Funcs()
	require.NotEmpty(t, funcs)

	f := sdkspecz.SdkFunc("relevance-fashion-fbt")
	require.NotNil(t, f)
	require.Equal(t, "relevance-fashion-fbt", f.SdkFuncSpec().Id)
	require.Equal(t, "v1", f.SdkFuncSpec().Version)
	require.Equal(t, sdkfuncz.TypClientInfer, f.SdkFuncSpec().Typ)

	// Test aliases
	sdkFuncs := sdkspecz.Funcs()
	require.Equal(t, len(funcs), len(sdkFuncs))

	sdkFunc := sdkspecz.SdkFunc("relevance-fashion-fbt")
	require.Equal(t, f, sdkFunc)

	foundFn, ok := sdkspecz.FindFunc("relevance-fashion-fbt")
	require.True(t, ok)
	require.Equal(t, f, foundFn)

	_, ok = sdkspecz.FindFunc("non-existent-func")
	require.False(t, ok)
}

func TestUnitFuncGroup(t *testing.T) {
	require.Equal(t, "relevance", sdkspecz.FuncGroup("relevance-fashion-fbt"))
	require.Equal(t, "relevance", sdkspecz.FuncGroup("relevance-fashion-dash-funnel"))
	require.Equal(t, "infer", sdkspecz.FuncGroup("infer-run"))
	require.Equal(t, "infer", sdkspecz.FuncGroup("infer-metadata"))
	require.Equal(t, "dash", sdkspecz.FuncGroup("dash-query"))
	require.Equal(t, "ingest", sdkspecz.FuncGroup("ingest-upload"))
	require.Equal(t, "tokens", sdkspecz.FuncGroup("tokens-access"))
	require.Equal(t, "tokens", sdkspecz.FuncGroup("tokens-ingest"))
	require.Equal(t, "tokens", sdkspecz.FuncGroup("tokens-register"))
	require.Equal(t, "auth", sdkspecz.FuncGroup("auth-sign-in"))
	require.Equal(t, "auth", sdkspecz.FuncGroup("auth-sign-out"))
	require.Equal(t, "auth", sdkspecz.FuncGroup("auth-sign-up"))
	require.Equal(t, "auth", sdkspecz.FuncGroup("auth-me"))

	// Unknown func panics in FuncGroup (programmer error)
	require.Panics(t, func() {
		_ = sdkspecz.FuncGroup("non-existent-func")
	})

	// FindFuncGroup safely returns false without panic
	grp, ok := sdkspecz.FindFuncGroup("non-existent-func")
	require.False(t, ok)
	require.Empty(t, grp)

	for _, fn := range sdkspecz.Funcs() {
		spec := fn.SdkFuncSpec()
		grp := sdkspecz.FuncGroup(spec.Id)
		require.NotEmpty(t, grp, "func %s must have a registered group", spec.Id)
	}
}
