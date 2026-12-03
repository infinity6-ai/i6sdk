package apicollectionz_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkFuncs(t *testing.T) {
	funcs := apicollectionz.Funcs()
	require.NotEmpty(t, funcs)

	f := apicollectionz.SdkFunc("product-relevance-fashion-fbt")
	require.NotNil(t, f)
	require.Equal(t, "product-relevance-fashion-fbt", f.SdkFuncSpec().Id)
	require.Equal(t, "v1", f.SdkFuncSpec().Version)
	require.Equal(t, sdkfuncz.TypClientInfer, f.SdkFuncSpec().Typ)

	// Test aliases
	sdkFuncs := apicollectionz.Funcs()
	require.Equal(t, len(funcs), len(sdkFuncs))

	sdkFunc := apicollectionz.SdkFunc("product-relevance-fashion-fbt")
	require.Equal(t, f, sdkFunc)
}

func TestUnitSdkFuncsMethodShadowing(t *testing.T) {
	called := false
	funcs := &apicollectionz.SdkFuncs{
		Invoker: func(ctx context.Context, fn sdkfuncz.Func) (int, error) {
			called = true
			return 200, nil
		},
	}

	code, err := funcs.ProductRelevanceFashionFbtV1(context.Background(), &inferzrelevancefashionfbt.Func{})
	require.NoError(t, err)
	require.Equal(t, 200, code)
	require.True(t, called)
}

func TestUnitSdkFuncsGroupAccessors(t *testing.T) {
	calledId := ""
	funcs := apicollectionz.NewFuncs(func(ctx context.Context, fn sdkfuncz.Func) (int, error) {
		calledId = fn.SdkFuncSpec().Id
		return 201, nil
	})

	require.NotNil(t, funcs.Relevance())

	// Test Relevance group cleaned method
	code, err := funcs.Relevance().FashionFbtV1(context.Background(), &inferzrelevancefashionfbt.Func{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "product-relevance-fashion-fbt", calledId)

	// Test Relevance Funcs listing
	relFuncs := funcs.Relevance().Funcs()
	require.NotEmpty(t, relFuncs)
	require.Equal(t, len(relFuncs), len(funcs.List()))
}

func TestUnitFuncGroup(t *testing.T) {
	require.Equal(t, "relevance", apicollectionz.FuncGroup("product-relevance-fashion-fbt"))
	require.Equal(t, "relevance", apicollectionz.FuncGroup("product-relevance-fashion-dash-funnel"))
	require.Equal(t, "", apicollectionz.FuncGroup("non-existent-func"))

	for _, fn := range apicollectionz.Funcs() {
		spec := fn.SdkFuncSpec()
		grp := apicollectionz.FuncGroup(spec.Id)
		require.NotEmpty(t, grp, "func %s must have a registered group", spec.Id)
	}
}
