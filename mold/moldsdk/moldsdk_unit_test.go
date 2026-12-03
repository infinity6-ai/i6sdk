package moldsdk_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkModelParser(t *testing.T) {
	ctx := t.Context()
	parser := moldsdk.New()

	model, err := parser.Parse(ctx)
	require.NoError(t, err)
	require.NotNil(t, model)

	t.Run("Config and presets are extracted", func(t *testing.T) {
		cfg := model.Config
		require.Len(t, cfg.Fields, 4)
		require.Len(t, cfg.UrlFields, 3)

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

	t.Run("Core runtime engines are extracted", func(t *testing.T) {
		require.Len(t, model.Engines, 4)

		engineNames := make(map[string]bool)
		for _, e := range model.Engines {
			engineNames[e.Name] = true
			require.NotEmpty(t, e.Doc)
			require.NotEmpty(t, e.Methods)
		}

		require.True(t, engineNames["infer"])
		require.True(t, engineNames["dash"])
		require.True(t, engineNames["ingest"])
		require.True(t, engineNames["tokens"])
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
					if fn.Spec.Id == "product-relevance-fashion-fbt" {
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
		require.True(t, apiGroups["tf"])
	})
}
