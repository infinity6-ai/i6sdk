package forgejssdkfunc_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashlistshowcasecategories"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitWrite(t *testing.T) {
	ctx := t.Context()
	type testScenario struct {
		in   []*moldsdkfunc.SdkFunc
		want string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		got := forgejssdkfunc.Write(ctx, s.in)

		require.Equal(t, s.want, got)
	}

	t.Run("nil sdk funcs", func(t *testing.T) {
		check(t, testScenario{
			in:   nil,
			want: "",
		})
	})

	t.Run("empty sdk funcs", func(t *testing.T) {
		check(t, testScenario{
			in:   []*moldsdkfunc.SdkFunc{},
			want: "",
		})
	})

	t.Run("with client infer sdk func", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &inferzrelevancefashionfbt.Func{})
		want := `class FuncSamples {
  /**
   * Sample request for productRelevanceFashionFbtV1
   * @returns {sdkFuncProductRelevanceFashionFbtReq}
   */
  productRelevanceFashionFbtV1() {
    return {"input":{"dataset":"","session_id":"","skus":[{"sku_id":""}],"user_id":""},"partitions":{"store_id":""}};
  }
}

class SdkFuncs {

  /**
   * Constructs an SdkFuncs instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
    this.samples = new FuncSamples();
  }

  /**
   * Get Bought Together
   * 
   * Infers the SKUs frequently bought together with the given SKUs for a store.
   * 
   * @param {sdkFuncProductRelevanceFashionFbtReq} req
   * @param {(req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncProductRelevanceFashionFbtSelected>}
   */
  async productRelevanceFashionFbtV1(req, selectResults, opts) {
    const infer = this._services.infer()
    const partitions = {"version": "v1", ...req.partitions}
    const results = await infer.run({
      dataset: req.input.dataset,
      modelName: "relevance-fashion-fbt",
      params: req.input,
      partitions,
      sessionId: req.input.session_id,
      userId: req.input.user_id,
      eventApi: "ingestzEventRelevanceFashionEvent",
      serviceOptions: opts,
    })
    return infer.selectResults({
      dataset: req.input.dataset,
      modelName: "relevance-fashion-fbt",
      partitions,
      req,
      results,
      recId: results.rec_id,
      sessionId: req.input.session_id,
      userId: req.input.user_id,
      eventApi: "ingestzEventRelevanceFashionEvent",
      selectResults,
      serviceOptions: opts,
    })
  }
}

export { SdkFuncs, FuncSamples };
`
		check(t, testScenario{
			in:   []*moldsdkfunc.SdkFunc{parsed},
			want: want,
		})
	})

	t.Run("with gotyp in input and output", func(t *testing.T) {
		fn := &moldsdkfunc.SdkFunc{
			Spec: moldsdkfunc.SdkFuncSpec{
				Id:      "product-custom-task",
				CamelId: "sdkFuncProductCustomTask",
				Version: "v1",
				Typ:     sdkfuncz.TypClientInfer,
			},
			Req: moldsdkfunc.Req{
				Input: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncProductCustomTaskInput", GoTyp: "models.CustomInput", Name: "input"},
				},
				Partitions: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncProductCustomTaskPartitions", GoTyp: "models.CustomPartitions", Name: "partitions"},
				},
			},
			Resp: moldsdkfunc.Resp{
				Output: typeastz.Typedef{
					Head: &typeastz.Tuple{Typ: "sdkFuncProductCustomTaskOutput", GoTyp: "models.CustomOutput", Name: "output"},
				},
			},
		}

		tds := forgejssdkfunc.ExtractTypedefs([]*moldsdkfunc.SdkFunc{fn})
		allTds := tds.All()
		require.Len(t, allTds, 4) // req, resp, enriched, selected
		var reqTd *typeastz.Typedef
		for _, td := range allTds {
			if td.Head.Name == "sdkFuncProductCustomTaskReq" {
				reqTd = td
				break
			}
		}
		require.NotNil(t, reqTd)
		require.NotNil(t, reqTd.Properties)
		props := reqTd.Properties.All()
		require.Len(t, props, 2)
		require.Equal(t, "models.CustomInput", props[0].GoTyp)
		require.Equal(t, "models.CustomPartitions", props[1].GoTyp)

		want := `class FuncSamples {
  /**
   * Sample request for productCustomTaskV1
   * @returns {sdkFuncProductCustomTaskReq}
   */
  productCustomTaskV1() {
    return {"input":"","partitions":""};
  }
}

class SdkFuncs {

  /**
   * Constructs an SdkFuncs instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
    this.samples = new FuncSamples();
  }

  /**
   * @param {sdkFuncProductCustomTaskReq} req - [Go: models.CustomInput]
   * @param {(req: sdkFuncProductCustomTaskReq, results: sdkFuncProductCustomTaskOutput) => Promise<sdkFuncProductCustomTaskSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncProductCustomTaskSelected>}
   */
  async productCustomTaskV1(req, selectResults, opts) {
    const infer = this._services.infer()
    const partitions = {"version": "v1", ...req.partitions}
    const results = await infer.run({
      dataset: req.input.dataset,
      modelName: "custom-task",
      params: req.input,
      partitions,
      sessionId: req.input.session_id,
      userId: req.input.user_id,
      eventApi: "none",
      serviceOptions: opts,
    })
    return infer.selectResults({
      dataset: req.input.dataset,
      modelName: "custom-task",
      partitions,
      req,
      results,
      recId: results.rec_id,
      sessionId: req.input.session_id,
      userId: req.input.user_id,
      eventApi: "none",
      selectResults,
      serviceOptions: opts,
    })
  }
}

export { SdkFuncs, FuncSamples };
`
		check(t, testScenario{
			in:   []*moldsdkfunc.SdkFunc{fn},
			want: want,
		})
	})

	t.Run("with client query sdk func", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashfunnel.Func{})
		want := `class FuncSamples {
  /**
   * Sample request for productRelevanceFashionDashFunnelV1
   * @returns {sdkFuncProductRelevanceFashionDashFunnelReq}
   */
  productRelevanceFashionDashFunnelV1() {
    return {"input":{"dataset":"","params":{"max_year_month":"","min_year_month":""}},"partitions":{"store_id":""}};
  }
}

class SdkFuncs {

  /**
   * Constructs an SdkFuncs instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
    this.samples = new FuncSamples();
  }

  /**
   * Get Funnel
   * 
   * Gets the event counts of the recommendation funnel for a store and period.
   * 
   * @param {sdkFuncProductRelevanceFashionDashFunnelReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>}
   */
  async productRelevanceFashionDashFunnelV1(req, opts) {
    const dash = this._services.dash()
    const ret = await dash.query({
      dataset: req.input.dataset,
      dashName: "product-relevance-fashion-dash-funnel",
      table: "results.relevance-fashion-store-dash",
      params: req.input,
      partitions: {"version": "v1", ...req.partitions},
      serviceOptions: opts,
    })
    return ret;
  }
}

export { SdkFuncs, FuncSamples };
`
		check(t, testScenario{
			in:   []*moldsdkfunc.SdkFunc{parsed},
			want: want,
		})
	})

	t.Run("with client query sdk func without params", func(t *testing.T) {
		parsed := forgejssdkfunc.NewSdk().ParseSdkFunc(ctx, &relevancefashiondashlistshowcasecategories.Func{})
		want := `class FuncSamples {
  /**
   * Sample request for productRelevanceFashionDashListShowcaseCategoriesV1
   * @returns {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq}
   */
  productRelevanceFashionDashListShowcaseCategoriesV1() {
    return {"input":{"dataset":""},"partitions":{"store_id":""}};
  }
}

class SdkFuncs {

  /**
   * Constructs an SdkFuncs instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
    this.samples = new FuncSamples();
  }

  /**
   * List Showcase Categories
   * 
   * Lists the showcase categories of a store.
   * 
   * @param {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>}
   */
  async productRelevanceFashionDashListShowcaseCategoriesV1(req, opts) {
    const dash = this._services.dash()
    const ret = await dash.query({
      dataset: req.input.dataset,
      dashName: "product-relevance-fashion-dash-list-showcase-categories",
      table: "results.relevance-fashion-store-dash",
      partitions: {"version": "v1", ...req.partitions},
      serviceOptions: opts,
    })
    return ret;
  }
}

export { SdkFuncs, FuncSamples };
`
		check(t, testScenario{
			in:   []*moldsdkfunc.SdkFunc{parsed},
			want: want,
		})
	})
}

func TestUnitAllSdkFuncs(t *testing.T) {
	ctx := t.Context()
	funcs := apicollectionz.Funcs()
	require.NotEmpty(t, funcs)
	p := forgejssdkfunc.NewSdk()
	for _, fn := range funcs {
		parsed := p.ParseSdkFunc(ctx, fn)
		require.NotNil(t, parsed)
		require.Equal(t, fn.SdkFuncSpec().Id, parsed.Spec.Id)
		require.NotEmpty(t, parsed.Spec.CamelId)
	}
}
