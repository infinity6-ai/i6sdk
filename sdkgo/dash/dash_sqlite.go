package dash

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"strings"

	_ "modernc.org/sqlite"
)

// sqliteExec executes a named query in an open SQLite database and returns the raw JSON bytes of the 'ret' column.
func sqliteExec(ctx context.Context, db *sql.Conn, dashName string, params any) ([]byte, error) {
	// 1. Fetch the raw parameterized SQL query from the namedqueries table
	var query string
	err := db.QueryRowContext(ctx, "SELECT query FROM namedqueries WHERE name = ?", dashName).Scan(&query)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("dash: named query %q not found in sqlite bundle", dashName)
		}
		return nil, fmt.Errorf("dash: failed to lookup named query %q: %w", dashName, err)
	}

	// 2. Bind parameters (convert to JSON string if complex, keep nil as nil)
	var boundParams []any
	if params != nil {
		if s, ok := params.(string); ok {
			boundParams = append(boundParams, s)
		} else {
			b, err := json.Marshal(params)
			if err != nil {
				return nil, fmt.Errorf("dash: failed to serialize parameter for query %q to JSON: %w", dashName, err)
			}
			boundParams = append(boundParams, string(b))
		}
	} else {
		// Provide an empty JSON object by default
		boundParams = append(boundParams, "{}")
	}

	// 3. Execute the SQL query
	rows, err := db.QueryContext(ctx, query, boundParams...)
	if err != nil {
		return nil, fmt.Errorf("dash: failed to execute sql query for %q: %w", dashName, err)
	}
	defer rows.Close()

	if !rows.Next() {
		return nil, nil // Empty result
	}

	cols, err := rows.Columns()
	if err != nil {
		return nil, fmt.Errorf("dash: failed to read column metadata: %w", err)
	}

	// 4. Find the 'ret' column (case-insensitive)
	retIndex := -1
	for i, c := range cols {
		if strings.EqualFold(c, "ret") {
			retIndex = i
			break
		}
	}

	if retIndex == -1 {
		return nil, fmt.Errorf("dash: query %q returned no 'ret' column", dashName)
	}

	// 5. Scan the 'ret' column
	dest := make([]any, len(cols))
	for i := range dest {
		dest[i] = new(any)
	}

	if err := rows.Scan(dest...); err != nil {
		return nil, fmt.Errorf("dash: failed to scan query result: %w", err)
	}

	retVal := *(dest[retIndex].(*any))
	if retVal == nil {
		return nil, nil
	}

	retStr := fmt.Sprintf("%v", retVal)
	return []byte(retStr), nil
}
