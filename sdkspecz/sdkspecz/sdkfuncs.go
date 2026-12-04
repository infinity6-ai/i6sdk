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

// IngestFuncs groups all lake streaming and file ingestion functions.
type IngestFuncs struct {
	ingestzupload.IngestUploadId

	Invoker SdkFuncInvokerFunc
	samples IngestFuncSamples
}

// TokensFuncs groups all token access and dataset grant retrieval functions.
type TokensFuncs struct {
	tokenzaccess.TokensAccessId
	tokenzingest.TokensIngestId
	tokenzregister.TokensRegisterId

	Invoker SdkFuncInvokerFunc
	samples TokensFuncSamples
}

// AuthFuncs groups all human user authentication, registration, and profile functions.
type AuthFuncs struct {
	authzsignin.AuthSignInId
	authzsignup.AuthSignUpId
	authzsignout.AuthSignOutId
	authzme.AuthMeId

	Invoker SdkFuncInvokerFunc
	samples AuthFuncSamples
}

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
	ingest    *IngestFuncs
	tokens    *TokensFuncs
	auth      *AuthFuncs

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
	for _, fn := range (&SdkFuncs{}).Ingest().Funcs() {
		add("ingest", fn)
	}
	for _, fn := range (&SdkFuncs{}).Tokens().Funcs() {
		add("tokens", fn)
	}
	for _, fn := range (&SdkFuncs{}).Auth().Funcs() {
		add("auth", fn)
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
