package infer

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer/internal/infernav"
)

// Client coordinates local candidate generation, model prediction, and hydration.
type Client struct {
	dbProvider        DBProvider
	predictor         ModelPredictor
	eventSink         EventSink
	statecache        StatecacheDBProvider
	statecacheUpdater StatecacheUpdater
}

// NewClient creates an initialized infer Client.
func NewClient(opts Options) *Client {
	return &Client{
		dbProvider:        opts.DBProvider,
		predictor:         opts.Predictor,
		eventSink:         opts.EventSink,
		statecache:        opts.Statecache,
		statecacheUpdater: opts.StatecacheUpdater,
	}
}

func schemaToAny(s *schemaz.Schema) any {
	if s == nil {
		return nil
	}
	var res any
	_ = json.Unmarshal(jsonz.MustFormat(s).Bytes(), &res)
	return res
}

// Execute runs an inference workflow function through the pipeline.
func (c *Client) Execute(ctx context.Context, fn inferfuncz.InferFunc, opts ...ExecuteOption) (int, error) {
	if fn == nil {
		panic("infer: fn cannot be nil")
	}

	if c.dbProvider == nil {
		return 500, fmt.Errorf("infer: DBProvider is not configured")
	}
	if c.predictor == nil {
		return 500, fmt.Errorf("infer: ModelPredictor is not configured")
	}

	var execOpts ExecuteOptions
	for _, opt := range opts {
		if opt != nil {
			opt(&execOpts)
		}
	}

	sink := c.eventSink
	if execOpts.EventSink != nil {
		sink = execOpts.EventSink
	}

	cb := execOpts.Callback
	if cb == nil {
		cb = DefaultCallback
	}

	spec := fn.InferSpec()
	refs := fn.InferDataRefs()

	if spec.ModelId == "" {
		return 400, fmt.Errorf("infer: model_id is required")
	}

	// 1. Resolve Partitions & Dataset
	partitions := infernav.GetPartitionsFromSchema(refs.Partitions)
	if partitions == nil {
		partitions = make(map[string]string)
	}

	dataset := infernav.GetDataset(refs).Optional().Or("")
	if dataset == "" {
		return 400, fmt.Errorf("infer: dataset is required")
	}

	version := partitions["version"]
	if version == "" {
		version = spec.Version
	}
	if version == "" {
		return 400, fmt.Errorf("infer: model version is required")
	}

	storeId := partitions["store_id"]
	recId := uuid.NewString()
	createdAt := time.Now().UTC().Format(time.RFC3339Nano)
	var preSelectCreatedAt string
	var postSelectCreatedAt string

	// conn is the one connection of this call: every query starts and ends on it (hydrate's TEMP
	// tables live on one connection, and the output and cache-write queries read them).
	var conn *sql.Conn
	emitTelemetry := func(execErr error) {
		finishedAt := time.Now().UTC().Format(time.RFC3339Nano)

		preSelectObj := schemaToAny(refs.PreSelect)
		if pMap, ok := preSelectObj.(map[string]any); ok && pMap != nil {
			if preSelectCreatedAt != "" {
				pMap["created_at"] = preSelectCreatedAt
			}
			preSelectObj = pMap
		}

		postSelectObj := schemaToAny(refs.PostSelect)
		if pMap, ok := postSelectObj.(map[string]any); ok && pMap != nil {
			if postSelectCreatedAt != "" {
				pMap["created_at"] = postSelectCreatedAt
			}
			postSelectObj = pMap
		}

		telemetryRecord := map[string]any{
			"id":            uuid.NewString(),
			"rec_id":        recId,
			"dataset":       dataset,
			"store_id":      storeId,
			"model_id":      spec.ModelId,
			"model_version": version,
			"partitions":    schemaToAny(refs.Partitions),
			"params":        schemaToAny(refs.Params),
			"pre_select":    preSelectObj,
			"post_select":   postSelectObj,
			"created_at":    createdAt,
			"finished_at":   finishedAt,
		}

		if execErr != nil {
			telemetryRecord["error"] = map[string]any{
				"message": execErr.Error(),
			}
		}

		if err := dispatchTelemetry(ctx, sink, spec.EventTable, telemetryRecord); err != nil {
			logger.Debug(ctx, "telemetry event failed", map[string]any{
				"table": spec.EventTable.Optional().Or(""),
				"error": err.Error(),
			})
		}
		if execErr == nil && conn != nil {
			c.reconcileCaches(ctx, conn, spec.ModelId, dataset, storeId, telemetryRecord)
		}
	}

	// Resolve local bundle SQLite database
	var err error
	db, err := c.dbProvider.OpenDB(ctx, dataset, spec.ModelId, partitions)
	if err != nil {
		execErr := fmt.Errorf("infer: failed to resolve SQLite db: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}
	defer db.Close()
	conn, err = db.Conn(ctx)
	if err != nil {
		execErr := fmt.Errorf("infer: failed to open SQLite connection: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}
	defer conn.Close()

	// 2. Stage 1: Feature generation query ({modelId}-input)
	paramsSchema := refs.Params
	var paramsJSON string
	if paramsSchema != nil {
		paramsJSON = string(jsonz.MustFormat(paramsSchema).Bytes())
	}
	if paramsJSON == "" {
		paramsJSON = "{}"
	}

	c.hydrateCaches(ctx, conn, spec.ModelId, dataset, storeId, paramsJSON)

	inputsJSON, err := sqliteExec(ctx, conn, spec.ModelId+"-input", paramsJSON)
	if err != nil {
		execErr := fmt.Errorf("infer: feature generation query failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	// 3. Stage 2: TensorFlow Model Prediction
	modelOutputs, err := c.predictor.Predict(ctx, dataset, spec.ModelId, version, partitions, normalizeTensorData(inputsJSON))
	if err != nil {
		execErr := fmt.Errorf("infer: model prediction failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	// 4. Stage 3: Candidate Hydration query ({modelId}-output) (?1: params, ?2: modelOutputs)
	candidatesJSON, err := sqliteExec(ctx, conn, spec.ModelId+"-output", paramsJSON, modelOutputs)
	if err != nil {
		execErr := fmt.Errorf("infer: output query failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}
	if len(candidatesJSON) == 0 {
		candidatesJSON = []byte("{}")
	}

	preSelectCreatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	// Populate refs.PreSelect
	if refs.PreSelect != nil {
		if _, err := jsonz.Parse(candidatesJSON, refs.PreSelect); err != nil {
			execErr := fmt.Errorf("infer: failed to populate pre_select schema: %w", err)
			emitTelemetry(execErr)
			return 500, execErr
		}
		infernav.SetRecId(refs.PreSelect, recId)
		infernav.SetCreatedAt(refs.PreSelect, preSelectCreatedAt)
	}

	// 5. Stage 4: Business logic callback in-place
	var preSelectData map[string]any
	if err := json.Unmarshal(candidatesJSON, &preSelectData); err != nil {
		execErr := fmt.Errorf("infer: failed to parse candidates: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}
	preSelectData["rec_id"] = recId
	preSelectData["created_at"] = preSelectCreatedAt

	var postSelectData any = make(map[string]any)
	if err := cb(ctx, paramsSchema, preSelectData, &postSelectData); err != nil {
		execErr := fmt.Errorf("infer: callback failed: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	postSelectCreatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	postSelectJSON, err := json.Marshal(postSelectData)
	if err != nil {
		execErr := fmt.Errorf("infer: failed to serialize post_select: %w", err)
		emitTelemetry(execErr)
		return 500, execErr
	}

	// Populate refs.PostSelect
	if refs.PostSelect != nil {
		if _, err := jsonz.Parse(postSelectJSON, refs.PostSelect); err != nil {
			execErr := fmt.Errorf("infer: failed to populate post_select schema: %w", err)
			emitTelemetry(execErr)
			return 500, execErr
		}
		infernav.SetRecId(refs.PostSelect, recId)
		infernav.SetCreatedAt(refs.PostSelect, postSelectCreatedAt)
	}

	// 6. Telemetry emission (success)
	emitTelemetry(nil)

	return 200, nil
}

func normalizeTensorData(inputsBytes []byte) string {
	inputsStr := string(inputsBytes)
	var rawTensors map[string]any
	if err := json.Unmarshal(inputsBytes, &rawTensors); err == nil {
		modified := false
		for _, v := range rawTensors {
			if tMap, ok := v.(map[string]any); ok {
				if dataStr, ok := tMap["data"].(string); ok && strings.HasPrefix(strings.TrimSpace(dataStr), "[") {
					var arr []any
					if err := json.Unmarshal([]byte(dataStr), &arr); err == nil {
						tMap["data"] = arr
						modified = true
					}
				}
			}
		}
		if modified {
			if fixedBytes, err := json.Marshal(rawTensors); err == nil {
				inputsStr = string(fixedBytes)
			}
		}
	}
	return inputsStr
}

func (c *Client) hydrateCaches(ctx context.Context, db *sql.Conn, modelId, dataset, storeId, paramsJSON string) {
	if c.statecache == nil {
		return
	}
	cacheReadQuery := fmt.Sprintf("%s-cache-read", modelId)
	rawDeps, found, err := sqliteExecOptional(ctx, db, cacheReadQuery, paramsJSON)
	if err != nil || !found || len(rawDeps) == 0 {
		return
	}

	var deps []any
	if err := json.Unmarshal(rawDeps, &deps); err != nil {
		return
	}

	for _, dep := range deps {
		var cacheName string
		switch v := dep.(type) {
		case string:
			cacheName = v
		case map[string]any:
			if n, ok := v["name"].(string); ok {
				cacheName = n
			}
		}
		if cacheName == "" {
			continue
		}

		c.hydrateCache(ctx, db, dataset, cacheName, storeId)
	}
}

// hydrateCache copies the state cache cacheName into a TEMP table on db. The table is created
// first, so the queries that read it work (empty) even when the cache can't be opened.
func (c *Client) hydrateCache(ctx context.Context, db *sql.Conn, dataset, cacheName, storeId string) {
	safeTable := "statecache_" + strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '_' {
			return r
		}
		return '_'
	}, cacheName)

	_, _ = db.ExecContext(ctx, fmt.Sprintf("CREATE TEMP TABLE IF NOT EXISTS %s (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT)", safeTable))

	cacheDB, err := c.statecache.OpenCacheDB(ctx, dataset, cacheName, storeId)
	if err != nil {
		return
	}
	defer cacheDB.Close()

	rows, err := cacheDB.QueryContext(ctx, "SELECT id, expires, updated, data FROM statecache")
	if err != nil {
		return
	}
	defer rows.Close()

	for rows.Next() {
		var id string
		var expires sql.NullInt64
		var updated sql.NullInt64
		var data sql.NullString
		if err := rows.Scan(&id, &expires, &updated, &data); err == nil {
			_, _ = db.ExecContext(ctx, fmt.Sprintf("INSERT OR REPLACE INTO %s (id, expires, updated, data) VALUES (?, ?, ?, ?)", safeTable), id, expires, updated, data)
		}
	}
}

func (c *Client) reconcileCaches(ctx context.Context, db *sql.Conn, modelId, dataset, storeId string, telemetryRecord map[string]any) {
	if c.statecacheUpdater == nil {
		return
	}
	cacheWriteQuery := fmt.Sprintf("%s-cache-write", modelId)
	telemetryBytes, err := json.Marshal(telemetryRecord)
	if err != nil {
		return
	}

	rawUpdates, found, err := sqliteExecOptional(ctx, db, cacheWriteQuery, string(telemetryBytes))
	if err != nil || !found || len(rawUpdates) == 0 {
		return
	}

	var parsed struct {
		Updates []struct {
			Name    string   `json:"name"`
			Puts    []any    `json:"puts"`
			Deletes []string `json:"deletes"`
		} `json:"updates"`
	}
	if err := json.Unmarshal(rawUpdates, &parsed); err != nil {
		return
	}

	for _, u := range parsed.Updates {
		if u.Name == "" || (len(u.Puts) == 0 && len(u.Deletes) == 0) {
			continue
		}
		_ = c.statecacheUpdater.UpdateStatecache(ctx, dataset, u.Name, storeId, u.Puts, u.Deletes)
	}
}
