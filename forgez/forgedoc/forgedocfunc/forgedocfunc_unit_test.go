package forgedocfunc_test

import (
	"context"
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitRenderContent(t *testing.T) {
	ctx := context.Background()
	parser := forgesdkfunc.New(forgejsschema.NewSdk())

	type testScenario struct {
		fn            *forgesdkfunc.SdkFunc
		group         string
		wantContains  []string
		avoidContains []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		var c forgedocfields.Collector
		html := forgedocfunc.RenderContent(ctx, s.fn, s.group, &c, "")
		require.NoError(t, c.Err())
		for _, w := range s.wantContains {
			require.Contains(t, html, w)
		}
		for _, a := range s.avoidContains {
			require.NotContains(t, html, a)
		}
	}

	t.Run("Relevance fashion FBT generates semantic sections", func(t *testing.T) {
		fn := parser.ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})
		check(t, testScenario{
			fn:    fn,
			group: "relevance",
			wantContains: []string{
				"<article class=\"func-doc\">",
				"<section id=\"func-info\">",
				"<code>relevance-fashion-fbt</code>",
				"<dt>Group</dt>",
				"<dd><code>relevance</code></dd>",
				"<dt>Version</dt>",
				"<dd><code>v1</code></dd>",
				"<section id=\"input\">",
				"<code>dataset</code>",
				"<section id=\"partitions\">",
				"<code>store_id</code>",
				"<section id=\"params\">",
				"<code>skus[].sku_id</code>",
				"<section id=\"output\">",
				"<code>pre_select.results[].skus[].sku_id</code>",
				"<code>post_select.selected_sku_ids</code>",
				"<section id=\"request-sample\">",
				"<section id=\"response-sample\">",
				"</article>",
			},
			avoidContains: []string{
				"sdkFuncRelevanceFashionFbt",
			},
		})
	})

	t.Run("Dash funnel function generates parameters and info", func(t *testing.T) {
		fn := parser.ParseDashFunc(ctx, &relevancefashiondashfunnel.Func{})
		check(t, testScenario{
			fn:    fn,
			group: "relevance",
			wantContains: []string{
				"<article class=\"func-doc\">",
				"<code>relevance-fashion-dash-funnel</code>",
				"<dt>Group</dt>",
				"<dd><code>relevance</code></dd>",
			},
		})
	})
}

func TestUnitRenderPage(t *testing.T) {
	ctx := context.Background()
	parser := forgesdkfunc.New(forgejsschema.NewSdk())
	fn := parser.ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})

	type testScenario struct {
		template string
		group    string
		want     []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		page, err := forgedocfunc.RenderPage(ctx, s.template, fn, s.group, &forgedocfields.Collector{}, "", "")
		require.NoError(t, err)
		for _, w := range s.want {
			require.Contains(t, page, w)
		}
	}

	t.Run("Replaces title, id, group, version, and content", func(t *testing.T) {
		template := `<html><head><title>{{title}}</title></head><body><h1>{{id}} ({{group}})</h1><p>v={{version}} typ={{func_type}}</p><main>{{content}}</main></body></html>`
		check(t, testScenario{
			template: template,
			group:    "relevance",
			want: []string{
				"<title>relevance-fashion-fbt – relevance Function | infinity6 SDK Reference</title>",
				"<h1>relevance-fashion-fbt (relevance)</h1>",
				"<p>v=v1 typ=client_infer</p>",
				"<article class=\"func-doc\">",
			},
		})
	})

	t.Run("Replaces granular placeholders", func(t *testing.T) {
		template := `<div>{{func_info}}{{input}}{{partitions}}{{output}}{{request_sample}}{{response_sample}}</div>`
		check(t, testScenario{
			template: template,
			group:    "relevance",
			want: []string{
				"<section id=\"func-info\">",
				"<section id=\"input\">",
				"<section id=\"partitions\">",
				"<section id=\"output\">",
				"<section id=\"request-sample\">",
				"<section id=\"response-sample\">",
			},
		})
	})

	t.Run("Leaves unknown placeholder untouched", func(t *testing.T) {
		template := `<div>{{unknown_placeholder}} - {{id}}</div>`
		page, err := forgedocfunc.RenderPage(ctx, template, fn, "relevance", &forgedocfields.Collector{}, "", "")
		require.NoError(t, err)
		require.True(t, strings.Contains(page, "{{unknown_placeholder}}"))
		require.True(t, strings.Contains(page, "relevance-fashion-fbt"))
	})
}
