package sdkspecz

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzme"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignin"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignout"
	"github.com/infinity6-ai/i6sdk/sdkcorez/authz/authzsignup"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzmetadata"
	"github.com/infinity6-ai/i6sdk/sdkcorez/inferz/inferzrun"
	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashattachedrevenue"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashcoverage"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashdisplaymetricsstatus"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashimpactedmetricsbyshowcasecategory"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashimpactedmetricsbysku"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzaccess"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzingest"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tokenz/tokenzregister"
)

type SdkFuncInvokerFunc func(ctx context.Context, fn sdkfuncz.Func) (int, error)

var allFuncs = []sdkfuncz.Func{
	&inferzrelevancefashionfbt.Func{},
	&relevancefashiondashattachedrevenue.Func{},
	&relevancefashiondashcoverage.Func{},
	&relevancefashiondashdisplaymetricsstatus.Func{},
	&relevancefashiondashfunnel.Func{},
	&relevancefashiondashimpactedmetricsbyshowcasecategory.Func{},
	&relevancefashiondashimpactedmetricsbysku.Func{},
	&relevancefashiondashlistshowcasecategories.Func{},
	&inferzmetadata.Func{},
	&inferzrun.Func{},
	&dashzquery.Func{},
	&ingestzupload.Func{},
	&tokenzaccess.Func{},
	&tokenzingest.Func{},
	&tokenzregister.Func{},
	&authzme.Func{},
	&authzsignin.Func{},
	&authzsignout.Func{},
	&authzsignup.Func{},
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

	for _, fn := range []sdkfuncz.Func{
		&inferzrelevancefashionfbt.Func{},
		&relevancefashiondashattachedrevenue.Func{},
		&relevancefashiondashcoverage.Func{},
		&relevancefashiondashdisplaymetricsstatus.Func{},
		&relevancefashiondashfunnel.Func{},
		&relevancefashiondashimpactedmetricsbyshowcasecategory.Func{},
		&relevancefashiondashimpactedmetricsbysku.Func{},
		&relevancefashiondashlistshowcasecategories.Func{},
	} {
		add("relevance", fn)
	}
	for _, fn := range []sdkfuncz.Func{
		&inferzmetadata.Func{},
		&inferzrun.Func{},
	} {
		add("infer", fn)
	}
	for _, fn := range []sdkfuncz.Func{
		&dashzquery.Func{},
	} {
		add("dash", fn)
	}
	for _, fn := range []sdkfuncz.Func{
		&ingestzupload.Func{},
	} {
		add("ingest", fn)
	}
	for _, fn := range []sdkfuncz.Func{
		&tokenzaccess.Func{},
		&tokenzingest.Func{},
		&tokenzregister.Func{},
	} {
		add("tokens", fn)
	}
	for _, fn := range []sdkfuncz.Func{
		&authzme.Func{},
		&authzsignin.Func{},
		&authzsignout.Func{},
		&authzsignup.Func{},
	} {
		add("auth", fn)
	}
}

// Funcs returns a copy of all registered functions.
func Funcs() []sdkfuncz.Func {
	res := make([]sdkfuncz.Func, len(allFuncs))
	copy(res, allFuncs)
	return res
}

// SdkFunc retrieves a function by id, panicking if not found.
func SdkFunc(id string) sdkfuncz.Func {
	ret, ok := sdkFuncs[id]
	checker.True(ok, "sdkfunc not found: %s", id)
	return ret
}

// FindFunc retrieves a function by id safely.
func FindFunc(id string) (sdkfuncz.Func, bool) {
	ret, ok := sdkFuncs[id]
	return ret, ok
}

// FuncGroup returns the group name for a function id.
func FuncGroup(id string) string {
	grp, ok := sdkFuncGroups[id]
	if !ok {
		panic(fmt.Sprintf("sdkspecz: func %s has no registered group", id))
	}
	return grp
}

// FindFuncGroup safely returns the group name for a function id.
func FindFuncGroup(id string) (string, bool) {
	grp, ok := sdkFuncGroups[id]
	return grp, ok
}
