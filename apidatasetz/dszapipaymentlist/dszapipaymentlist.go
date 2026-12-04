//go:generate go run -C ../../mold . schemagen
package dszapipaymentlist

import (
	"context"
	"time"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solution"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
)

type PaymentLine struct {
	// Stripe invoice line identifier.
	Id string `json:"id"`
	// Solution product the line charges for.
	Solution solution.Solution `json:"solution"`
	// Line amount, in the minor unit of the currency.
	Amount int64 `json:"amount"`
	// Line description, as shown on the invoice.
	Description string `json:"description"`
}

type Payment struct {
	// Stripe invoice identifier.
	Id string `json:"id"`
	// Invoice number, as shown on the invoice.
	Number string `json:"number"`
	// Stripe invoice status: draft, open, paid, uncollectible or void.
	Status string `json:"status"`
	// Three-letter ISO currency code, in lowercase.
	Currency string `json:"currency"`
	// Amount due, in the minor unit of the currency.
	AmountDue int64 `json:"amount_due"`
	// Amount paid, in the minor unit of the currency.
	AmountPaid int64 `json:"amount_paid"`
	// When the invoice was created (UTC).
	Created time.Time `json:"created"`
	// Start of the billing period (UTC).
	PeriodStart time.Time `json:"period_start"`
	// End of the billing period (UTC).
	PeriodEnd time.Time `json:"period_end"`
	// URL to download the invoice PDF.
	InvoicePdfUrl string `json:"invoice_pdf_url"`
	// URL to download the receipt PDF.
	ReceiptPdfUrl string `json:"receipt_pdf_url"`
	// Invoice line items.
	Lines []PaymentLine `json:"lines"`
}

type ReqParams struct {
	// Dataset identifier.
	Dataset lakedsz.Dataset `json:"dataset"`
}

type Req struct {
	Params *ReqParams `json:"params,omitempty"`
}

type RespPayload struct {
	// Payment invoice records.
	Payments []Payment `json:"payments"`
}

type Resp struct {
	Payload *RespPayload `json:"payload,omitempty"`
}

// List Payments
// Lists all Stripe payment records for a dataset.
type Api struct {
	apiz.UnimplementedApi `json:"-"`
	Req                   *Req  `json:"req,omitempty"`
	Resp                  *Resp `json:"resp,omitempty"`
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Method: "GET",
		Path:   "/api/ds/dataset/{dataset}/payments",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{
					speclabeltokentype.Key: speclabeltokentype.Dataset,
				},
			}
		},
	}
}

type DatasetListPaymentsId struct{}

func (DatasetListPaymentsId) DatasetListPayments(ctx context.Context, api *Api) (int, error) {
	panic("DszListPayments not implemented: run 'go generate ./...'")
}
