package sdkspecz

import (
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

var (
	allDashFuncs   []dashfuncz.DashFunc
	dashFuncsById  map[string]dashfuncz.DashFunc
	dashFuncGroups map[string]string
)

func init() {
	allDashFuncs = []dashfuncz.DashFunc{
		&relevancefashiondashattachedrevenue.Func{},
		&relevancefashiondashcoverage.Func{},
		&relevancefashiondashdisplaymetricsstatus.Func{},
		&relevancefashiondashfunnel.Func{},
		&relevancefashiondashimpactedmetricsbyshowcasecategory.Func{},
		&relevancefashiondashimpactedmetricsbysku.Func{},
		&relevancefashiondashlistshowcasecategories.Func{},
	}

	dashFuncsById = make(map[string]dashfuncz.DashFunc, len(allDashFuncs))
	dashFuncGroups = make(map[string]string, len(allDashFuncs))

	for _, fn := range allDashFuncs {
		id := fn.DashSpec().Id
		if old, ok := dashFuncsById[id]; ok {
			panic(fmt.Sprintf("dash func id collision %s: old %T, new %T", id, old, fn))
		}
		dashFuncsById[id] = fn
		dashFuncGroups[id] = "relevance"
	}
}

// AllDashFuncs returns all registered analytical dashboard functions as a flat slice.
func AllDashFuncs() []dashfuncz.DashFunc {
	return allDashFuncs
}

// DashFuncList returns all registered analytical dashboard functions (alias for AllDashFuncs).
func DashFuncList() []dashfuncz.DashFunc {
	return allDashFuncs
}

// DashFunc looks up a registered dash function by ID and panics if not found.
func DashFunc(id string) dashfuncz.DashFunc {
	ret, ok := dashFuncsById[id]
	checker.True(ok, "dash func not found: %s", id)
	return ret
}

// FindDashFunc looks up a registered dash function by ID safely.
func FindDashFunc(id string) (dashfuncz.DashFunc, bool) {
	ret, ok := dashFuncsById[id]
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
