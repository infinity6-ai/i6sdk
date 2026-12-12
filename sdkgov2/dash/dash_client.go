package dash

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"reflect"

	"github.com/infinity6-ai/gox/schemaz/navz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	_ "modernc.org/sqlite"
)

// DBProvider resolves and opens a SQLite database connection for a specific dashboard partition.
type DBProvider interface {
	GetDB(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error)
}

// DBProviderFunc is an adapter to allow the use of ordinary functions as DB providers.
type DBProviderFunc func(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error)

func (f DBProviderFunc) GetDB(ctx context.Context, dataset, table string, partitions map[string]string) (*sql.DB, error) {
	return f(ctx, dataset, table, partitions)
}

// Options configures the analytical Dashboard client.
type Options struct {
	DBProvider DBProvider
}

// Client executes analytical SQL queries (DashFunc) against local SQLite bundles.
type Client struct {
	dbProvider DBProvider
}

// NewClient creates an initialized Dash client.
func NewClient(opts Options) *Client {
	return &Client{
		dbProvider: opts.DBProvider,
	}
}

// Execute runs a strictly-typed DashFunc query against the resolved SQLite bundle and hydrates its result.
func (c *Client) Execute(ctx context.Context, fn DashFunc) error {
	if c.dbProvider == nil {
		return fmt.Errorf("dash: DBProvider is not configured")
	}

	db, err := c.dbProvider.GetDB(ctx, fn.Dataset(), fn.Table(), fn.Partitions())
	if err != nil {
		return fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}

	rawBytes, err := sqliteExec(ctx, db, fn.DashName(), fn.Params())
	if err != nil {
		return err
	}

	if err := fn.SetResult(rawBytes); err != nil {
		return err
	}

	return nil
}

// PocExecute executes an sdkfuncz.Func analytical query directly, panicking if it is not
// an analytical query (TypClientQuery), resolving its SQLite bundle, executing the named query,
// and populating fn.Resp.Output.
func (c *Client) PocExecute(ctx context.Context, fn sdkfuncz.Func) (int, error) {
	if fn == nil {
		panic("dash: fn cannot be nil")
	}

	spec := fn.SdkFuncSpec()
	if spec.Typ != sdkfuncz.TypClientQuery {
		panic(fmt.Sprintf("dash: expected SdkFuncSpec.Typ to be %q, got %q", sdkfuncz.TypClientQuery, spec.Typ))
	}

	refs := fn.SdkFuncDataRefs()
	if refs == nil {
		return 400, fmt.Errorf("dash: sdkfunc data refs is nil")
	}

	// 1. Extract dataset using gox/schemaz/navz
	var dataset string
	if dsField := navz.GetField(refs.Input, "dataset"); dsField != nil {
		if s, ok := dsField.(fmt.Stringer); ok {
			dataset = s.String()
		} else {
			dataset = fmt.Sprint(dsField)
		}
	}
	if dataset == "" {
		return 400, fmt.Errorf("dash: dataset is required")
	}

	// 2. Resolve dash query name
	dashName := spec.Id
	if spec.Id == "dash-query" {
		if customName := navz.GetField(refs.Input, "dash_name"); customName != nil {
			if str := fmt.Sprint(customName); str != "" && str != "<nil>" {
				dashName = str
			}
		}
	}

	table := spec.Table

	// 3. Extract partitions using navz.GetField
	var partitions map[string]string
	if refs.Partitions != nil && refs.Partitions.Object != nil {
		if obj := refs.Partitions.Object(true); obj != nil {
			partitions = make(map[string]string, len(obj))
			for k := range obj {
				if f := navz.GetField(refs.Partitions, k); f != nil {
					if strPtr, ok := f.(*string); ok && strPtr != nil && *strPtr != "" {
						partitions[k] = *strPtr
					} else {
						str := fmt.Sprint(f)
						if str != "" && str != "<nil>" {
							partitions[k] = str
						}
					}
				}
			}
		}
	}

	// 4. Extract parameters using navz.Nav
	var params any
	if paramsSchema := navz.Nav(refs.Input, "params"); paramsSchema != nil {
		params = extractParams(paramsSchema)
	}

	if c.dbProvider == nil {
		return 500, fmt.Errorf("dash: DBProvider is not configured")
	}

	db, err := c.dbProvider.GetDB(ctx, dataset, table, partitions)
	if err != nil {
		return 500, fmt.Errorf("dash: failed to resolve sqlite database: %w", err)
	}

	rawRet, err := sqliteExec(ctx, db, dashName, params)
	if err != nil {
		return 500, err
	}

	if len(rawRet) == 0 {
		return 200, nil
	}

	wrapper := map[string]any{
		"resp": map[string]json.RawMessage{
			"output": rawRet,
		},
	}
	wrappedBytes, err := json.Marshal(wrapper)
	if err != nil {
		return 500, fmt.Errorf("dash: failed to marshal response wrapper: %w", err)
	}

	if err := json.Unmarshal(wrappedBytes, fn); err != nil {
		return 500, fmt.Errorf("dash: failed to populate sdkfunc response: %w", err)
	}

	return 200, nil
}

func extractParams(s *schemaz.Schema) any {
	if s == nil {
		return nil
	}
	if s.Field != nil {
		f := s.Field()
		if f == nil {
			return nil
		}
		rv := reflect.ValueOf(f)
		if rv.Kind() == reflect.Pointer {
			if rv.IsNil() {
				return nil
			}
			return rv.Elem().Interface()
		}
		return f
	}
	if s.Object != nil {
		obj := s.Object(true)
		if obj == nil {
			return nil
		}
		m := make(map[string]any, len(obj))
		for k, child := range obj {
			if val := extractParams(child); val != nil {
				m[k] = val
			}
		}
		return m
	}
	return nil
}
