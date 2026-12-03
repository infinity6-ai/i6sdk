package sdkwebdocs_test

import (
	"context"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdocs"
	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdts"
	"github.com/stretchr/testify/require"
)

func TestUnitDocsPages(t *testing.T) {
	type testScenario struct {
		generated   string
		contains    []string
		notContains []string
	}

	ctx := context.Background()
	outDir := t.TempDir()

	err := sdkwebdocs.Run(ctx, sdkwebdocs.Options{
		DtsPath:      filepath.Join("..", "..", "dist", "types"),
		SrcPath:      filepath.Join("..", "..", "src", "main"),
		OutDir:       outDir,
		BaseUrl:      "https://stack.infinity6.ai",
		AllowMissing: true,
	})
	require.NoError(t, err)

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		actualBytes, err := os.ReadFile(filepath.Join(outDir, s.generated))
		require.NoError(t, err)

		for _, want := range s.contains {
			require.Contains(t, string(actualBytes), want)
		}
		for _, unwanted := range s.notContains {
			require.NotContains(t, string(actualBytes), unwanted)
		}
	}

	t.Run("API method page has title, fields and example", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dataset-create-customer-portal.html"),
			contains: []string{
				"<title>Create Customer Portal (sdk.apis().dataset().createCustomerPortal) — i6 Web SDK</title>",
				`id="field-params-dataset"`,
				`id="field-payload-locale"`,
				`id="field-payload-return_url"`,
				`id="resp-payload-url"`,
				`data-default-code="const result = await sdk.apis().dataset().createCustomerPortal({`,
				`<span class="panel-label">See the requests</span>`,
			},
		})
	})

	t.Run("Home page title has no suffix, other pages end with i6 Web SDK", func(t *testing.T) {
		check(t, testScenario{generated: "index.html", contains: []string{"<title>i6 Web SDK Reference</title>"}})
		check(t, testScenario{generated: "types.html", contains: []string{"<title>Types &amp; Helpers Reference — i6 Web SDK</title>"}})
		check(t, testScenario{generated: "404.html", contains: []string{"<title>Page Not Found — i6 Web SDK</title>"}})
	})

	t.Run("Types page has no Methods section and renders doc Markdown", func(t *testing.T) {
		check(t, testScenario{
			generated:   "types.html",
			contains:    []string{"Options of <code>selectResults</code>."},
			notContains: []string{`id="methods"`, "Options of `selectResults`"},
		})
	})

	t.Run("JSDoc links go to the method page and the types page, the meta description is plain text", func(t *testing.T) {
		check(t, testScenario{
			generated: "tokens-get-valid-dataset-access-token.html",
			contains: []string{
				`via <a href="tokens-get-valid-access-token.html">Tokens#getValidAccessToken</a>.`,
				`the resulting <a href="types.html#type-DatasetToken">DatasetToken</a> in localStorage`,
			},
		})
		check(t, testScenario{
			generated:   "auth-user.html",
			contains:    []string{`use <a href="auth-require-user.html">Auth#requireUser</a> to`, `Does not redirect; use Auth#requireUser to automatically`},
			notContains: []string{"{@link"},
		})
	})

	t.Run("A field is optional only when its type ends with ?", func(t *testing.T) {
		// payload.app is a string (required) whose doc says "Optional".
		check(t, testScenario{
			generated: filepath.Join("apis", "user-auth-google.html"),
			contains:  []string{`<td class="field-name"><code>payload.app</code></td>`},
		})
	})

	t.Run("404 page links its assets from the docs root", func(t *testing.T) {
		check(t, testScenario{
			generated: "404.html",
			contains: []string{
				`<link rel="stylesheet" href="/docs.css">`,
				`<a href="/index.html" class="btn btn-primary">`,
			},
		})
	})

	t.Run("Handwritten method page has title, fields and example", func(t *testing.T) {
		check(t, testScenario{
			generated: "infer-run.html",
			contains: []string{
				"<title>run (sdk.infer().run) — i6 Web SDK</title>",
				`id="field-opts-modelName"`,
				`id="field-opts-partitions"`,
				`data-default-code="const result = await sdk.infer().run({`,
			},
		})
	})

	t.Run("API method page example is the SDK sample, with array items filled", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dataset-signed-url.html"),
			contains: []string{
				"    paths: [\n      {\n        method: &#34;&#34;,\n        path: &#34;&#34;,\n      },\n    ],",
			},
		})
	})

	t.Run("ingest.upload page shows its example without Try it", func(t *testing.T) {
		check(t, testScenario{
			generated: "ingest-upload.html",
			contains: []string{
				"<title>upload (sdk.ingest().upload) — i6 Web SDK</title>",
				"<h2>Example</h2>",
				"<pre><code>const result = await sdk.ingest().upload({",
			},
			notContains: []string{"Try It", "tryit.js"},
		})
	})

	t.Run("API method page has a response example and previous / next links", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dataset-signed-url.html"),
			contains: []string{
				`<section class="section-example" id="response-example">`,
				"<pre><code>{\n  &#34;urls&#34;: [\n    {\n      &#34;url&#34;: &#34;&#34;\n    }\n  ]\n}</code></pre>",
				`class="page-nav-link" href="../apis/dataset-sample-fraction.html"`,
				`class="page-nav-link page-nav-next" href="../apis/dataset-store-display-create.html"`,
			},
		})
	})

	t.Run("Grant fields get a number in Try it and in the response example", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "user-dataset-token-access-create.html"),
			contains: []string{
				"    grants: 0,\n",
				"  &#34;grants&#34;: 0,\n",
			},
		})
	})

	t.Run("Search index lists methods, types and fields", func(t *testing.T) {
		check(t, testScenario{
			generated: "search.json",
			contains: []string{
				`{"t":"signedUrl","k":"API","u":"apis/dataset-signed-url.html","c":"sdk.apis().dataset()",`,
				`{"t":"I6SdkConfig","k":"Type","u":"types.html#type-I6SdkConfig",`,
				`{"t":"payload.paths.method","k":"Field","u":"apis/dataset-signed-url.html#field-payload-paths-method","c":"apis().dataset().signedUrl"`,
				`{"t":"Dataset","k":"Group","u":"apis/dataset.html","c":"sdk.apis().dataset()",`,
			},
		})
	})

	t.Run("Method page links SDK types to the types page in a new tab", func(t *testing.T) {
		check(t, testScenario{
			generated: "sdk-config.html",
			contains: []string{
				`<a class="type-link" href="types.html#type-I6SdkConfig" target="_blank" rel="noopener">I6SdkConfig</a>`,
			},
		})
	})

	t.Run("Method page has the stack layout: open nav group, active link, sections, support", func(t *testing.T) {
		check(t, testScenario{
			generated: "sdk-config.html",
			contains: []string{
				`<img src="i6creation-stack-logo.png" alt="i6Creation Stack" class="logo-img">`,
				`<details class="nav-group" open>`,
				`class="nav-sublink active" href="sdk-config.html"`,
				`<section class="section-example" id="try-it">`,
				`<script src="highlight.js"></script>`,
				`<a class="support-btn" href="mailto:suporte@infinity6.ai">Send email</a>`,
				`<a class="support-btn" href="https://wa.me/5519971272931" target="_blank" rel="noopener">Open WhatsApp</a>`,
			},
		})
	})

	t.Run("Sidebar names wrap between their camelCase words", func(t *testing.T) {
		check(t, testScenario{
			generated: "index.html",
			contains: []string{
				`<span class="nav-label">scheduler<wbr>Deactivate<wbr>Relevance<wbr>Fashion<wbr>Relevance<wbr>Fashion<wbr>Batch<wbr>Ingest</span>`,
				`<span class="nav-label">fashion<wbr>Dash<wbr>Impacted<wbr>Metrics<wbr>By<wbr>Showcase<wbr>Category<wbr>V1</span>`,
			},
		})
	})

	t.Run("API method page links SDK types with its relative path", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dataset-list-datasets.html"),
			contains: []string{
				`<a class="type-link" href="../types.html#type-Grant" target="_blank" rel="noopener">Grant</a>`,
			},
		})
	})

	t.Run("API group page lists its methods with their grouped call", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dataset.html"),
			contains: []string{
				"<title>Dataset Reference — i6 Web SDK</title>",
				`<div class="call-path"><code>sdk.apis().dataset()</code></div>`,
				`<a href="../apis/dataset-signed-url.html" class="card-title">signedUrl</a>`,
				`<code class="card-call">sdk.apis().dataset().signedUrl</code>`,
				`<details class="nav-group" open>`,
				`class="nav-sublink active" href="../apis/dataset.html">Overview</a>`,
			},
		})
	})

	t.Run("APIs overview has a card per group and every method with its full call", func(t *testing.T) {
		check(t, testScenario{
			generated: "apis.html",
			contains: []string{
				`<a href="apis/dataset.html" class="card-title">Dataset`,
				`<code class="card-call">sdk.apis().user()</code>`,
				`<code class="card-call">sdk.apis().dataset().createStore</code>`,
				`<code class="card-call">sdk.apis().pipe().get</code>`,
			},
			notContains: []string{"sdk.apis().createStore", `<details class="nav-group" open>`},
		})
	})

	t.Run("Function page shows the grouped call, in its group's sidebar list", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("functions", "relevance-fashion-fbt-v1.html"),
			contains: []string{
				`<div class="call-path"><code>sdk.funcs().relevance().fashionFbtV1</code></div>`,
				`data-default-code="const result = await sdk.funcs().relevance().fashionFbtV1({`,
				`class="nav-sublink active" href="../functions/relevance-fashion-fbt-v1.html"`,
			},
		})
	})

	t.Run("Previous / next go on from one group to the next", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dataset-update-subscription-plan.html"),
			contains:  []string{`class="page-nav-link page-nav-next" href="../apis/ingest-event-relevance-fashion-catalog.html"`},
		})
	})

	t.Run("A method page opens only its own group in the sidebar", func(t *testing.T) {
		b, err := os.ReadFile(filepath.Join(outDir, "apis", "user-auth-me.html"))
		require.NoError(t, err)
		require.Equal(t, 1, strings.Count(string(b), `<details class="nav-group" open>`))
		require.Contains(t, string(b), `<summary class="nav-group-btn active" title="sdk.apis().user()">`)
	})

	t.Run("Site URLs and calls have no flat API or function names", func(t *testing.T) {
		check(t, testScenario{
			generated:   "sitemap.xml",
			notContains: []string{"/dsz-", "/ingestz-", "/pipez-", "/tfz-", "/product-relevance-"},
		})
		check(t, testScenario{
			generated:   "index.html",
			notContains: []string{"sdk.apis().dsz", "sdk.apis().ingestz", "sdk.apis().pipez", "sdk.apis().tfz", "sdk.funcs().productRelevance"},
		})
	})

	t.Run("Every call the docs print is a method of its group class in the SDK", func(t *testing.T) {
		src, err := os.ReadFile(filepath.Join("..", "..", "src", "main", "sdkapis", "sdkapis.js"))
		if os.IsNotExist(err) {
			t.Skip("sdkapis.js is not generated")
		}
		require.NoError(t, err)
		classes := jsClassBodies(string(src))

		var calls []string
		for _, page := range []string{"apis.html", "functions.html"} {
			b, err := os.ReadFile(filepath.Join(outDir, page))
			require.NoError(t, err)
			for _, m := range reCardCall.FindAllStringSubmatch(string(b), -1) {
				calls = append(calls, m[1])
			}
		}
		require.Greater(t, len(calls), 50)
		for _, call := range calls {
			m := reGroupedCall.FindStringSubmatch(call)
			require.NotNil(t, m, call)
			class := strings.ToUpper(m[2][:1]) + m[2][1:]
			if m[1] == "apis" {
				class += "Apis"
			} else {
				class += "Funcs"
			}
			body, ok := classes[class]
			require.True(t, ok, "%s: no class %s in sdkapis.js", call, class)
			require.Regexp(t, `(?m)^  (async )?`+regexp.QuoteMeta(m[3])+`\(`, body, "%s: no method %s in class %s", call, m[3], class)
		}
	})

	t.Run("Types page links SDK types to its own anchors", func(t *testing.T) {
		check(t, testScenario{
			generated: "types.html",
			contains: []string{
				`id="type-I6SdkConfig"`,
				`<a class="share-btn" href="#type-I6SdkConfig" title="Copy link" aria-label="Copy link to I6SdkConfig">`,
				`<code>Array&lt;<a class="type-link" href="#type-WarmupModelOptions">WarmupModelOptions</a>&gt;</code>`,
			},
		})
	})

}

var (
	reCardCall    = regexp.MustCompile(`<code class="card-call">(sdk\.(?:apis|funcs)\(\)\.[a-z]+\(\)\.[A-Za-z0-9]+)</code>`)
	reGroupedCall = regexp.MustCompile(`^sdk\.(apis|funcs)\(\)\.([a-z]+)\(\)\.([A-Za-z0-9]+)$`)
	reJsClass     = regexp.MustCompile(`(?m)^class ([A-Za-z0-9_]+) \{$`)
)

// jsClassBodies are the bodies of the top-level classes of a JS file, by
// class name: from "class X {" to the next top-level class.
func jsClassBodies(src string) map[string]string {
	bodies := map[string]string{}
	locs := reJsClass.FindAllStringSubmatchIndex(src, -1)
	for i, loc := range locs {
		end := len(src)
		if i+1 < len(locs) {
			end = locs[i+1][0]
		}
		bodies[src[loc[2]:loc[3]]] = src[loc[1]:end]
	}
	return bodies
}

func TestUnitDocsCheck(t *testing.T) {
	type testScenario struct {
		name        string
		api         *apispecz.Api
		sdkFunc     *moldsdkfunc.SdkFunc
		sdk         sdkwebdts.Sdk
		errContains string
		missing     []string // every missing doc, in order
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		var apis []*apispecz.Api
		if s.api != nil {
			apis = append(apis, s.api)
		}
		var funcs []*moldsdkfunc.SdkFunc
		if s.sdkFunc != nil {
			funcs = append(funcs, s.sdkFunc)
		}
		missingDocs := sdkwebdocs.MissingDocs(apis, funcs, s.sdk)

		if s.missing != nil {
			require.Equal(t, s.missing, missingDocs)
			return
		}
		require.NotEmpty(t, missingDocs)
		require.Contains(t, missingDocs[0], s.errContains)
	}

	t.Run("Rule 1: Missing API summary is reported", func(t *testing.T) {
		check(t, testScenario{
			name: "missing api summary",
			api: &apispecz.Api{
				Spec: apispecz.ApiSpec{
					Id:   "test-api",
					Desc: &schemaz.Desc{Summary: ""},
				},
			},
			errContains: "test-api: missing doc",
		})
	})

	t.Run("Rule 2: Missing SdkFunc summary is reported", func(t *testing.T) {
		check(t, testScenario{
			name: "missing func summary",
			sdkFunc: &moldsdkfunc.SdkFunc{
				Spec: moldsdkfunc.SdkFuncSpec{
					Id:   "test-func",
					Desc: &schemaz.Desc{Summary: ""},
				},
			},
			errContains: "test-func: missing doc",
		})
	})

	t.Run("Rule 3: Missing leaf field summary is reported", func(t *testing.T) {
		paramsTdf := &typeastz.Typedef{
			Head: &typeastz.Tuple{Typ: "object", Name: "apiTestParams"},
			Properties: typeastz.NewTuples([]typeastz.Tuple{
				{Name: "missing_field", Typ: "string", Summary: ""},
			}),
		}
		tdfs := typeastz.NewTypedefs([]*typeastz.Typedef{paramsTdf})

		check(t, testScenario{
			name: "missing leaf field summary",
			api: &apispecz.Api{
				Spec: apispecz.ApiSpec{
					Id:   "test-api-field",
					Desc: &schemaz.Desc{Summary: "Valid API summary"},
				},
				Typedefs: tdfs,
				Req: apispecz.Req{
					Params: typeastz.Typedef{
						Head: &typeastz.Tuple{Typ: "apiTestParams"},
					},
				},
			},
			errContains: "test-api-field: params.missing_field: missing doc",
		})
	})

	t.Run("Rule 4: Missing handwritten method, param and property docs are reported", func(t *testing.T) {
		check(t, testScenario{
			name: "missing handwritten docs",
			sdk: sdkwebdts.Sdk{
				Modules: []sdkwebdts.Module{{
					Id:      "infer",
					Methods: []sdkwebdts.Method{{CallPath: "sdk.infer().run", Params: []sdkwebdts.Field{{Name: "opts"}}}},
				}},
				Typedefs: map[string]sdkwebdts.Typedef{
					"RunOptions": {Name: "RunOptions", Properties: []sdkwebdts.Field{{Name: "modelName"}}},
				},
			},
			missing: []string{
				"RunOptions.modelName: missing doc",
				"sdk.infer().run param opts: missing doc",
				"sdk.infer().run: missing doc",
			},
		})
	})

}
