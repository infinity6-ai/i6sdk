package infer

import (
	"context"
	"fmt"
)

// SelectOptions configures result selection and telemetry tracking.
type SelectOptions struct {
	Dataset       string
	ModelName     string
	ModelVersion  string
	SessionId     string
	UserId        string
	RecId         string
	EventApi      string
	Partitions    map[string]string
	Req           any
	Results       any
	SelectResults func(req any, results any) any
}

// DefaultSelectResults returns the raw inference query results as-is without modification.
func DefaultSelectResults(_ any, results any) any {
	return results
}

// SelectResults applies recommendation selection, dispatches recshow telemetry, and returns final recommendations.
func (c *Client) SelectResults(ctx context.Context, opts SelectOptions) (any, error) {
	if opts.RecId == "" {
		return nil, fmt.Errorf("infer: rec_id is required")
	}
	if opts.SessionId == "" || opts.UserId == "" {
		return nil, fmt.Errorf("infer: session_id and user_id are required")
	}
	if opts.EventApi == "" {
		return nil, fmt.Errorf("infer: event_api is required")
	}

	callback := opts.SelectResults
	if callback == nil {
		callback = DefaultSelectResults
	}

	selected := callback(opts.Req, opts.Results)
	if selected == nil {
		return nil, fmt.Errorf("infer: select_results must return a value")
	}

	storeId := ""
	if opts.Partitions != nil {
		storeId = opts.Partitions["store_id"]
	}

	modelVersion := opts.ModelVersion
	if modelVersion == "" && opts.Partitions != nil {
		modelVersion = opts.Partitions["version"]
	}

	c.sendRecEvent(
		ctx,
		opts.Dataset,
		opts.ModelName,
		modelVersion,
		storeId,
		opts.SessionId,
		opts.UserId,
		opts.RecId,
		"recshow",
		selected,
		opts.EventApi,
	)

	return selected, nil
}
