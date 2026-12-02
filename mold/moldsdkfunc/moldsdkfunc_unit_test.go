package moldsdkfunc_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/fsz/fsz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func expectedFashionFbtSdkFunc() *moldsdkfunc.SdkFunc {
	return &moldsdkfunc.SdkFunc{
		Spec: moldsdkfunc.SdkFuncSpec{
			Id:      "product-relevance-fashion-fbt",
			CamelId: "sdkFuncProductRelevanceFashionFbt",
			Version: "v1",
			Desc: &schemaz.Desc{
				Name:    "Get Bought Together",
				Summary: "Infers the SKUs frequently bought together with the given SKUs for a store.",
			},
			Typ:      sdkfuncz.TypClientInfer,
			EventApi: "ingestz-event-relevance-fashion-event",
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
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncProductRelevanceFashionFbtInput", Summary: "sdkFuncProductRelevanceFashionFbt input"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "lakedsz.Dataset", Name: "dataset", Summary: "Dataset identifier."},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "session_id", Summary: "Session identifier."},
					{Typ: "Array<sdkFuncProductRelevanceFashionFbtInputSkusElement>", JsonTyp: "array", Name: "skus", Summary: "SKUs to find matches for."},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "user_id", Summary: "User identifier."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncProductRelevanceFashionFbtInputSkusElement"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "sku_id", Summary: "SKU identifier."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncProductRelevanceFashionFbtPartitions", Summary: "sdkFuncProductRelevanceFashionFbt partitions"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "store_id", Summary: "Store identifier."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncProductRelevanceFashionFbtOutput", Summary: "sdkFuncProductRelevanceFashionFbt output"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "Array<sdkFuncProductRelevanceFashionFbtOutputResultsElement>", JsonTyp: "array", Name: "results", Summary: "Inference results."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncProductRelevanceFashionFbtOutputResultsElement"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "number", JsonTyp: "number", GoTyp: "float64", Name: "rating", Summary: "Result rating."},
					{Typ: "Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement>", JsonTyp: "array", Name: "skus", Summary: "Matching SKUs."},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "sku_id", Summary: "SKU identifier."},
				}),
			},
		}),
		Req: moldsdkfunc.Req{
			Input: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "sdkFuncProductRelevanceFashionFbtInput", JsonTyp: "object", Name: "input"},
				Properties: typeastz.NewTuples(nil),
			},
			Partitions: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "sdkFuncProductRelevanceFashionFbtPartitions", JsonTyp: "object", Name: "partitions"},
				Properties: typeastz.NewTuples(nil),
			},
		},
		Resp: moldsdkfunc.Resp{
			Output: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "sdkFuncProductRelevanceFashionFbtOutput", JsonTyp: "object", Name: "output"},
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
	parser := moldsdkfunc.New(newSchemaParser())
	actual := parser.ParseSdkFunc(ctx, fn)
	jsonz.MustParse(jsonz.MustFormat(actual).String(), &actual)
	expected := expectedFashionFbtSdkFunc()
	require.Equal(t, expected, actual)
}

func TestUnitAllSdkFuncs(t *testing.T) {
	ctx := t.Context()
	funcs := apicollectionz.Funcs()
	require.NotEmpty(t, funcs)
	parser := moldsdkfunc.New(newSchemaParser())
	for _, fn := range funcs {
		expected := parser.ParseSdkFunc(ctx, fn)
		var actual *moldsdkfunc.SdkFunc
		jsonz.MustParse(jsonz.MustFormat(expected).String(), &actual)
		errorz.Check(os.MkdirAll("target/jssdkfunc/sdkfunc", os.ModePerm))
		errorz.Check(os.WriteFile("target/jssdkfunc/sdkfunc/"+fn.SdkFuncSpec().Id+".json", jsonz.MustFormatPretty(expected).Bytes(), os.ModePerm))
	}
}

func TestUnitParseSdkFuncs(t *testing.T) {
	ctx := t.Context()
	type testScenario struct {
		in   []sdkfuncz.Func
		want *moldsdkfunc.SdkFuncs
	}

	parser := moldsdkfunc.New(newSchemaParser())

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		actual := parser.ParseSdkFuncs(ctx, s.in)
		jsonz.MustParse(jsonz.MustFormat(actual).String(), &actual)
		require.Equal(t, s.want, actual)
	}

	t.Run("empty sdk funcs slice", func(t *testing.T) {
		check(t, testScenario{
			in: []sdkfuncz.Func{},
			want: &moldsdkfunc.SdkFuncs{
				SdkFuncs: []*moldsdkfunc.SdkFunc{},
				Typedefs: typeastz.NewTypedefs(nil),
			},
		})
	})

	t.Run("nil sdk funcs slice", func(t *testing.T) {
		check(t, testScenario{
			in: nil,
			want: &moldsdkfunc.SdkFuncs{
				SdkFuncs: []*moldsdkfunc.SdkFunc{},
				Typedefs: typeastz.NewTypedefs(nil),
			},
		})
	})

	t.Run("single sdk func", func(t *testing.T) {
		fbt := expectedFashionFbtSdkFunc()
		check(t, testScenario{
			in: []sdkfuncz.Func{
				&inferzrelevancefashionfbt.Func{},
			},
			want: &moldsdkfunc.SdkFuncs{
				SdkFuncs: []*moldsdkfunc.SdkFunc{fbt},
				Typedefs: fbt.Typedefs,
			},
		})
	})

	t.Run("duplicate sdk funcs merge typedefs idempotently", func(t *testing.T) {
		fbt1 := expectedFashionFbtSdkFunc()
		fbt2 := expectedFashionFbtSdkFunc()

		check(t, testScenario{
			in: []sdkfuncz.Func{
				&inferzrelevancefashionfbt.Func{},
				&inferzrelevancefashionfbt.Func{},
			},
			want: &moldsdkfunc.SdkFuncs{
				SdkFuncs: []*moldsdkfunc.SdkFunc{fbt1, fbt2},
				Typedefs: fbt1.Typedefs,
			},
		})
	})
}
