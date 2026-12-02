package apicollectionz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashattachedrevenue"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashcoverage"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashdisplaymetricsstatus"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashimpactedmetricsbyshowcasecategory"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashimpactedmetricsbysku"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type SdkFuncInvokerFunc func(ctx context.Context, fn sdkfuncz.Func) (int, error)

// RelevanceFuncs groups all recommendation and dashboard analytics for fashion & retail.
type RelevanceFuncs struct {
	inferzrelevancefashionfbt.ProductRelevanceFashionFbtV1Id
	relevancefashiondashattachedrevenue.ProductRelevanceFashionDashAttachedRevenueV1Id
	relevancefashiondashcoverage.ProductRelevanceFashionDashCoverageV1Id
	relevancefashiondashdisplaymetricsstatus.ProductRelevanceFashionDashDisplayMetricsStatusV1Id
	relevancefashiondashfunnel.ProductRelevanceFashionDashFunnelV1Id
	relevancefashiondashimpactedmetricsbyshowcasecategory.ProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Id
	relevancefashiondashimpactedmetricsbysku.ProductRelevanceFashionDashImpactedMetricsBySkuV1Id
	relevancefashiondashlistshowcasecategories.ProductRelevanceFashionDashListShowcaseCategoriesV1Id

	Invoker SdkFuncInvokerFunc
	Samples RelevanceFuncSamples
}

// SdkFuncs container holding all product workflow function groups.
type SdkFuncs struct {
	relevance *RelevanceFuncs

	Invoker SdkFuncInvokerFunc
	Samples FuncSamples
}

var sdkFuncs map[string]sdkfuncz.Func

func init() {
	sdkFuncs = make(map[string]sdkfuncz.Func)

	add := func(i sdkfuncz.Func) {
		id := i.SdkFuncSpec().Id
		old, ok := sdkFuncs[id]
		if ok {
			panic(fmt.Sprintf("sdkfunc id collision %s: old %T, new %T", id, old, i))
		}
		sdkFuncs[id] = i
	}

	for _, fn := range (&SdkFuncs{}).List() {
		add(fn)
	}
}

func Funcs() []sdkfuncz.Func {
	return (&SdkFuncs{}).List()
}

func SdkFunc(id string) sdkfuncz.Func {
	ret, ok := sdkFuncs[id]
	checker.True(ok, "sdkfunc not found: %s", id)
	return ret
}
