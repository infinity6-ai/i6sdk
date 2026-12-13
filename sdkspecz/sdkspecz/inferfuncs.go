package sdkspecz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

type InferFuncInvokerFunc func(ctx context.Context, fn inferfuncz.InferFunc) (int, error)

// RelevanceInferFuncs groups all recommendation pipelines for fashion & retail.
type RelevanceInferFuncs struct {
	relevancefashioninferfbt.RelevanceFashionInferFbtV1Id

	Invoker InferFuncInvokerFunc
	samples RelevanceInferFuncSamples
}

// SdkInferFuncs container holding all machine learning recommendation function groups.
type SdkInferFuncs struct {
	relevance *RelevanceInferFuncs

	Invoker InferFuncInvokerFunc
	samples SdkInferFuncSamples
}

var inferFuncs map[string]inferfuncz.InferFunc
var inferFuncGroups map[string]string

func init() {
	inferFuncs = make(map[string]inferfuncz.InferFunc)
	inferFuncGroups = make(map[string]string)

	add := func(grp string, i inferfuncz.InferFunc) {
		id := i.InferSpec().ModelId
		old, ok := inferFuncs[id]
		if ok {
			panic(fmt.Sprintf("infer func id collision %s: old %T, new %T", id, old, i))
		}
		inferFuncs[id] = i
		inferFuncGroups[id] = grp
	}

	for _, fn := range (&SdkInferFuncs{}).Relevance().Funcs() {
		add("relevance", fn)
	}
}

// AllInferFuncs returns all registered recommendation inference functions.
func AllInferFuncs() []inferfuncz.InferFunc {
	return (&SdkInferFuncs{}).List()
}

// InferFuncList returns all registered recommendation inference functions (alias for AllInferFuncs).
func InferFuncList() []inferfuncz.InferFunc {
	return AllInferFuncs()
}

// InferFunc looks up a registered infer function by ID and panics if not found.
func InferFunc(id string) inferfuncz.InferFunc {
	ret, ok := inferFuncs[id]
	checker.True(ok, "infer func not found: %s", id)
	return ret
}

// FindInferFunc looks up a registered infer function by ID safely.
func FindInferFunc(id string) (inferfuncz.InferFunc, bool) {
	ret, ok := inferFuncs[id]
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
