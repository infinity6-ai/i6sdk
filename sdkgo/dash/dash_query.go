package dash

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dashz/dashzquery"
)

func (c *Client) executeQuery(ctx context.Context, q *dashzquery.Func) (int, error) {
	if q.Req == nil || q.Req.Input == nil {
		return 400, fmt.Errorf("dash: query input is required")
	}
	var partitions map[string]string
	if q.Req.Partitions != nil {
		partitions = q.Req.Partitions.Partitions
	}
	opts := QueryOptions{
		Dataset:    q.Req.Input.Dataset.Get(),
		DashName:   q.Req.Input.DashName,
		Partitions: partitions,
		Params:     q.Req.Input.Params,
	}
	rawRet, err := c.QueryRaw(ctx, opts)
	if err != nil {
		return 500, err
	}
	var rows []any
	if len(rawRet) > 0 {
		if err := json.Unmarshal(rawRet, &rows); err != nil {
			var single any
			_ = json.Unmarshal(rawRet, &single)
			rows = []any{single}
		}
	}
	q.Resp = &dashzquery.Resp{
		Output: &dashzquery.RespOutput{
			Rows: rows,
		},
	}
	return 200, nil
}
