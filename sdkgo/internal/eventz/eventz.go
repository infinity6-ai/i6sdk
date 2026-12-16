package eventz

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/laketbnamez"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// Doer abstracts the execution of an API request.
type Doer interface {
	Do(ctx context.Context, api apiz.Api) (int, error)
}

// Emitter encapsulates generic telemetry event emission for machine learning pipelines.
type Emitter struct {
	doer Doer
}

// NewEmitter creates a new telemetry Emitter.
func NewEmitter(doer Doer) *Emitter {
	return &Emitter{
		doer: doer,
	}
}

// TableStreamApi implements apiz.Api to dispatch stream events to a specific lake table.
type TableStreamApi struct {
	apiz.UnimplementedApi `json:"-"`
	TableName             string              `json:"-"`
	Req                   *TableStreamReq     `json:"req,omitempty"`
	Resp                  *TableStreamResp    `json:"resp,omitempty"`
}

type TableStreamReq struct {
	Params  *TableStreamParams  `json:"params,omitempty"`
	Payload *TableStreamPayload `json:"payload,omitempty"`
}

type TableStreamParams struct {
	Dataset string `json:"dataset"`
}

type TableStreamPayload struct {
	Data []any `json:"data"`
}

type TableStreamResp struct {
	Payload *TableStreamRespPayload `json:"payload,omitempty"`
}

type TableStreamRespPayload struct {
	Count int `json:"count"`
}

func (a *TableStreamApi) ApiSpec() apiz.ApiSpec {
	return apiz.ApiSpec{
		Id:     "ingest-stream-" + a.TableName,
		Method: "POST",
		Path:   "/api/ingest/dataset/{dataset}/stream/" + a.TableName,
	}
}

func (a *TableStreamApi) ApiDataRefs() *apiz.DataRefs {
	return &apiz.DataRefs{
		PathParams: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if read && a.Req == nil {
					return nil
				}
				if a.Req == nil {
					a.Req = &TableStreamReq{}
				}
				if read && a.Req.Params == nil {
					return nil
				}
				if a.Req.Params == nil {
					a.Req.Params = &TableStreamParams{}
				}
				return map[string]*schemaz.Schema{
					"dataset": {
						UrlValue: schemaz.ParseStr(&a.Req.Params.Dataset),
					},
				}
			},
		},
		ReqBody: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if read && a.Req == nil {
					return nil
				}
				if a.Req == nil {
					a.Req = &TableStreamReq{}
				}
				if read && a.Req.Payload == nil {
					return nil
				}
				if a.Req.Payload == nil {
					a.Req.Payload = &TableStreamPayload{}
				}
				return map[string]*schemaz.Schema{
					"data": {
						Field: func() any { return &a.Req.Payload.Data },
					},
				}
			},
		},
		RespBody: &schemaz.Schema{
			Object: func(read bool) map[string]*schemaz.Schema {
				if read && a.Resp == nil {
					return nil
				}
				if a.Resp == nil {
					a.Resp = &TableStreamResp{}
				}
				if read && a.Resp.Payload == nil {
					return nil
				}
				if a.Resp.Payload == nil {
					a.Resp.Payload = &TableStreamRespPayload{}
				}
				return map[string]*schemaz.Schema{
					"count": {
						Field: func() any { return &a.Resp.Payload.Count },
					},
				}
			},
		},
	}
}

// EmitTableEvent sends a single unified telemetry event record to the target event table stream.
func (e *Emitter) EmitTableEvent(ctx context.Context, eventTable laketbnamez.TableName, evt any) error {
	tableName := eventTable.Optional().Or("")
	if tableName == "" || e.doer == nil {
		return nil
	}

	dataset := ""
	if m, ok := evt.(map[string]any); ok {
		if ds, ok := m["dataset"].(string); ok {
			dataset = ds
		}
	} else {
		var m map[string]any
		if _, err := jsonz.Copy(evt, &m); err == nil {
			if ds, ok := m["dataset"].(string); ok {
				dataset = ds
			}
		}
	}

	apiInstance := &TableStreamApi{
		TableName: tableName,
		Req: &TableStreamReq{
			Params: &TableStreamParams{
				Dataset: dataset,
			},
			Payload: &TableStreamPayload{
				Data: []any{evt},
			},
		},
	}

	_, err := e.doer.Do(ctx, apiInstance)
	return err
}

// EmitPreSelect sends a pre-select telemetry event to the target eventApi.
func (e *Emitter) EmitPreSelect(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	return e.Emit(ctx, eventApi, evt)
}

// EmitPostSelect sends a post-select telemetry event to the target eventApi.
func (e *Emitter) EmitPostSelect(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	return e.Emit(ctx, eventApi, evt)
}

// Emit serializes and sends a generic telemetry event envelope to the target event API.
func (e *Emitter) Emit(ctx context.Context, eventApi string, evt infer.TelemetryEvent) error {
	if eventApi == "" || eventApi == "none" || e.doer == nil {
		return nil
	}

	apiInstance, err := sdkspecz.NewApi(eventApi)
	if err != nil {
		return fmt.Errorf("eventz: unrecognized inference telemetry event api %q: %w", eventApi, err)
	}

	data := map[string]any{}
	if _, err := jsonz.Copy(evt, &data); err != nil {
		return fmt.Errorf("eventz: telemetry event parsing error [%q]: %w", eventApi, err)
	}
	data["store_id"] = evt.Partitions["store_id"]
	delete(data, "partitions")

	envelope := map[string]any{
		"req": map[string]any{
			"params": map[string]any{
				"dataset": evt.Dataset,
			},
			"payload": map[string]any{
				"data": []any{data},
			},
		},
	}

	envelopeBytes, err := json.Marshal(envelope)
	if err != nil {
		return fmt.Errorf("eventz: failed to marshal telemetry envelope: %w", err)
	}

	if err := json.Unmarshal(envelopeBytes, apiInstance); err != nil {
		return fmt.Errorf("eventz: failed to unmarshal telemetry into api instance %T: %w", apiInstance, err)
	}

	_, err = e.doer.Do(ctx, apiInstance)
	return err
}
