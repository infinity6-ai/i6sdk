package sdkspecz

import (
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

var (
	allInferFuncs   []inferfuncz.InferFunc
	inferFuncsById  map[string]inferfuncz.InferFunc
	inferFuncGroups map[string]string
)

func init() {
	allInferFuncs = []inferfuncz.InferFunc{
		&relevancefashioninferfbt.Func{},
	}

	inferFuncsById = make(map[string]inferfuncz.InferFunc, len(allInferFuncs))
	inferFuncGroups = make(map[string]string, len(allInferFuncs))

	for _, fn := range allInferFuncs {
		id := fn.InferSpec().ModelId
		if old, ok := inferFuncsById[id]; ok {
			panic(fmt.Sprintf("infer func id collision %s: old %T, new %T", id, old, fn))
		}
		inferFuncsById[id] = fn
		inferFuncGroups[id] = "relevance"
	}
}

// AllInferFuncs returns all registered recommendation inference functions as a flat slice.
func AllInferFuncs() []inferfuncz.InferFunc {
	return allInferFuncs
}

// InferFuncList returns all registered recommendation inference functions (alias for AllInferFuncs).
func InferFuncList() []inferfuncz.InferFunc {
	return allInferFuncs
}

// InferFunc looks up a registered infer function by ID and panics if not found.
func InferFunc(id string) inferfuncz.InferFunc {
	ret, ok := inferFuncsById[id]
	checker.True(ok, "infer func not found: %s", id)
	return ret
}

// FindInferFunc looks up a registered infer function by ID safely.
func FindInferFunc(id string) (inferfuncz.InferFunc, bool) {
	ret, ok := inferFuncsById[id]
	return ret, ok
}

// InferFuncGroup returns the group name for an infer function ID and panics if not found.
func InferFuncGroup(id string) string {
	grp, ok := inferFuncGroups[id]
	checker.True(ok, "infer func group not found: %s", id)
	return grp
}

// FindInferFuncGroup returns the group name for an infer function ID safely.
func FindInferFuncGroup(id string) (string, bool) {
	grp, ok := inferFuncGroups[id]
	return grp, ok
}
