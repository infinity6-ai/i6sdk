package sdkspecz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashattachedrevenue"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashcoverage"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashdisplaymetricsstatus"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashimpactedmetricsbyshowcasecategory"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashimpactedmetricsbysku"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
)

type DashFuncInvokerFunc func(ctx context.Context, fn dashfuncz.DashFunc) (int, error)

// RelevanceDashFuncs groups all analytical SQLite dashboard queries for fashion & retail.
type RelevanceDashFuncs struct {
	relevancefashiondashattachedrevenue.RelevanceFashionDashAttachedRevenueV1Id
	relevancefashiondashcoverage.RelevanceFashionDashCoverageV1Id
	relevancefashiondashdisplaymetricsstatus.RelevanceFashionDashDisplayMetricsStatusV1Id
	relevancefashiondashfunnel.RelevanceFashionDashFunnelV1Id
	relevancefashiondashimpactedmetricsbyshowcasecategory.RelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Id
	relevancefashiondashimpactedmetricsbysku.RelevanceFashionDashImpactedMetricsBySkuV1Id
	relevancefashiondashlistshowcasecategories.RelevanceFashionDashListShowcaseCategoriesV1Id

	Invoker DashFuncInvokerFunc
	samples RelevanceDashFuncSamples
}

// SdkDashFuncs container holding all analytical dashboard function groups.
type SdkDashFuncs struct {
	relevance *RelevanceDashFuncs

	Invoker DashFuncInvokerFunc
	samples SdkDashFuncSamples
}

var dashFuncs map[string]dashfuncz.DashFunc
var dashFuncGroups map[string]string

func init() {
	dashFuncs = make(map[string]dashfuncz.DashFunc)
	dashFuncGroups = make(map[string]string)

	add := func(grp string, i dashfuncz.DashFunc) {
		id := i.DashSpec().Id
		old, ok := dashFuncs[id]
		if ok {
			panic(fmt.Sprintf("dash func id collision %s: old %T, new %T", id, old, i))
		}
		dashFuncs[id] = i
		dashFuncGroups[id] = grp
	}

	for _, fn := range (&SdkDashFuncs{}).Relevance().Funcs() {
		add("relevance", fn)
	}
}

// AllDashFuncs returns all registered analytical dashboard functions.
func AllDashFuncs() []dashfuncz.DashFunc {
	return (&SdkDashFuncs{}).List()
}

// DashFuncList returns all registered analytical dashboard functions (alias for AllDashFuncs).
func DashFuncList() []dashfuncz.DashFunc {
	return AllDashFuncs()
}

// DashFunc looks up a registered dash function by ID and panics if not found.
func DashFunc(id string) dashfuncz.DashFunc {
	ret, ok := dashFuncs[id]
	checker.True(ok, "dash func not found: %s", id)
	return ret
}

// FindDashFunc looks up a registered dash function by ID safely.
func FindDashFunc(id string) (dashfuncz.DashFunc, bool) {
	ret, ok := dashFuncs[id]
	return ret, ok
}

// DashFuncGroup returns the group name for a dash function ID and panics if not found.
func DashFuncGroup(id string) string {
	grp, ok := dashFuncGroups[id]
	checker.True(ok, "dash func group not found: %s", id)
	return grp
}

// FindDashFuncGroup returns the group name for a dash function ID safely.
func FindDashFuncGroup(id string) (string, bool) {
	grp, ok := dashFuncGroups[id]
	return grp, ok
}
