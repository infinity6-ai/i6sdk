package forgesdkfunc_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/fsz/fsz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func expectedFashionFbtSdkFunc() *forgesdkfunc.SdkFunc {
	return &forgesdkfunc.SdkFunc{
		Spec: forgesdkfunc.SdkFuncSpec{
			Id:      "relevance-fashion-fbt",
			CamelId: "sdkFuncRelevanceFashionFbt",
			Version: "v1",
			Desc: &schemaz.Desc{
				Name:    "Get Bought Together",
				Summary: "Infers the SKUs frequently bought together with the given SKUs for a store.  Deprecated: Func is deprecated and will be removed. Use sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt.Func instead.",
			},
			Typ:      sdkfuncz.TypClientInfer,
			EventApi: "ingest-stream-relevance-fashion-event",
		},
		Typedefs: typeastz.NewTypedefs([]*typeastz.Typedef{
			{
				Head: &typeastz.Tuple{Typ: "string", JsonTyp: "string", Name: "dszTime", Summary: "Missing Summary"},
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "dszFileStat"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", Name: "url", Summary: "missing summary"},
					{Typ: "string", JsonTyp: "string", Name: "content_type", Summary: "missing summary"},
					{Typ: "string", JsonTyp: "string", Name: "md5", Summary: "missing summary"},
					{Typ: "string", JsonTyp: "string", Name: "size", Summary: "missing summary"},
					{Typ: "string", JsonTyp: "string", Name: "etag", Summary: "missing summary"},
					{Typ: "dszTime", JsonTyp: "string", Name: "created_at", Summary: "missing summary"},
					{Typ: "dszTime", JsonTyp: "string", Name: "updated_at", Summary: "missing summary"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncRelevanceFashionFbtInput", Summary: "sdkFuncRelevanceFashionFbt input"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "lakedsz.Dataset", Name: "dataset", Summary: "Dataset identifier."},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "session_id", Summary: "Session identifier."},
					{Typ: "Array<sdkFuncRelevanceFashionFbtInputSkusElement>", JsonTyp: "array", Name: "skus", Summary: "SKUs to find matches for."},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "user_id", Summary: "User identifier."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncRelevanceFashionFbtInputSkusElement"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "sku_id", Summary: "SKU identifier."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncRelevanceFashionFbtPartitions", Summary: "sdkFuncRelevanceFashionFbt partitions"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "store_id", Summary: "Store identifier."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncRelevanceFashionFbtOutput", Summary: "sdkFuncRelevanceFashionFbt output"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "Array<sdkFuncRelevanceFashionFbtOutputResultsElement>", JsonTyp: "array", Name: "results", Summary: "Inference results."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncRelevanceFashionFbtOutputResultsElement"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "number", JsonTyp: "number", GoTyp: "float64", Name: "rating", Summary: "Result rating."},
					{Typ: "Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>", JsonTyp: "array", Name: "skus", Summary: "Matching SKUs."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "sku_id", Summary: "SKU identifier."},
				}),
			},
		}),
		Req: forgesdkfunc.Req{
			Input: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "sdkFuncRelevanceFashionFbtInput", JsonTyp: "object", Name: "input"},
				Properties: typeastz.NewTuples(nil),
			},
			Partitions: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "sdkFuncRelevanceFashionFbtPartitions", JsonTyp: "object", Name: "partitions"},
				Properties: typeastz.NewTuples(nil),
			},
		},
		Resp: forgesdkfunc.Resp{
			Output: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "sdkFuncRelevanceFashionFbtOutput", JsonTyp: "object", Name: "output"},
				Properties: typeastz.NewTuples(nil),
			},
		},
	}
}

func newSchemaParser() *schemamold.Parser {
	return schemamold.New().
		AddKnownType(fsz.FileStat{}, typeastz.TypFileStat)
}

func TestUnitFashionFbtSdkFunc(t *testing.T) {
	ctx := t.Context()
	fn := &inferzrelevancefashionfbt.Func{}
	parser := forgesdkfunc.New(newSchemaParser())
	actual := parser.ParseSdkFunc(ctx, fn)
	jsonz.MustParse(jsonz.MustFormat(actual).String(), &actual)
	expected := expectedFashionFbtSdkFunc()
	require.Equal(t, expected, actual)
}

func TestUnitAllSdkFuncs(t *testing.T) {
	ctx := t.Context()
	funcs := sdkspecz.Funcs()
	require.NotEmpty(t, funcs)
	parser := forgesdkfunc.New(newSchemaParser())
	for _, fn := range funcs {
		expected := parser.ParseSdkFunc(ctx, fn)
		var actual *forgesdkfunc.SdkFunc
		jsonz.MustParse(jsonz.MustFormat(expected).String(), &actual)
		errorz.Check(os.MkdirAll("target/jssdkfunc/sdkfunc", os.ModePerm))
		errorz.Check(os.WriteFile("target/jssdkfunc/sdkfunc/"+fn.SdkFuncSpec().Id+".json", jsonz.MustFormatPretty(expected).Bytes(), os.ModePerm))
	}
}

func TestUnitParseSdkFuncs(t *testing.T) {
	ctx := t.Context()
	type testScenario struct {
		in   []sdkfuncz.Func
		want *forgesdkfunc.SdkFuncs
	}

	parser := forgesdkfunc.New(newSchemaParser())

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		actual := parser.ParseSdkFuncs(ctx, s.in)
		jsonz.MustParse(jsonz.MustFormat(actual).String(), &actual)
		require.Equal(t, s.want, actual)
	}

	t.Run("Empty slice returns empty SdkFuncs", func(t *testing.T) {
		check(t, testScenario{
			in: []sdkfuncz.Func{},
			want: &forgesdkfunc.SdkFuncs{
				SdkFuncs: []*forgesdkfunc.SdkFunc{},
				Typedefs: typeastz.NewTypedefs(nil),
			},
		})
	})
}

func TestUnitParseDashFunc(t *testing.T) {
	ctx := t.Context()
	parser := forgesdkfunc.New(newSchemaParser())

	fn := &relevancefashiondashfunnel.Func{}
	parsed := parser.ParseDashFunc(ctx, fn)

	require.NotNil(t, parsed)
	require.Equal(t, "relevance-fashion-dash-funnel", parsed.Spec.Id)
	require.Equal(t, "sdkFuncRelevanceFashionDashFunnel", parsed.Spec.CamelId)
	require.Equal(t, "v1", parsed.Spec.Version)
	require.Equal(t, sdkfuncz.TypClientQuery, parsed.Spec.Typ)
	require.Equal(t, "results.relevance-fashion-store-dash", parsed.Spec.Table)
	require.NotEmpty(t, parsed.Typedefs.All())

	// Test slice parsing
	parsedFuncs := parser.ParseDashFuncs(ctx, []dashfuncz.DashFunc{fn})
	require.Len(t, parsedFuncs.Funcs(), 1)
	require.Equal(t, "relevance-fashion-dash-funnel", parsedFuncs.Funcs()[0].Spec.Id)
}
