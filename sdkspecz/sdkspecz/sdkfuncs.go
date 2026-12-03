package sdkspecz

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
	samples RelevanceFuncSamples
}

// SdkFuncs container holding all product workflow function groups.
type SdkFuncs struct {
	relevance *RelevanceFuncs

	Invoker SdkFuncInvokerFunc
	samples FuncSamples
}

var sdkFuncs map[string]sdkfuncz.Func
var sdkFuncGroups map[string]string

func init() {
	sdkFuncs = make(map[string]sdkfuncz.Func)
	sdkFuncGroups = make(map[string]string)

	add := func(grp string, i sdkfuncz.Func) {
		id := i.SdkFuncSpec().Id
		old, ok := sdkFuncs[id]
		if ok {
			panic(fmt.Sprintf("sdkfunc id collision %s: old %T, new %T", id, old, i))
		}
		sdkFuncs[id] = i
		sdkFuncGroups[id] = grp
	}

	for _, fn := range (&SdkFuncs{}).Relevance().Funcs() {
		add("relevance", fn)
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

func FindFunc(id string) (sdkfuncz.Func, bool) {
	ret, ok := sdkFuncs[id]
	return ret, ok
}

func FuncGroup(id string) string {
	grp, ok := sdkFuncGroups[id]
	checker.True(ok, "sdkfunc group not found: %s", id)
	return grp
}

func FindFuncGroup(id string) (string, bool) {
	grp, ok := sdkFuncGroups[id]
	return grp, ok
}
