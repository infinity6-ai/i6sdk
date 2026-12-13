package infer

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	_ "modernc.org/sqlite"
)

// sqliteExec executes a named query in an open SQLite database and returns the raw JSON bytes of the 'ret' column.
func sqliteExec(ctx context.Context, db *sql.DB, queryName string, params ...any) ([]byte, error) {
	// 1. Fetch the raw parameterized SQL query from the namedqueries table
	var query string
	err := db.QueryRowContext(ctx, "SELECT query FROM namedqueries WHERE name = ?", queryName).Scan(&query)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("infer: named query %q not found in sqlite bundle", queryName)
		}
		return nil, fmt.Errorf("infer: failed to lookup named query %q: %w", queryName, err)
	}

	// 2. Bind parameters
	boundParams := make([]any, len(params))
	for i, p := range params {
		switch v := p.(type) {
		case nil:
			boundParams[i] = nil
		case *schemaz.Schema:
			if v == nil {
				boundParams[i] = "{}"
			} else {
				boundParams[i] = string(jsonz.MustFormat(v).Bytes())
			}
		case string:
			boundParams[i] = v
		case int, int8, int16, int32, int64, uint, uint8, uint16, uint32, uint64, float32, float64, bool:
			boundParams[i] = v
		default:
			b, err := json.Marshal(p)
			if err != nil {
				return nil, fmt.Errorf("infer: failed to serialize parameter %d for query %q to JSON: %w", i, queryName, err)
			}
			boundParams[i] = string(b)
		}
	}

	// 3. Execute query and scan the 'ret' column directly
	var ret *string
	err = db.QueryRowContext(ctx, "SELECT ret FROM ("+query+")", boundParams...).Scan(&ret)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("infer: failed to execute sql query for %q: %w", queryName, err)
	}

	if ret == nil {
		return nil, nil
	}
	return []byte(*ret), nil
}
