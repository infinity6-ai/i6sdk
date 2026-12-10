package forgejsapi_test

import (
	"os"
	"testing"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistripecheckout"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsapi"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitFractionSample(t *testing.T) {
	ctx := t.Context()
	api := routezsamplefraction.NewService().Api()
	actual := forgejsapi.NewSdk().ParseApi(ctx, api)
	jsonz.MustParse(jsonz.MustFormat(actual).String(), &actual)
	println(jsonz.MustFormatPretty(actual).String())
	expected := &apispecz.Api{
		Spec: apispecz.ApiSpec{
			Id:      "sample-fraction",
			CamelId: "apiSampleFraction",
			Desc: &schemaz.Desc{
				Name:     "Sample Fraction",
				Summary:  "Sample API that performs a fraction operation",
				Markdown: "",
			},
			Method: "POST",
			Path:   "/api/gox/routez/sample/fraction/{numerator}/{denominator}",
		},
		Typedefs: typeastz.NewTypedefs([]*typeastz.Typedef{
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionParams", Summary: "apiSampleFraction params"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "number", JsonTyp: "number", GoTyp: "float64", Name: "denominator", Summary: "Fraction Denominator"},
					{Typ: "number", JsonTyp: "number", GoTyp: "float64", Name: "numerator", Summary: "Fraction Numerator"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionQuery", Summary: "apiSampleFraction query"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "number", JsonTyp: "number", GoTyp: "int", Name: "precision", Summary: "Fraction max precision"},
					{Typ: "apiSampleFractionQuerySmsg", JsonTyp: "object", Name: "smsg"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionQuerySmsg"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "message", Summary: "message string"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionReqHeaders", Summary: "apiSampleFraction reqHeaders"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "x_i6_trace_id", Summary: "Sample of Trace Id"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionReqPayload", Summary: "apiSampleFraction reqPayload"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "Array<apiSampleFractionReqPayloadMessagesElement>", JsonTyp: "array", Name: "messages"},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "reason", Summary: "Sample reason of this fraction"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionReqPayloadMessagesElement", Summary: "message"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "message", Summary: "message string"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionRespHeaders", Summary: "apiSampleFraction respHeaders"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "apiSampleFractionRespHeadersXI6Smsg", JsonTyp: "object", Name: "x_i6_smsg"},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "x_i6_trace_message", Summary: "Sample of any trace message"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionRespHeadersXI6Smsg"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "message", Summary: "message string"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "object", JsonTyp: "object", Name: "apiSampleFractionRespPayload", Summary: "apiSampleFraction respPayload"},
				Properties: typeastz.NewTuples([]typeastz.Tuple{
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "display", Summary: "Human Fraction Representation"},
					{Typ: "Array<apiSampleFractionRespPayloadMessagesElement>", JsonTyp: "array", Name: "messages", Summary: "Output Messages"},
					{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "result", Summary: "Fraction Result"},
				}),
			},
			{
				Head: &typeastz.Tuple{Typ: "string", JsonTyp: "string", GoTyp: "string", Name: "apiSampleFractionRespPayloadMessagesElement"},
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
				Head: &typeastz.Tuple{Typ: "string", JsonTyp: "string", Name: "dszTime", Summary: "Missing Summary"},
			},
		}),
		Req: apispecz.Req{
			Params: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "apiSampleFractionParams", JsonTyp: "object", Name: "params"},
				Properties: typeastz.NewTuples(nil),
			},
			Query: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "apiSampleFractionQuery", JsonTyp: "object", Name: "query"},
				Properties: typeastz.NewTuples(nil),
			},
			Headers: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "apiSampleFractionReqHeaders", JsonTyp: "object", Name: "reqHeaders"},
				Properties: typeastz.NewTuples(nil),
			},
			Payload: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "apiSampleFractionReqPayload", JsonTyp: "object", Name: "reqPayload"},
				Properties: typeastz.NewTuples(nil),
			},
		},
		Resp: apispecz.Resp{
			Headers: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "apiSampleFractionRespHeaders", JsonTyp: "object", Name: "respHeaders"},
				Properties: typeastz.NewTuples(nil),
			},
			Payload: typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "apiSampleFractionRespPayload", JsonTyp: "object", Name: "respPayload"},
				Properties: typeastz.NewTuples(nil),
			},
		},
	}
	require.Equal(t, expected, actual)
}

func TestUnitAllApis(t *testing.T) {
	ctx := t.Context()
	apis := sdkspecz.Apis()
	require.NotEmpty(t, apis)
	for _, api := range apis {
		expected := forgejsapi.NewSdk().ParseApi(ctx, api)
		require.NotNil(t, expected)
		require.Equal(t, api.ApiSpec().Id, expected.Spec.Id)
		require.NotEmpty(t, expected.Spec.CamelId)
		require.Equal(t, api.ApiSpec().Method, expected.Spec.Method)
		require.Equal(t, api.ApiSpec().Path, expected.Spec.Path)
		var actual *apispecz.Api
		jsonz.MustParse(jsonz.MustFormat(expected).String(), &actual)
		errorz.Check(os.MkdirAll("target/jsapi/api", os.ModePerm))
		errorz.Check(os.WriteFile("target/jsapi/api/"+api.ApiSpec().Id+".json", jsonz.MustFormatPretty(expected).Bytes(), os.ModePerm))
	}
}

func TestUnitWrite(t *testing.T) {
	ctx := t.Context()
	type testScenario struct {
		in          *apispecz.Apis
		mustContain []string
		wantEmpty   bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		var apisList []*apispecz.Api
		if s.in != nil {
			apisList = s.in.Apis
		}
		got := forgejsapi.Write(ctx, apisList)
		if s.wantEmpty {
			require.Empty(t, got)
			return
		}
		for _, substr := range s.mustContain {
			require.Contains(t, got, substr)
		}
	}

	t.Run("nil apis", func(t *testing.T) {
		check(t, testScenario{
			in:        nil,
			wantEmpty: true,
		})
	})

	t.Run("empty apis", func(t *testing.T) {
		check(t, testScenario{
			in:        &apispecz.Apis{},
			wantEmpty: true,
		})
	})

	t.Run("with multiple path params and extra request fields", func(t *testing.T) {
		apis := forgejsapi.NewSdk().ParseApis(ctx, []apiz.Api{routezsamplefraction.NewService().Api()})
		check(t, testScenario{
			in: apis,
			mustContain: []string{
				"class DummyApiSamples {",
				"sampleFraction() {",
				"class DummyApis {",
				"async sampleFraction(req, opts) {",
				"class ApiSamples {",
				"this.dummy = _wrapCallable(new DummyApiSamples());",
				"class Apis {",
				"this.dummy = _wrapCallable(new DummyApis(services));",
				"export { Apis, ApiSamples, DatasetApis, DatasetApiSamples, IngestApis, IngestApiSamples, PipeApis, PipeApiSamples, TfApis, TfApiSamples, UserApis, UserApiSamples };",
			},
		})
	})

	t.Run("with gotyp in request and response payload", func(t *testing.T) {
		api := &apispecz.Api{
			Spec: apispecz.ApiSpec{
				Id:      "dataset-customer-portal-create",
				CamelId: "apiDatasetCreateCustomerPortal",
				Method:  "POST",
				Path:    "/api/custom/action",
			},
			Req: apispecz.Req{
				Payload: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "apiDszCreateCustomerPortalReqPayload", GoTyp: "models.CustomReq", Name: "payload"},
				},
			},
			Resp: apispecz.Resp{
				Payload: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "apiDszCreateCustomerPortalRespPayload", GoTyp: "models.CustomResp", Name: "payload"},
				},
			},
		}

		tds := apispecz.ExtractTypedefs([]*apispecz.Api{api})
		allTds := tds.All()
		require.Len(t, allTds, 2)
		var reqTd *typeastz.Typedef
		for _, td := range allTds {
			if td.Head.Name == "apiDatasetCreateCustomerPortalReq" {
				reqTd = td
				break
			}
		}
		require.NotNil(t, reqTd)
		require.NotNil(t, reqTd.Properties)
		props := reqTd.Properties.All()
		require.Len(t, props, 1)
		require.Equal(t, "models.CustomReq", props[0].GoTyp)

		apis := &apispecz.Apis{Apis: []*apispecz.Api{api}}
		check(t, testScenario{
			in: apis,
			mustContain: []string{
				"class DatasetApiSamples {",
				"createCustomerPortal() {",
				"class DatasetApis {",
				"async createCustomerPortal(req, opts) {",
				"class Apis {",
			},
		})
	})

	t.Run("servname label uses the service url", func(t *testing.T) {
		api := &apispecz.Api{
			Spec: apispecz.ApiSpec{
				Id:      "tf-model-predict",
				CamelId: "apiTfModelPredict",
				Method:  "POST",
				Path:    "/api/custom/{id}",
				Desc:    &schemaz.Desc{Name: "Custom", Summary: "Custom action", Labels: map[string]string{"servname": "tfinfer"}},
			},
		}
		got := forgejsapi.Write(ctx, []*apispecz.Api{api})
		require.Contains(t, got, "url: `${this._services.config().servUrls?.[\"tfinfer\"] || \"\"}/api/custom/{id}`,")
		require.NotContains(t, got, "path:")
	})

	t.Run("panics when api is not registered in sdkspecz", func(t *testing.T) {
		api := &apispecz.Api{
			Spec: apispecz.ApiSpec{
				Id:      "unregistered-api",
				CamelId: "apiUnregistered",
				Method:  "POST",
				Path:    "/api/unregistered",
			},
		}
		require.Panics(t, func() {
			forgejsapi.Write(ctx, []*apispecz.Api{api})
		})
	})
}

func TestUnitStripeCheckoutParseApi(t *testing.T) {
	ctx := t.Context()
	parsed := forgejsapi.NewSdk().ParseApi(ctx, &dszapistripecheckout.Api{})
	require.NotNil(t, parsed)
	require.Equal(t, "dataset-stripe-checkout-create", parsed.Spec.Id)
	require.Equal(t, "apiDatasetStripeCheckoutCreate", parsed.Spec.CamelId)
	require.Equal(t, "POST", parsed.Spec.Method)
	require.Equal(t, "/api/stripe/checkout", parsed.Spec.Path)

	tdfMap := make(map[string]*typeastz.Typedef)
	for _, tdf := range parsed.Typedefs.All() {
		tdfMap[tdf.Head.Name] = tdf
	}

	props := func(name string) map[string]typeastz.Tuple {
		tdf, ok := tdfMap[name]
		require.True(t, ok, name)
		ret := make(map[string]typeastz.Tuple)
		for _, p := range tdf.Properties.All() {
			ret[p.Name] = p
		}
		return ret
	}

	req := props("apiDatasetStripeCheckoutCreateReqPayload")
	for _, name := range []string{"dataset_name", "plan", "success_url", "cancel_url", "campaign_state", "payment_phone", "payment_email", "document"} {
		require.Contains(t, req, name)
	}
	for _, name := range []string{
		"user", "mode", "locale", "allow_promotion_codes", "line_items", "customer_email",
		"subscription_data_trial_period_days", "cnpj_hub", "responsible_name_hub", "responsible_email_hub",
		"id_solution_hub", "id_campanha_hub", "terms_version", "contract_version", "terms_accepted_at",
	} {
		require.NotContains(t, req, name)
	}
	require.Equal(t, "string", req["campaign_state"].Typ)

	resp := props("apiDatasetStripeCheckoutCreateRespPayload")
	require.Equal(t, "string", resp["id"].Typ)
	require.Equal(t, "string", resp["url"].Typ)
	require.Contains(t, resp, "dataset")
}

func TestUnitModelzApiSignedGetParseApi(t *testing.T) {
	ctx := t.Context()
	api := &dszapimodelget.Api{}
	parsed := forgejsapi.NewSdk().ParseApi(ctx, api)
	require.NotNil(t, parsed)
	require.Equal(t, "dataset-model-get", parsed.Spec.Id)
	require.Equal(t, "apiDatasetModelGet", parsed.Spec.CamelId)
	require.Equal(t, "POST", parsed.Spec.Method)
	require.Equal(t, "/api/ds/dataset/{dataset}/model-signed-get/{model_name}", parsed.Spec.Path)

	require.Equal(t, "apiDatasetModelGetParams", parsed.Req.Params.Head.Typ)
	require.Equal(t, "params", parsed.Req.Params.Head.Name)
	require.Equal(t, "apiDatasetModelGetReqPayload", parsed.Req.Payload.Head.Typ)
	require.Equal(t, "reqPayload", parsed.Req.Payload.Head.Name)
	require.Equal(t, "apiDatasetModelGetRespPayload", parsed.Resp.Payload.Head.Typ)
	require.Equal(t, "respPayload", parsed.Resp.Payload.Head.Name)

	tdfMap := make(map[string]*typeastz.Typedef)
	for _, tdf := range parsed.Typedefs.All() {
		tdfMap[tdf.Head.Name] = tdf
	}

	reqPayloadTdf, ok := tdfMap["apiDatasetModelGetReqPayload"]
	require.True(t, ok)
	require.NotNil(t, reqPayloadTdf)
	require.NotNil(t, reqPayloadTdf.Properties)

	propMap := make(map[string]typeastz.Tuple)
	for _, prop := range reqPayloadTdf.Properties.All() {
		propMap[prop.Name] = prop
	}
	require.Contains(t, propMap, "model_version")
	require.Equal(t, "string", propMap["model_version"].Typ)
	require.Contains(t, propMap, "model_partitions")
	require.Equal(t, "Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>", propMap["model_partitions"].Typ)

	respPayloadTdf, ok := tdfMap["apiDatasetModelGetRespPayload"]
	require.True(t, ok)
	require.NotNil(t, respPayloadTdf)
	require.NotNil(t, respPayloadTdf.Properties)

	respPropMap := make(map[string]typeastz.Tuple)
	for _, prop := range respPayloadTdf.Properties.All() {
		respPropMap[prop.Name] = prop
	}
	require.Contains(t, respPropMap, "urls")
}

func TestUnitWriteEndpointFile(t *testing.T) {
	ctx := t.Context()
	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())

	code := forgejsapi.WriteEndpointFile(ctx, api)
	require.Contains(t, code, "export async function call(services, req, opts) {")
	require.Contains(t, code, "const invoker = typeof services.invoker === \"function\" ? services.invoker() : services;")
	require.Contains(t, code, "const config = typeof services.config === \"function\" ? services.config() : (services._services ? services._services.config() : {});")
	require.Contains(t, code, "return invoker.invokeResult({")
	require.Contains(t, code, "method: \"POST\",")
	require.Contains(t, code, "url: `${config.servUrls?.[\"decsuite\"] || \"\"}/api/gox/routez/sample/fraction/${encodeURIComponent(String((request.params || {}).numerator))}/${encodeURIComponent(String((request.params || {}).denominator))}`,")
	require.Contains(t, code, "export function sample() {")
	require.Contains(t, code, "\"denominator\":0")
	require.Contains(t, code, "\"numerator\":0")
}

func TestUnitWriteGroupPackage(t *testing.T) {
	ctx := t.Context()
	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())

	code := forgejsapi.WriteGroupPackage(ctx, "dummy", []*apispecz.Api{api})
	require.Contains(t, code, "import * as sampleFractionModule from \"./sampleFraction.js\";")
	require.Contains(t, code, "function _wrapCallable(instance) {")
	require.Contains(t, code, "export class DummyApiSamples {")
	require.Contains(t, code, "sampleFraction() {")
	require.Contains(t, code, "return sampleFractionModule.sample();")
	require.Contains(t, code, "export class DummyApis {")
	require.Contains(t, code, "this.samples = _wrapCallable(new DummyApiSamples());")
	require.Contains(t, code, "async sampleFraction(req, opts) {")
	require.Contains(t, code, "return sampleFractionModule.call(this._services, req, opts);")
	require.Contains(t, code, "export default DummyApis;")
}

func TestUnitWriteRootAggregator(t *testing.T) {
	ctx := t.Context()
	api := forgejsapi.NewSdk().ParseApi(ctx, routezsamplefraction.NewService().Api())

	code := forgejsapi.WriteRootAggregator(ctx, []*apispecz.Api{api})
	require.Contains(t, code, "import { DummyApis, DummyApiSamples } from \"./dummy/index.js\";")
	require.Contains(t, code, "function _wrapCallable(instance) {")
	require.Contains(t, code, "export class ApiSamples {")
	require.Contains(t, code, "this.dummy = _wrapCallable(new DummyApiSamples());")
	require.Contains(t, code, "sampleFraction() {")
	require.Contains(t, code, "return this.dummy.sampleFraction();")
	require.Contains(t, code, "export class Apis {")
	require.Contains(t, code, "this.samples = _wrapCallable(new ApiSamples());")
	require.Contains(t, code, "this.dummy = _wrapCallable(new DummyApis(services));")
	require.Contains(t, code, "async sampleFraction(req, opts) {")
	require.Contains(t, code, "return this.dummy.sampleFraction(req, opts);")
	require.Contains(t, code, "export default Apis;")
}
