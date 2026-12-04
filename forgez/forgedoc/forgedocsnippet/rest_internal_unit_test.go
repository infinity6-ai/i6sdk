package forgedocsnippet

import (
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/stretchr/testify/require"
)

func TestUnitRestPath(t *testing.T) {
	require.Equal(t, "/a/1.5/b", restPath("/a/{x}/b", map[string]any{"x": 1.5}))
	require.Equal(t, "/a/x%2Fy", restPath("/a/{x}", map[string]any{"x": "x/y"}))
	require.Equal(t, "/a/x/y%20z", restPath("/a/{x...}", map[string]any{"x": "x/y z"}))
	require.Equal(t, "/a/<x>", restPath("a/{x}", nil))
}

func TestUnitRestQuery(t *testing.T) {
	require.Equal(t, "", restQuery(nil))
	require.Equal(t, "?a=1&b=x+y&b=z&c=%7B%22k%22%3Atrue%7D", restQuery(map[string]any{
		"c": map[string]any{"k": true},
		"b": []any{"x y", "z"},
		"a": float64(1),
		"n": nil,
	}))
}

func TestUnitTokenPlaceholder(t *testing.T) {
	require.Equal(t, "", tokenPlaceholder(""))
	require.Equal(t, "", tokenPlaceholder("none"))
	require.Equal(t, "$I6_USER_TOKEN", tokenPlaceholder("user"))
	require.Equal(t, "$I6_DATASET_TOKEN", tokenPlaceholder("dataset"))
	require.Equal(t, "$I6_TOKEN", tokenPlaceholder("dataset|user"))
}

func TestUnitHeaderName(t *testing.T) {
	require.Equal(t, "x-i6-trace-id", headerName("x_i6_trace_id"))
	require.Equal(t, "authorization", headerName("authorization"))
}

func TestUnitShellQuote(t *testing.T) {
	require.Equal(t, `'it'\''s'`, shellQuote("it's"))
	require.Equal(t, `"a \"b\" \\ \` + "`" + `c\` + "`" + ` $X"`, shellDoubleQuote("a \"b\" \\ `c` $X"))
}

func TestUnitRestUnknownService(t *testing.T) {
	var c Collector
	_, ok := c.rest(&apispecz.Api{Spec: apispecz.ApiSpec{
		Id: "x", Method: "GET", Path: "/x",
		Desc: &schemaz.Desc{Labels: map[string]string{"servname": "nope"}},
	}}, nil)
	require.False(t, ok)
	require.ErrorContains(t, c.Err(), `api x: no default url for service "nope"`)
}
