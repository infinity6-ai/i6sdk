package forgedocapi_test

import (
	"context"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/stretchr/testify/require"
)

func TestUnitRenderContent(t *testing.T) {
	ctx := context.Background()
	parser := apispecz.New(forgejsschema.NewSdk())

	type testScenario struct {
		api           *apispecz.Api
		group         string
		wantContains  []string
		avoidContains []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		var c forgedocfields.Collector
		html := forgedocapi.RenderContent(ctx, s.api, s.group, &c, "")
		require.NoError(t, c.Err())
		for _, w := range s.wantContains {
			require.Contains(t, html, w)
		}
		for _, a := range s.avoidContains {
			require.NotContains(t, html, a)
		}
	}

	t.Run("Sample fraction API generates semantic sections", func(t *testing.T) {
		api := parser.ParseApi(ctx, routezsamplefraction.NewService().Api())
		check(t, testScenario{
			api:   api,
			group: "sample",
			wantContains: []string{
				"<article class=\"api-doc\">",
				"<section id=\"endpoint\">",
				"<code>POST</code>",
				"<code>/api/gox/routez/sample/fraction/{numerator}/{denominator}</code>",
				"<dt>Group</dt>",
				"<dd><code>sample</code></dd>",
				"<section id=\"parameters\">",
				"<section id=\"request-body\">",
				"<section id=\"response-body\">",
				"</article>",
			},
		})
	})

	t.Run("Dataset domain get with path params generates parameter table", func(t *testing.T) {
		api := parser.ParseApi(ctx, &dszapidomainsolutionget.Api{})
		check(t, testScenario{
			api:   api,
			group: "dataset",
			wantContains: []string{
				"<code>dataset</code>",
				"<td>Path</td>",
				"<td>Query</td>",
				"<code>solutions[].domain</code>",
				"<code>Array&lt;object&gt;</code>",
			},
			avoidContains: []string{
				"<th>Required</th>",
				"apiDatasetDomainGetRespPayload",
			},
		})
	})

	t.Run("Dataset list without path params handles parameters", func(t *testing.T) {
		api := parser.ParseApi(ctx, &dszapidatasetlist.Api{})
		check(t, testScenario{
			api:   api,
			group: "dataset",
			wantContains: []string{
				"<section id=\"parameters\">",
				"<code>GET</code>",
			},
		})
	})
}

func TestUnitRenderPage(t *testing.T) {
	ctx := context.Background()
	parser := apispecz.New(forgejsschema.NewSdk())
	api := parser.ParseApi(ctx, &dszapidomainsolutionget.Api{})

	type testScenario struct {
		template string
		group    string
		want     []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		page, err := forgedocapi.RenderPage(ctx, s.template, api, s.group, &forgedocfields.Collector{}, "", "")
		require.NoError(t, err)
		for _, w := range s.want {
			require.Contains(t, page, w)
		}
	}

	t.Run("Replaces title, id, group, method, and content", func(t *testing.T) {
		template := `<html><head><title>{{title}}</title></head><body><h1>{{id}} ({{group}})</h1><p>{{method}} {{path}}</p><main>{{content}}</main></body></html>`
		check(t, testScenario{
			template: template,
			group:    "dataset",
			want: []string{
				"<title>Get Store Solution Domain – dataset API | infinity6 SDK Reference</title>",
				"<h1>dataset-domain-get (dataset)</h1>",
				"<p>GET /api/ds/dataset/{dataset}/store/solution-domain</p>",
				"<article class=\"api-doc\">",
			},
		})
	})

	t.Run("Replaces granular placeholders", func(t *testing.T) {
		template := `<div>{{endpoint}}{{parameters}}{{request_body}}{{response_body}}</div>`
		check(t, testScenario{
			template: template,
			group:    "dataset",
			want: []string{
				"<section id=\"endpoint\">",
				"<section id=\"parameters\">",
				"<section id=\"request-body\">",
				"<section id=\"response-body\">",
			},
		})
	})

	t.Run("Leaves unknown placeholder untouched", func(t *testing.T) {
		template := `<div>{{unknown_placeholder}} - {{id}}</div>`
		page, err := forgedocapi.RenderPage(ctx, template, api, "dataset", &forgedocfields.Collector{}, "", "")
		require.NoError(t, err)
		require.True(t, strings.Contains(page, "{{unknown_placeholder}}"))
		require.True(t, strings.Contains(page, "dataset-domain-get"))
	})
}
