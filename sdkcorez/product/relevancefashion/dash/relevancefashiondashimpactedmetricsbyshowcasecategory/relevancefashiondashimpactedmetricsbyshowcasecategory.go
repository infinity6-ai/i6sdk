package relevancefashiondashimpactedmetricsbyshowcasecategory

import (
	"context"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
)

type Params struct {
	// First year-month of period (e.g. 2026-07).
	MinYearMonth string `json:"min_year_month"`
	// Last year-month of period (e.g. 2026-11).
	MaxYearMonth string `json:"max_year_month"`
}

type Row struct {
	// Showcase category name.
	ShowcaseCategory *string `json:"showcase_category"`
	// Number of recommendations.
	Recomendations float64 `json:"recomendations"`
	// Number of clicks.
	Clicks float64 `json:"clicks"`
	// Number of cart adds.
	CartAdds float64 `json:"cart_adds"`
	// Number of purchases.
	Purchases float64 `json:"purchases"`
	// Total revenue generated.
	Revenue float64 `json:"revenue"`
	// Participation rate.
	Participation float64 `json:"participation"`
	// Conversion rate.
	ConversionRate float64 `json:"conversion_rate"`
}

type Result struct {
	// Result rows.
	Rows []*Row `json:"rows"`
}

type ReqInput struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
	// Query params.
	Params *Params `json:"params,omitempty"`
}

type ReqPartitions struct {
	// Store identifier.
	StoreId string `json:"store_id"`
}

type Req struct {
	Input      *ReqInput      `json:"input,omitempty"`
	Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
	// Query results.
	Results Result `json:"results"`
}

type Resp struct {
	Output *RespOutput `json:"output,omitempty"`
}

// Get Metrics by Category
// Gets the metrics impacted by recommendations by showcase category for a store and period.
type Func struct {
	dashfuncz.UnimplementedDashFunc `json:"-"`
	Req                             *Req  `json:"req,omitempty"`
	Resp                            *Resp `json:"resp,omitempty"`
}

func (d *Func) DashSpec() dashfuncz.DashSpec {
	return dashfuncz.DashSpec{
		Id:      "relevance-fashion-dash-impacted-metrics-by-showcase-category",
		Version: "v1",
		Table:   "results.relevance-fashion-store-dash",
	}
}

func (d *Func) DashDataRefs() *dashfuncz.DashDataRefs {
	return &dashfuncz.DashDataRefs{
		Input: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if read && d.Req == nil {
					return nil
				}
				if d.Req == nil {
					d.Req = &Req{}
				}
				if read && d.Req.Input == nil {
					return nil
				}
				if d.Req.Input == nil {
					d.Req.Input = &ReqInput{}
				}
				return map[string]*schemaz.Schema{
					"dataset": {
						Desc:  &schemaz.Desc{Summary: "Dataset identifier."},
						Field: func() any { return &d.Req.Input.Dataset },
					},
					"params": {
						Desc: &schemaz.Desc{Summary: "Query params."},
						Object: func(read bool) map[string]*schemaz.Schema {
							if read && d.Req.Input.Params == nil {
								return nil
							}
							if d.Req.Input.Params == nil {
								d.Req.Input.Params = &Params{}
							}
							return map[string]*schemaz.Schema{
								"min_year_month": {
									Desc:  &schemaz.Desc{Summary: "First year-month of period (e.g. 2026-07)."},
									Field: func() any { return &d.Req.Input.Params.MinYearMonth },
								},
								"max_year_month": {
									Desc:  &schemaz.Desc{Summary: "Last year-month of period (e.g. 2026-11)."},
									Field: func() any { return &d.Req.Input.Params.MaxYearMonth },
								},
							}
						},
					},
				}
			},
		},
		Partitions: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if read && d.Req == nil {
					return nil
				}
				if d.Req == nil {
					d.Req = &Req{}
				}
				if read && d.Req.Partitions == nil {
					return nil
				}
				if d.Req.Partitions == nil {
					d.Req.Partitions = &ReqPartitions{}
				}
				return map[string]*schemaz.Schema{
					"store_id": {
						Desc:  &schemaz.Desc{Summary: "Store identifier."},
						Field: func() any { return &d.Req.Partitions.StoreId },
					},
				}
			},
		},
		Output: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if read && d.Resp == nil {
					return nil
				}
				if d.Resp == nil {
					d.Resp = &Resp{}
				}
				if read && d.Resp.Output == nil {
					return nil
				}
				if d.Resp.Output == nil {
					d.Resp.Output = &RespOutput{}
				}
				return map[string]*schemaz.Schema{
					"results": {
						Desc: &schemaz.Desc{Summary: "Query results."},
						Object: func(read bool) map[string]*schemaz.Schema {
							return map[string]*schemaz.Schema{
								"rows": {
									Desc: &schemaz.Desc{Summary: "Result rows."},
									Array: schemaz.NewArray(schemaz.ArrayOptions[[]*Row, *Row]{
										Slice: func() *[]*Row {
											if d.Resp.Output.Results.Rows == nil {
												d.Resp.Output.Results.Rows = []*Row{}
											}
											return &d.Resp.Output.Results.Rows
										},
										NewElement: func(idx int) *Row { return &Row{} },
										Get: func(idx int, element **Row) *schemaz.Schema {
											return &schemaz.Schema{
												Object: func(_ bool) map[string]*schemaz.Schema {
													return map[string]*schemaz.Schema{
														"showcase_category": {
															Desc:  &schemaz.Desc{Summary: "Showcase category name."},
															Field: func() any { return &(*element).ShowcaseCategory },
														},
														"recomendations": {
															Desc:  &schemaz.Desc{Summary: "Number of recommendations."},
															Field: func() any { return &(*element).Recomendations },
														},
														"clicks": {
															Desc:  &schemaz.Desc{Summary: "Number of clicks."},
															Field: func() any { return &(*element).Clicks },
														},
														"cart_adds": {
															Desc:  &schemaz.Desc{Summary: "Number of cart adds."},
															Field: func() any { return &(*element).CartAdds },
														},
														"purchases": {
															Desc:  &schemaz.Desc{Summary: "Number of purchases."},
															Field: func() any { return &(*element).Purchases },
														},
														"revenue": {
															Desc:  &schemaz.Desc{Summary: "Total revenue generated."},
															Field: func() any { return &(*element).Revenue },
														},
														"participation": {
															Desc:  &schemaz.Desc{Summary: "Participation rate."},
															Field: func() any { return &(*element).Participation },
														},
														"conversion_rate": {
															Desc:  &schemaz.Desc{Summary: "Conversion rate."},
															Field: func() any { return &(*element).ConversionRate },
														},
													}
												},
											}
										},
									}),
								},
							}
						},
					},
				}
			},
		},
	}
}

type RelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Id struct{}

func (RelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Id) RelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionDashImpactedMetricsByShowcaseCategoryV1 not implemented: run 'go generate ./...'")
}
