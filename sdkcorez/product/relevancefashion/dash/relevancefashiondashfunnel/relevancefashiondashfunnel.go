package relevancefashiondashfunnel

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
	// Event type name.
	EventType string `json:"event_type"`
	// Whether event originated from recommendation.
	FromRec string `json:"from_rec"`
	// Event count.
	QtEvents string `json:"qt_events"`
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

// Get Funnel
// Gets the event counts of the recommendation funnel for a store and period.
type Func struct {
	dashfuncz.UnimplementedDashFunc `json:"-"`
	Req                             *Req  `json:"req,omitempty"`
	Resp                            *Resp `json:"resp,omitempty"`
}

func (d *Func) DashSpec() dashfuncz.DashSpec {
	return dashfuncz.DashSpec{
		Id:      "relevance-fashion-dash-funnel",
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
														"event_type": {
															Desc:  &schemaz.Desc{Summary: "Event type name."},
															Field: func() any { return &(*element).EventType },
														},
														"from_rec": {
															Desc:  &schemaz.Desc{Summary: "Whether event originated from recommendation."},
															Field: func() any { return &(*element).FromRec },
														},
														"qt_events": {
															Desc:  &schemaz.Desc{Summary: "Event count."},
															Field: func() any { return &(*element).QtEvents },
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

type RelevanceFashionDashFunnelV1Id struct{}

func (RelevanceFashionDashFunnelV1Id) RelevanceFashionDashFunnelV1(ctx context.Context, fn *Func) (int, error) {
	panic("RelevanceFashionDashFunnelV1 not implemented: run 'go generate ./...'")
}
