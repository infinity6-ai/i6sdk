//go:generate go run -C ../../mold . schemagen
package dszapiplanlist

import (
	"context"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solution"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

type Plan struct {
	// Plan lookup key, in the form {solution}_{tier}_{frequency}_{name}.
	Key string `json:"key"`
	// Plan tier, taken from the key.
	Tier string `json:"tier"`
	// Billing frequency, taken from the key.
	Frequency string `json:"frequency"`
	// Plan name, taken from the key.
	Name string `json:"name"`
	// Description of the license price, from Stripe.
	Description string `json:"description"`
	// Three-letter ISO currency code, in lowercase.
	Currency string `json:"currency"`
	// License price, in the minor unit of the currency. Kept for compatibility; equals lic_amount.
	Amount int64 `json:"amount"`
	// License price, in the minor unit of the currency.
	LicAmount int64 `json:"lic_amount"`
	// Request price, in the minor unit of the currency.
	ReqAmount int64 `json:"req_amount"`
	// Price per request above the included requests, in cents with decimal places, as Stripe returns it. Empty when Stripe has no such value.
	ReqAmountDecimal string `json:"req_amount_decimal,omitempty"`
	// Requests included for free each period. Absent when not informed or unlimited.
	IncludedRequests *int64 `json:"included_requests,omitempty"`
	// Whether requests are free with no limit.
	IncludedRequestsUnlimited bool `json:"included_requests_unlimited"`
}

type ReqParams struct {
	// Solution product identifier.
	Solution solution.Solution `json:"solution"`
}

type Req struct {
	Params *ReqParams `json:"params,omitempty"`
}

type RespPayload struct {
	// Available subscription plans.
	Plans []Plan `json:"plans"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// List Subscription Plans
// Lists all available subscription pricing plans for a solution product.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: "GET",
		Path:   "/api/ds/solution/{solution}/plans",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.User,
				},
			}
		},
	}
}

type DatasetPlansListId struct{}

func (DatasetPlansListId) DatasetPlansList(ctx context.Context, api *Api) (int, error) {
	panic("DszPlansList not implemented: run 'go generate ./...'")
}
