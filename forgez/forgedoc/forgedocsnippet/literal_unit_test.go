package forgedocsnippet

import (
	"testing"

	"github.com/stretchr/testify/require"
)

func TestUnitLiteral(t *testing.T) {
	type testScenario struct {
		name   string
		in     any
		wantJs string
		wantPy string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		require.Equal(t, s.wantJs, literal(s.in, langJs, 0), "js")
		require.Equal(t, s.wantPy, literal(s.in, langPy, 0), "py")
	}

	scenarios := []testScenario{
		{name: "nil", in: nil, wantJs: "null", wantPy: "None"},
		{name: "true", in: true, wantJs: "true", wantPy: "True"},
		{name: "false", in: false, wantJs: "false", wantPy: "False"},
		{name: "int", in: 3, wantJs: "3", wantPy: "3"},
		{name: "float", in: 1.5, wantJs: "1.5", wantPy: "1.5"},
		{name: "string escapes", in: "a\"b<c>\n", wantJs: `"a\"b<c>\n"`, wantPy: `"a\"b<c>\n"`},
		{name: "empty map", in: map[string]any{}, wantJs: "{}", wantPy: "{}"},
		{name: "empty list", in: []any{}, wantJs: "[]", wantPy: "[]"},
		{name: "scalar list inline", in: []any{"a", 1}, wantJs: `["a", 1]`, wantPy: `["a", 1]`},
		{
			name:   "keys sorted, non-identifier key quoted in js",
			in:     map[string]any{"b": 1, "a-b": "x"},
			wantJs: "{\n  \"a-b\": \"x\",\n  b: 1,\n}",
			wantPy: "{\n    \"a-b\": \"x\",\n    \"b\": 1,\n}",
		},
		{
			name:   "list of objects spans lines",
			in:     []any{map[string]any{"k": true}},
			wantJs: "[\n  {\n    k: true,\n  },\n]",
			wantPy: "[\n    {\n        \"k\": True,\n    },\n]",
		},
	}
	for _, s := range scenarios {
		t.Run(s.name, func(t *testing.T) { check(t, s) })
	}
}
