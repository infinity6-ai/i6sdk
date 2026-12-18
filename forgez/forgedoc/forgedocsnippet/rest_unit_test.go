package forgedocsnippet_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocsnippet"
	"github.com/stretchr/testify/require"
)

func TestUnitApiRest(t *testing.T) {
	apis, fns := parseModel(t)

	t.Run("sample-fraction: path params, object query, header, body", func(t *testing.T) {
		var c forgedocsnippet.Collector
		got := c.Api(findApi(t, apis, "sample-fraction"))
		require.NoError(t, c.Err())
		require.Equal(t, `curl -X POST 'https://decsuite.app.rs.infinity6.ai/api/gox/routez/sample/fraction/0/0?precision=0&smsg=%7B%22message%22%3A%22%22%7D' \
  -H "x-i6-trace-id: <x_i6_trace_id>" \
  -H "Content-Type: application/json" \
  -d '{
  "messages": [
    {
      "message": ""
    }
  ],
  "reason": ""
}'
`, got.Curl)
		require.Equal(t, `POST /api/gox/routez/sample/fraction/0/0?precision=0&smsg=%7B%22message%22%3A%22%22%7D HTTP/1.1
Host: decsuite.app.rs.infinity6.ai
x-i6-trace-id: <x_i6_trace_id>
Content-Type: application/json

{
  "messages": [
    {
      "message": ""
    }
  ],
  "reason": ""
}
`, got.Http)
	})

	t.Run("user-auth-me-get: userz host, authorization header becomes the bearer token", func(t *testing.T) {
		var c forgedocsnippet.Collector
		got := c.Api(findApi(t, apis, "user-auth-me-get"))
		require.NoError(t, c.Err())
		require.Equal(t, "curl -X GET 'https://userz.app.rs.infinity6.ai/api/userz/auth/me' \\\n  -H \"Authorization: Bearer $I6_USER_TOKEN\"\n", got.Curl)
		require.Equal(t, "GET /api/userz/auth/me HTTP/1.1\nHost: userz.app.rs.infinity6.ai\nAuthorization: Bearer $I6_USER_TOKEN\n", got.Http)
	})

	t.Run("tf-model-predict: tfinfer host, dataset token, empty path params as placeholders", func(t *testing.T) {
		var c forgedocsnippet.Collector
		got := c.Api(findApi(t, apis, "tf-model-predict"))
		require.NoError(t, c.Err())
		require.Contains(t, got.Curl, "curl -X POST 'https://tfinfer.app.lb.infinity6.ai/api/model/dataset/<dataset>/<model_name>/<version>/predict'")
		require.Contains(t, got.Curl, `-H "Authorization: Bearer $I6_DATASET_TOKEN"`)
	})

	t.Run("functions have no REST snippets", func(t *testing.T) {
		var c forgedocsnippet.Collector
		got := c.Func(findFunc(t, fns, "relevance-fashion-fbt"))
		require.Empty(t, got.Curl)
		require.Empty(t, got.Http)
	})

	t.Run("every api gets curl and http", func(t *testing.T) {
		var c forgedocsnippet.Collector
		for _, a := range apis {
			got := c.Api(a)
			require.Contains(t, got.Curl, "curl -X ", a.Spec.Id)
			require.Contains(t, got.Http, " HTTP/1.1\nHost: ", a.Spec.Id)
		}
		require.NoError(t, c.Err())
	})
}

func TestUnitRenderSectionTabs(t *testing.T) {
	got := forgedocsnippet.RenderSection("code-sample", "Code Sample", forgedocsnippet.Snippets{Js: "a", Curl: "c", Http: "h"})
	require.Contains(t, got, `<button type="button" data-lang="javascript">JavaScript</button>`)
	require.Contains(t, got, `<button type="button" data-lang="curl">curl</button>`)
	require.Contains(t, got, `<button type="button" data-lang="http">HTTP</button>`)
	require.NotContains(t, got, `data-lang="python"`)
	require.Contains(t, got, `<pre data-lang="http"><code>h</code></pre>`)
}
