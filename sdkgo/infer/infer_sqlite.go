package infer

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

	_ "modernc.org/sqlite"
)

// sqliteExec executes a named query in an open SQLite database and returns the raw JSON bytes of the 'ret' column.
func sqliteExec(ctx context.Context, db *sql.Conn, queryName string, params ...any) ([]byte, error) {
	// 1. Fetch the raw parameterized SQL query from the namedqueries table
	var query string
	err := db.QueryRowContext(ctx, "SELECT query FROM namedqueries WHERE name = ?", queryName).Scan(&query)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("infer: named query %q not found in sqlite bundle", queryName)
		}
		return nil, fmt.Errorf("infer: failed to lookup named query %q: %w", queryName, err)
	}

	cleanQuery := strings.TrimSpace(query)
	cleanQuery = strings.TrimSuffix(cleanQuery, ";")

	// 2. Execute the query directly
	rows, err := db.QueryContext(ctx, cleanQuery, params...)
	if err != nil {
		return nil, fmt.Errorf("infer: failed to execute sql query for %q: %w", queryName, err)
	}
	defer rows.Close()

	if !rows.Next() {
		return nil, nil
	}

	cols, err := rows.Columns()
	if err != nil {
		return nil, fmt.Errorf("infer: failed to read column metadata: %w", err)
	}

	retIndex := -1
	for i, c := range cols {
		if strings.EqualFold(c, "ret") {
			retIndex = i
			break
		}
	}
	if retIndex == -1 {
		return nil, fmt.Errorf("infer: query %q returned no 'ret' column", queryName)
	}

	dest := make([]any, len(cols))
	for i := range dest {
		var val any
		dest[i] = &val
	}

	if err := rows.Scan(dest...); err != nil {
		return nil, fmt.Errorf("infer: failed to scan query result: %w", err)
	}

	retVal := *(dest[retIndex].(*any))
	if retVal == nil {
		return nil, nil
	}

	switch v := retVal.(type) {
	case []byte:
		return v, nil
	case string:
		return []byte(v), nil
	default:
		return []byte(fmt.Sprintf("%v", v)), nil
	}
}

// sqliteExecOptional executes a named query if present in namedqueries, returning false if absent.
func sqliteExecOptional(ctx context.Context, db *sql.Conn, queryName string, params ...any) ([]byte, bool, error) {
	var query string
	err := db.QueryRowContext(ctx, "SELECT query FROM namedqueries WHERE name = ?", queryName).Scan(&query)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, false, nil
		}
		return nil, false, fmt.Errorf("infer: failed to lookup named query %q: %w", queryName, err)
	}

	res, err := sqliteExec(ctx, db, queryName, params...)
	if err != nil {
		return nil, false, err
	}
	return res, true, nil
}
