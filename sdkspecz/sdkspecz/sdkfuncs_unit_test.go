package sdkspecz_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignin"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzaccess"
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

func TestUnitSdkFuncsMethodShadowing(t *testing.T) {
	called := false
	funcs := &sdkspecz.SdkFuncs{
		Invoker: func(ctx context.Context, fn sdkfuncz.Func) (int, error) {
			called = true
			return 200, nil
		},
	}

	code, err := funcs.RelevanceFashionFbtV1(context.Background(), &inferzrelevancefashionfbt.Func{})
	require.NoError(t, err)
	require.Equal(t, 200, code)
	require.True(t, called)
}

func TestUnitSdkFuncsGroupAccessors(t *testing.T) {
	calledId := ""
	funcs := sdkspecz.NewFuncs(func(ctx context.Context, fn sdkfuncz.Func) (int, error) {
		calledId = fn.SdkFuncSpec().Id
		return 201, nil
	})

	require.NotNil(t, funcs.Relevance())
	require.NotNil(t, funcs.Infer())
	require.NotNil(t, funcs.Dash())
	require.NotNil(t, funcs.Ingest())
	require.NotNil(t, funcs.Tokens())
	require.NotNil(t, funcs.Auth())

	// Test Relevance group cleaned method
	code, err := funcs.Relevance().FashionFbtV1(context.Background(), &inferzrelevancefashionfbt.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "relevance-fashion-fbt", calledId)

	// Test Infer group cleaned method
	code, err = funcs.Infer().Run(context.Background(), &inferzrun.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "infer-run", calledId)

	// Test Dash group cleaned method
	code, err = funcs.Dash().Query(context.Background(), &dashzquery.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "dash-query", calledId)

	// Test Ingest group cleaned method
	code, err = funcs.Ingest().Upload(context.Background(), &ingestzupload.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "ingest-upload", calledId)

	// Test Tokens group cleaned method
	code, err = funcs.Tokens().Access(context.Background(), &tokenzaccess.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "tokens-access", calledId)

	// Test Auth group cleaned method
	code, err = funcs.Auth().SignIn(context.Background(), &authzsignin.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "auth-sign-in", calledId)

	// Test Relevance Funcs listing
	relFuncs := funcs.Relevance().Funcs()
	require.NotEmpty(t, relFuncs)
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
