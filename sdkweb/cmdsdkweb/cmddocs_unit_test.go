package cmdsdkweb_test

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkweb/cmdsdkweb"
	"github.com/stretchr/testify/require"
)

func TestUnitDocsPages(t *testing.T) {
	type testScenario struct {
		generated string
		contains  []string
	}

	ctx := context.Background()
	outDir := t.TempDir()

	err := cmdsdkweb.RunDocs(ctx, cmdsdkweb.DocsOptions{
		SdkJsonPath:  filepath.Join("..", "target", "sdk.json"),
		OutDir:       outDir,
		BaseUrl:      "https://cdn.infinity6.ai/docs",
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
	}

	t.Run("API method page has title, fields and example", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dsz-create-customer-portal.html"),
			contains: []string{
				"<title>Create Customer Portal (sdk.apis().dszCreateCustomerPortal) — i6 SDK</title>",
				`id="field-params-dataset"`,
				`id="field-payload-locale"`,
				`id="field-payload-return_url"`,
				`id="resp-payload-url"`,
				`data-default-code="const result = await sdk.apis().dszCreateCustomerPortal({`,
				`<span>See the requests</span>`,
			},
		})
	})

	t.Run("Handwritten method page has title, fields and example", func(t *testing.T) {
		check(t, testScenario{
			generated: "infer-run.html",
			contains: []string{
				"<title>run (sdk.infer().run) — i6 SDK</title>",
				`id="field-opts-modelName"`,
				`id="field-opts-partitions"`,
				`data-default-code="const result = await sdk.infer().run({`,
			},
		})
	})

	t.Run("API method page example is the SDK sample, with array items filled", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dsz-signed-url.html"),
			contains: []string{
				"    paths: [\n      {\n        method: &#34;&#34;,\n        path: &#34;&#34;,\n      },\n    ],",
			},
		})
	})

	t.Run("ingest.upload page shows its example without Try it", func(t *testing.T) {
		b, err := os.ReadFile(filepath.Join(outDir, "ingest-upload.html"))
		require.NoError(t, err)
		require.Contains(t, string(b), "<title>upload (sdk.ingest().upload) — i6 SDK</title>")
		require.Contains(t, string(b), "<h2>Example</h2>")
		require.Contains(t, string(b), "<pre><code>const result = await sdk.ingest().upload({")
		require.NotContains(t, string(b), "Try It")
		require.NotContains(t, string(b), "tryit.js")
	})

	t.Run("Method page links SDK types to the types page in a new tab", func(t *testing.T) {
		check(t, testScenario{
			generated: "sdk-config.html",
			contains: []string{
				`<a class="type-link" href="types.html#type-I6SdkConfig" target="_blank" rel="noopener">I6SdkConfig</a>`,
			},
		})
	})

	t.Run("API method page links SDK types with its relative path", func(t *testing.T) {
		check(t, testScenario{
			generated: filepath.Join("apis", "dsz-list-datasets.html"),
			contains: []string{
				`<a class="type-link" href="../types.html#type-Grant" target="_blank" rel="noopener">Grant</a>`,
			},
		})
	})

	t.Run("Types page links SDK types to its own anchors", func(t *testing.T) {
		check(t, testScenario{
			generated: "types.html",
			contains: []string{
				`id="type-I6SdkConfig"`,
				`<code>Array&lt;<a class="type-link" href="#type-WarmupModelOptions">WarmupModelOptions</a>&gt;</code>`,
			},
		})
	})

}

func TestUnitDocsCheck(t *testing.T) {
	type testScenario struct {
		name        string
		api         *apispecz.Api
		sdkFunc     *moldsdkfunc.SdkFunc
		errContains string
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
		missingDocs := cmdsdkweb.MissingDocs(apis, funcs, cmdsdkweb.SdkJson{})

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
		sdk := cmdsdkweb.SdkJson{
			Modules: []cmdsdkweb.SdkModule{{
				Id:      "infer",
				Methods: []cmdsdkweb.SdkMethod{{CallPath: "sdk.infer().run", Params: []cmdsdkweb.SdkField{{Name: "opts"}}}},
			}},
			Typedefs: map[string]cmdsdkweb.SdkTypedef{
				"RunOptions": {Name: "RunOptions", Properties: []cmdsdkweb.SdkField{{Name: "modelName"}}},
			},
		}
		require.Equal(t, []string{
			"RunOptions.modelName: missing doc",
			"sdk.infer().run param opts: missing doc",
			"sdk.infer().run: missing doc",
		}, cmdsdkweb.MissingDocs(nil, nil, sdk))
	})

}
