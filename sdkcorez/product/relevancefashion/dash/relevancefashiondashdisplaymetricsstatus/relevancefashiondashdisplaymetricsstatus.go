package relevancefashiondashdisplaymetricsstatus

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
	// Source display identifier.
	SrcDisplayId string `json:"src_display_id"`
	// Number of raw recommendations.
	RecRaws float64 `json:"rec_raws"`
	// Number of recommendations shown.
	RecShows float64 `json:"rec_shows"`
	// Number of clicks.
	Clicks float64 `json:"clicks"`
	// Number of cart adds.
	CartAdds float64 `json:"cart_adds"`
	// Number of purchases.
	Purchases float64 `json:"purchases"`
	// Total revenue generated.
	Revenue float64 `json:"revenue"`
	// Unique sessions count.
	UniqueSessions float64 `json:"unique_sessions"`
	// ISO-8601 timestamp of last display activity.
	LastDisplayActivity string `json:"last_display_activity"`
	// Click-through rate.
	Ctr float64 `json:"ctr"`
	// Conversion rate.
	ConversionRate float64 `json:"conversion_rate"`
	// Performance uplift value.
	Uplift float64 `json:"uplift"`
	// Status indicator color for uplift.
	UpliftColor string `json:"uplift_color"`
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

// Get Display Metrics Status
// Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
type Func struct {
	dashfuncz.UnimplementedDashFunc `json:"-"`
	Req                             *Req  `json:"req,omitempty"`
	Resp                            *Resp `json:"resp,omitempty"`
}

func (d *Func) DashSpec() dashfuncz.DashSpec {
	return dashfuncz.DashSpec{
		Id:      "relevance-fashion-dash-display-metrics-status",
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
														"src_display_id": {
															Desc:  &schemaz.Desc{Summary: "Source display identifier."},
															Field: func() any { return &(*element).SrcDisplayId },
														},
														"rec_raws": {
															Desc:  &schemaz.Desc{Summary: "Number of raw recommendations."},
															Field: func() any { return &(*element).RecRaws },
														},
														"rec_shows": {
															Desc:  &schemaz.Desc{Summary: "Number of recommendations shown."},
															Field: func() any { return &(*element).RecShows },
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
														"unique_sessions": {
															Desc:  &schemaz.Desc{Summary: "Unique sessions count."},
															Field: func() any { return &(*element).UniqueSessions },
														},
														"last_display_activity": {
															Desc:  &schemaz.Desc{Summary: "ISO-8601 timestamp of last display activity."},
															Field: func() any { return &(*element).LastDisplayActivity },
														},
														"ctr": {
															Desc:  &schemaz.Desc{Summary: "Click-through rate."},
															Field: func() any { return &(*element).Ctr },
														},
														"conversion_rate": {
															Desc:  &schemaz.Desc{Summary: "Conversion rate."},
															Field: func() any { return &(*element).ConversionRate },
														},
														"uplift": {
															Desc:  &schemaz.Desc{Summary: "Performance uplift value."},
															Field: func() any { return &(*element).Uplift },
														},
														"uplift_color": {
															Desc:  &schemaz.Desc{Summary: "Status indicator color for uplift."},
															Field: func() any { return &(*element).UpliftColor },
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

type RelevanceFashionDashDisplayMetricsStatusV1Id struct{}

func (RelevanceFashionDashDisplayMetricsStatusV1Id) RelevanceFashionDashDisplayMetricsStatusV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionDashDisplayMetricsStatusV1 not implemented: run 'go generate ./...'")
}
