package cmdlist

import (
	"context"
	"fmt"
	"sort"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// ModelInfo describes a registered ML recommendation model.
type ModelInfo struct {
	ModelId     string `json:"model_id"`
	Group       string `json:"group"`
	Version     string `json:"version"`
	EventApi    string `json:"event_api"`
	Description string `json:"description"`
}

// Models returns all registered ML recommendation models across all groups.
func Models() []ModelInfo {
	var catalog []ModelInfo
	for _, fn := range sdkspecz.AllInferFuncs() {
		spec := fn.InferSpec()
		grp := sdkspecz.InferFuncGroup(spec.ModelId)
		if grp == "" {
			panic(fmt.Sprintf("cmdinfer: infer func %s has no group", spec.ModelId))
		}
		table := spec.EventTable.String()
		eventApi := ""
		if table != "" {
			eventApi = "ingest-stream-" + table
		}
		summary := ""
		if refs := fn.InferDataRefs(); refs != nil && refs.PostSelect != nil && refs.PostSelect.Desc != nil {
			summary = refs.PostSelect.Desc.Summary
		}
		catalog = append(catalog, ModelInfo{
			ModelId:     spec.ModelId,
			Group:       grp,
			Version:     spec.Version,
			EventApi:    eventApi,
			Description: summary,
		})
	}

	sort.Slice(catalog, func(i, j int) bool {
		return catalog[i].ModelId < catalog[j].ModelId
	})

	return catalog
}

// New constructs the 'list' command under 'i6 infer'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:           "list",
		Short:         "List supported ML models across groups",
		Long:          `Lists all machine learning recommendation models across product groups.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			catalog := Models()

			headers := []string{"Model ID", "Group", "Version", "Event API", "Description"}
			var rows [][]string
			var quietIds []string

			for _, m := range catalog {
				rows = append(rows, []string{m.ModelId, m.Group, m.Version, m.EventApi, m.Description})
				quietIds = append(quietIds, m.ModelId)
			}

			data := outfmt.Data{
				Headers: headers,
				Rows:    rows,
				QuietId: quietIds,
				JSON:    catalog,
			}

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	return cmd
}
