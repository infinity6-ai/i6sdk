package relevancefashiondashcoverage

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
	// Catalog recommendation coverage percentage.
	RecomendationCoverage float64 `json:"recomendation_coverage"`
	// Recommended items count.
	RecommendedItems float64 `json:"recommended_items"`
	// Recommendable items count.
	RecommendableItems float64 `json:"recommendable_items"`
	// Long-tail coverage percentage.
	LongTailCoverage float64 `json:"long_tail_coverage"`
	// Top 1 coverage percentage.
	Top1Coverage float64 `json:"top_1_coverage"`
	// Top 1 to 5 coverage percentage.
	Top1To5Coverage float64 `json:"top_1_to_5_coverage"`
	// Top 5 to 10 coverage percentage.
	Top5To10Coverage float64 `json:"top_5_to_10_coverage"`
	// Bottom 90 coverage percentage.
	Bottom90Coverage float64 `json:"bottom_90_coverage"`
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

// Get Coverage
// Gets the recommendation coverage of the catalog for a store and period.
type Func struct {
	dashfuncz.UnimplementedDashFunc `json:"-"`
	Req                             *Req  `json:"req,omitempty"`
	Resp                            *Resp `json:"resp,omitempty"`
}

func (d *Func) DashSpec() dashfuncz.DashSpec {
	return dashfuncz.DashSpec{
		Id:      "relevance-fashion-dash-coverage",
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
														"recomendation_coverage": {
															Desc:  &schemaz.Desc{Summary: "Catalog recommendation coverage percentage."},
															Field: func() any { return &(*element).RecomendationCoverage },
														},
														"recommended_items": {
															Desc:  &schemaz.Desc{Summary: "Recommended items count."},
															Field: func() any { return &(*element).RecommendedItems },
														},
														"recommendable_items": {
															Desc:  &schemaz.Desc{Summary: "Recommendable items count."},
															Field: func() any { return &(*element).RecommendableItems },
														},
														"long_tail_coverage": {
															Desc:  &schemaz.Desc{Summary: "Long-tail coverage percentage."},
															Field: func() any { return &(*element).LongTailCoverage },
														},
														"top_1_coverage": {
															Desc:  &schemaz.Desc{Summary: "Top 1 coverage percentage."},
															Field: func() any { return &(*element).Top1Coverage },
														},
														"top_1_to_5_coverage": {
															Desc:  &schemaz.Desc{Summary: "Top 1 to 5 coverage percentage."},
															Field: func() any { return &(*element).Top1To5Coverage },
														},
														"top_5_to_10_coverage": {
															Desc:  &schemaz.Desc{Summary: "Top 5 to 10 coverage percentage."},
															Field: func() any { return &(*element).Top5To10Coverage },
														},
														"bottom_90_coverage": {
															Desc:  &schemaz.Desc{Summary: "Bottom 90 coverage percentage."},
															Field: func() any { return &(*element).Bottom90Coverage },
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

type RelevanceFashionDashCoverageV1Id struct{}

func (RelevanceFashionDashCoverageV1Id) RelevanceFashionDashCoverageV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionDashCoverageV1 not implemented: run 'go generate ./...'")
}
