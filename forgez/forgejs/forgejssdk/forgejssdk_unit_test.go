package forgejssdk_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdk"
	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
	"github.com/stretchr/testify/require"
)

func TestUnitWriteConfig(t *testing.T) {
	dashOpts := &moldsdk.OptionsModel{
		Name:   "DashQueryOptions",
		Fields: []moldsdk.FieldModel{{JsonName: "dataset", Type: "string", Required: true}},
	}
	inferOpts := &moldsdk.OptionsModel{
		Name:   "InferRunOptions",
		Fields: []moldsdk.FieldModel{{JsonName: "limit", Type: "int"}},
	}
	model := &moldsdk.SdkModel{
		Engines: []moldsdk.EngineGroupModel{
			{Name: "Dash", Methods: []moldsdk.EngineMethodModel{
				{Name: "Query", Options: dashOpts},
				{Name: "Update", Options: dashOpts},
				{Name: "Close"},
			}},
			{Name: "Infer", Methods: []moldsdk.EngineMethodModel{
				{Name: "Run", Options: inferOpts},
			}},
		},
	}

	t.Run("an options type shared by two methods is written once", func(t *testing.T) {
		got := forgejssdk.WriteConfig(model)
		require.Equal(t, 1, strings.Count(got, "@typedef {Object} DashQueryOptions"))
		require.Contains(t, got, " * @property {string} dataset\n")
	})

	t.Run("every options type is written", func(t *testing.T) {
		got := forgejssdk.WriteConfig(model)
		require.Equal(t, 1, strings.Count(got, "@typedef {Object} InferRunOptions"))
		require.Contains(t, got, " * @property {number} [limit]\n")
	})
}
