package sdkspecz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzmetadata"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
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

// InferFuncs groups all machine learning model inference and inspection functions.
type InferFuncs struct {
	inferzrun.InferRunId
	inferzmetadata.InferMetadataId

	Invoker SdkFuncInvokerFunc
	samples InferFuncSamples
}

// DashFuncs groups all analytical SQLite dashboard queries.
type DashFuncs struct {
	dashzquery.DashQueryId

	Invoker SdkFuncInvokerFunc
	samples DashFuncSamples
}

// RelevanceFuncs groups all recommendation and dashboard analytics for fashion & retail.
type RelevanceFuncs struct {
	inferzrelevancefashionfbt.RelevanceFashionFbtV1Id
	relevancefashiondashattachedrevenue.RelevanceFashionDashAttachedRevenueV1Id
	relevancefashiondashcoverage.RelevanceFashionDashCoverageV1Id
	relevancefashiondashdisplaymetricsstatus.RelevanceFashionDashDisplayMetricsStatusV1Id
	relevancefashiondashfunnel.RelevanceFashionDashFunnelV1Id
	relevancefashiondashimpactedmetricsbyshowcasecategory.RelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Id
	relevancefashiondashimpactedmetricsbysku.RelevanceFashionDashImpactedMetricsBySkuV1Id
	relevancefashiondashlistshowcasecategories.RelevanceFashionDashListShowcaseCategoriesV1Id

	Invoker SdkFuncInvokerFunc
	samples RelevanceFuncSamples
}

// SdkFuncs container holding all product workflow function groups.
type SdkFuncs struct {
	relevance *RelevanceFuncs
	infer     *InferFuncs
	dash      *DashFuncs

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
	for _, fn := range (&SdkFuncs{}).Infer().Funcs() {
		add("infer", fn)
	}
	for _, fn := range (&SdkFuncs{}).Dash().Funcs() {
		add("dash", fn)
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
