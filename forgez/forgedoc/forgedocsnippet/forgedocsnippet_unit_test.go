package forgedocsnippet_test

import (
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocsnippet"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func parseModel(t *testing.T) ([]*apispecz.Api, []*forgesdkfunc.SdkFunc) {
	t.Helper()
	ctx := t.Context()
	sp := forgejsschema.NewSdk()
	apis := apispecz.New(sp).ParseApis(ctx, sdkspecz.Apis()).Apis
	parser := forgesdkfunc.New(sp)
	var fns []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		fns = append(fns, parser.ParseDashFunc(ctx, fn))
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		fns = append(fns, parser.ParseInferFunc(ctx, fn))
	}
	require.NotEmpty(t, apis)
	require.NotEmpty(t, fns)
	return apis, fns
}

func findApi(t *testing.T, apis []*apispecz.Api, id string) *apispecz.Api {
	t.Helper()
	for _, a := range apis {
		if a.Spec.Id == id {
			return a
		}
	}
	t.Fatalf("api %s not found", id)
	return nil
}

func findFunc(t *testing.T, fns []*forgesdkfunc.SdkFunc, id string) *forgesdkfunc.SdkFunc {
	t.Helper()
	for _, f := range fns {
		if f.Spec.Id == id {
			return f
		}
	}
	t.Fatalf("func %s not found", id)
	return nil
}

func TestUnitApi(t *testing.T) {
	apis, _ := parseModel(t)
	var c forgedocsnippet.Collector
	got := c.Api(findApi(t, apis, "sample-fraction"))
	require.NoError(t, c.Err())

	require.Equal(t, `const req = {
  params: {
    denominator: 0,
    numerator: 0,
  },
  query: {
    precision: 0,
    smsg: {
      message: "",
    },
  },
  headers: {
    x_i6_trace_id: "",
  },
  payload: {
    messages: [
      {
        message: "",
      },
    ],
    reason: "",
  },
};

const res = await sdk.apis.dummy.sampleFraction(req);
console.log(res);
`, got.Js)

	require.Equal(t, `req = {
    "params": {
        "denominator": 0,
        "numerator": 0,
    },
    "query": {
        "precision": 0,
        "smsg": {
            "message": "",
        },
    },
    "headers": {
        "x_i6_trace_id": "",
    },
    "payload": {
        "messages": [
            {
                "message": "",
            },
        ],
        "reason": "",
    },
}

res = client.apis.dummy.sample_fraction(req)
print(res)
`, got.Py)
}

func TestUnitFunc(t *testing.T) {
	_, fns := parseModel(t)
	var c forgedocsnippet.Collector
	got := c.Func(findFunc(t, fns, "relevance-fashion-fbt"))
	require.NoError(t, c.Err())

	require.Contains(t, got.Js, "sdk.product.relevance.fashionFbtV1(req)")
	require.Contains(t, got.Py, "client.product.relevance.fashion_fbt_v1(req)")
}

// TestUnitAllItems checks that every API and function in sdkspecz gets snippets with no gap.
func TestUnitAllItems(t *testing.T) {
	apis, fns := parseModel(t)
	var c forgedocsnippet.Collector
	for _, a := range apis {
		s := c.Api(a)
		require.Contains(t, s.Js, "sdk.apis.", a.Spec.Id)
		require.Contains(t, s.Py, "client.apis.", a.Spec.Id)
	}
	for _, f := range fns {
		s := c.Func(f)
		require.Contains(t, s.Js, "sdk.", f.Spec.Id)
		require.Contains(t, s.Py, "client.", f.Spec.Id)
	}
	require.NoError(t, c.Err())
}

func TestUnitGaps(t *testing.T) {
	var c forgedocsnippet.Collector
	require.Equal(t, forgedocsnippet.Snippets{}, c.Api(&apispecz.Api{Spec: apispecz.ApiSpec{Id: "no-such-api", CamelId: "apiNoSuchApi"}}))
	require.Equal(t, forgedocsnippet.Snippets{}, c.Func(&forgesdkfunc.SdkFunc{Spec: forgesdkfunc.SdkFuncSpec{Id: "no-such-func", CamelId: "sdkFuncNoSuchFunc"}}))
	err := c.Err()
	require.ErrorContains(t, err, "api no-such-api: no group in sdkspecz")
	require.ErrorContains(t, err, "func no-such-func: no group in sdkspecz")
}

func TestUnitSetup(t *testing.T) {
	s := forgedocsnippet.Setup()
	require.Equal(t, "// Load the SDK with a classic script tag:\n// <script src=\""+forgedocsnippet.JsBundleUrl+"\"></script>\n\nconst sdk = new Sdk();\n", s.Js)
	require.Equal(t, "import i6sdkpy\n\nclient = i6sdkpy.create_client()\n", s.Py)
}
