package clicallback_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/clicallback"
	"github.com/stretchr/testify/require"
)

func TestUnitRun(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()

	// Create a dummy script that reads $1 and writes uppercase results to $2
	scriptPath := filepath.Join(tmpDir, "filter.sh")
	scriptContent := `#!/bin/sh
INPUT="$1"
OUTPUT="$2"
echo '{"selected_sku_ids": ["sku-filter-1"]}' > "$OUTPUT"
`
	require.NoError(t, os.WriteFile(scriptPath, []byte(scriptContent), 0o755))

	inputData := map[string]any{
		"pre_select": map[string]any{
			"results": []any{"sku-1", "sku-2"},
		},
	}

	var outputTarget map[string]any
	err := clicallback.Run(ctx, []string{"/bin/sh", scriptPath}, inputData, &outputTarget)
	require.NoError(t, err)
	require.Equal(t, []any{"sku-filter-1"}, outputTarget["selected_sku_ids"])
}

func TestUnitMakeInferCallback(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()

	scriptPath := filepath.Join(tmpDir, "callback.sh")
	scriptContent := `#!/bin/sh
INPUT="$1"
OUTPUT="$2"
echo '{"selected_sku_ids": ["sku-cb-100"]}' > "$OUTPUT"
`
	require.NoError(t, os.WriteFile(scriptPath, []byte(scriptContent), 0o755))

	var completedPayload map[string]any
	cb := clicallback.MakeInferCallback([]string{"/bin/sh", scriptPath}, func(post map[string]any) {
		completedPayload = post
	})

	var postSelect any = make(map[string]any)
	err := cb(ctx, map[string]any{"user_id": "u1"}, map[string]any{"rec_id": "r1"}, &postSelect)
	require.NoError(t, err)

	postMap, ok := postSelect.(map[string]any)
	require.True(t, ok)
	require.Equal(t, []any{"sku-cb-100"}, postMap["selected_sku_ids"])
	require.Equal(t, []any{"sku-cb-100"}, completedPayload["selected_sku_ids"])
}
