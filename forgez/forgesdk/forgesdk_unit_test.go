package forgesdk_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgesdk"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkModelParser(t *testing.T) {
	ctx := t.Context()
	parser := forgesdk.New()

	model, err := parser.Parse(ctx)
	require.NoError(t, err)
	require.NotNil(t, model)

	t.Run("Config and presets are extracted from Go source AST", func(t *testing.T) {
		cfg := model.Config
		require.Len(t, cfg.Fields, 5)
		require.Len(t, cfg.UrlFields, 3)

		// Verify fields extracted from SdkConfig in sdkspecz/sdkspecz/config.go
		fieldMap := make(map[string]forgesdk.FieldModel)
		for _, f := range cfg.Fields {
			fieldMap[f.Name] = f
		}
		require.Contains(t, fieldMap, "Token")
		require.Contains(t, fieldMap, "App")
		require.Contains(t, fieldMap, "Urls")
		require.Contains(t, fieldMap, "CacheUrl")
		require.Contains(t, fieldMap, "MemoryCache")
		require.NotEmpty(t, fieldMap["Token"].Doc)
		require.NotEmpty(t, fieldMap["App"].Doc)

		// Verify presets
		require.Contains(t, cfg.Presets, "default")
		require.Contains(t, cfg.Presets, "sandbox")
		require.Contains(t, cfg.Presets, "staging")

		require.Equal(t, sdkspecz.DefaultUrls.Decsuite, cfg.Presets["default"]["decsuite"])
		require.Equal(t, sdkspecz.DefaultUrls.Tfinfer, cfg.Presets["default"]["tfinfer"])
		require.Equal(t, sdkspecz.DefaultUrls.Userz, cfg.Presets["default"]["userz"])

		require.Equal(t, sdkspecz.SandboxUrls.Decsuite, cfg.Presets["sandbox"]["decsuite"])
		require.Equal(t, sdkspecz.StagingUrls.Tfinfer, cfg.Presets["staging"]["tfinfer"])
	})

	t.Run("Core runtime engines are extracted from sdkgo Go source AST", func(t *testing.T) {
		engines := make(map[string]forgesdk.EngineGroupModel)
		for _, e := range model.Engines {
			engines[e.Name] = e
		}

		// 1. Dash
		dashEngine, hasDash := engines["dash"]
		require.True(t, hasDash)
		require.True(t, dashEngine.Private, "dash engine must be private")
		require.True(t, dashEngine.Lowlevel, "dash engine must be lowlevel")
		var queryMethod *forgesdk.EngineMethodModel
		for i := range dashEngine.Methods {
			if dashEngine.Methods[i].Name == "Query" {
				queryMethod = &dashEngine.Methods[i]
				break
			}
		}
		require.NotNil(t, queryMethod)
		require.Contains(t, queryMethod.Doc, "Query executes a named SQLite analytical query")
		require.NotNil(t, queryMethod.Options)
		require.Equal(t, "DashQueryOptions", queryMethod.Options.Name)
		dashFieldNames := make(map[string]bool)
		for _, f := range queryMethod.Options.Fields {
			dashFieldNames[f.Name] = true
			require.NotEmpty(t, f.Doc, "field %s should have doc", f.Name)
		}
		require.True(t, dashFieldNames["Dataset"])
		require.True(t, dashFieldNames["Table"])
		require.True(t, dashFieldNames["DashName"])

		// 2. Infer
		inferEngine, hasInfer := engines["infer"]
		require.True(t, hasInfer)
		require.True(t, inferEngine.Private, "infer engine must be private")
		require.True(t, inferEngine.Lowlevel, "infer engine must be lowlevel")
		var runMethod *forgesdk.EngineMethodModel
		for i := range inferEngine.Methods {
			if inferEngine.Methods[i].Name == "Run" {
				runMethod = &inferEngine.Methods[i]
				break
			}
		}
		require.NotNil(t, runMethod)
		require.Contains(t, runMethod.Doc, "Run executes the 3-step inference pipeline")
		require.NotNil(t, runMethod.Options)
		require.Equal(t, "InferRunOptions", runMethod.Options.Name)
		inferFieldNames := make(map[string]bool)
		for _, f := range runMethod.Options.Fields {
			inferFieldNames[f.Name] = true
			require.NotEmpty(t, f.Doc, "field %s should have doc", f.Name)
		}
		require.True(t, inferFieldNames["Dataset"])
		require.True(t, inferFieldNames["ModelName"])
		require.True(t, inferFieldNames["EventTable"])

		// 3. Ingest
		ingestEngine, hasIngest := engines["ingest"]
		require.True(t, hasIngest)
		require.False(t, ingestEngine.Private, "ingest service must be public")
		require.False(t, ingestEngine.Lowlevel, "ingest service must not be lowlevel")
		ingestMethodNames := make(map[string]bool)
		for _, m := range ingestEngine.Methods {
			ingestMethodNames[m.Name] = true
		}
		require.True(t, ingestMethodNames["Upload"])
		require.True(t, ingestMethodNames["GetUrl"])

		// 4. Tokens
		tokensEngine, hasTokens := engines["tokens"]
		require.True(t, hasTokens)
		require.False(t, tokensEngine.Private, "tokens service must be public")
		require.False(t, tokensEngine.Lowlevel, "tokens service must not be lowlevel")
		tokensMethodNames := make(map[string]bool)
		for _, m := range tokensEngine.Methods {
			tokensMethodNames[m.Name] = true
		}
		require.True(t, tokensMethodNames["GetValidAccessToken"])
		require.True(t, tokensMethodNames["GetValidDatasetAccessToken"])
		require.True(t, tokensMethodNames["ImportToken"])

		// Auth
		authEngine, hasAuth := engines["auth"]
		require.True(t, hasAuth)
		require.False(t, authEngine.Private, "auth service must be public")
		require.False(t, authEngine.Lowlevel, "auth service must not be lowlevel")
		authMethodNames := make(map[string]bool)
		for _, m := range authEngine.Methods {
			authMethodNames[m.Name] = true
		}
		require.True(t, authMethodNames["SignIn"])
		require.True(t, authMethodNames["SignOut"])

		// 5. Downloader
		dlEngine, hasDl := engines["downloader"]
		require.True(t, hasDl)
		require.True(t, dlEngine.Lowlevel, "downloader must be lowlevel")

		// 6. Cache
		cacheEngine, hasCache := engines["cache"]
		require.True(t, hasCache)
		require.True(t, cacheEngine.Lowlevel, "cache must be lowlevel")
	})

	t.Run("Product workflow groups are extracted", func(t *testing.T) {
		require.NotEmpty(t, model.Workflows)

		var foundRelevance bool
		for _, wf := range model.Workflows {
			if wf.Name == "relevance" {
				foundRelevance = true
				require.NotEmpty(t, wf.Funcs)
				require.NotEmpty(t, wf.Doc)

				// Verify presence of core relevance funcs like fashion-fbt
				var foundFashionFbt bool
				for _, fn := range wf.Funcs {
					if fn.Spec.Id == "relevance-fashion-fbt" {
						foundFashionFbt = true
						require.Equal(t, "v1", fn.Spec.Version)
					}
				}
				require.True(t, foundFashionFbt)
			}
		}
		require.True(t, foundRelevance)
	})

	t.Run("Raw API groups are extracted", func(t *testing.T) {
		require.NotEmpty(t, model.Apis)

		apiGroups := make(map[string]bool)
		for _, ag := range model.Apis {
			apiGroups[ag.Name] = true
			require.NotEmpty(t, ag.Methods)
		}

		require.True(t, apiGroups["user"])
		require.True(t, apiGroups["dataset"])
		require.True(t, apiGroups["ingest"])
		require.True(t, apiGroups["pipe"])
		require.True(t, apiGroups["relevance"])
		require.True(t, apiGroups["tf"])
	})

	t.Run("DashFuncs and InferFuncs are populated in model", func(t *testing.T) {
		require.NotEmpty(t, model.DashFuncs)
		require.NotEmpty(t, model.InferFuncs)

		var foundFunnel bool
		for _, fn := range model.DashFuncs {
			if fn.Spec.Id == "relevance-fashion-dash-funnel" {
				foundFunnel = true
				require.Equal(t, "v1", fn.Spec.Version)
			}
		}
		require.True(t, foundFunnel)

		var foundFbt bool
		for _, fn := range model.InferFuncs {
			if fn.Spec.Id == "relevance-fashion-fbt" {
				foundFbt = true
				require.Equal(t, "v1", fn.Spec.Version)
			}
		}
		require.True(t, foundFbt)
	})
}
