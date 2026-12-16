package cmdlist

import (
	"context"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clifuncs"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'list' command under 'i6 funcs'.
func New(ctx context.Context) *cobra.Command {
	var (
		typeFilter  string
		groupFilter string
	)

	cmd := &cobra.Command{
		Use:           "list",
		Short:         "List all registered universal SDK functions",
		Long:          `Lists all registered analytical query (client_query) and ML inference (client_infer) functions.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			funcs := clifuncs.All()
			headers := []string{"Group", "Function ID", "Type", "Version", "Description"}
			var rows [][]string
			var quietIds []string
			var jsonList []map[string]any

			for _, fn := range funcs {
				if fn == nil {
					continue
				}
				group := fn.Group
				if group == "" {
					group = "unknown"
				}

				if groupFilter != "" && !strings.EqualFold(group, groupFilter) {
					continue
				}
				if typeFilter != "" && !strings.EqualFold(fn.Type, typeFilter) {
					continue
				}

				rows = append(rows, []string{
					group,
					fn.Id,
					fn.Type,
					fn.Version,
					fn.Summary,
				})
				quietIds = append(quietIds, fn.Id)
				jsonList = append(jsonList, map[string]any{
					"group":       group,
					"id":          fn.Id,
					"type":        fn.Type,
					"version":     fn.Version,
					"event_table": fn.EventTable,
					"description": fn.Summary,
				})
			}

			sort.Slice(rows, func(i, j int) bool {
				return rows[i][1] < rows[j][1]
			})

			data := outfmt.Data{
				Headers: headers,
				Rows:    rows,
				QuietId: quietIds,
				JSON:    jsonList,
			}

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&groupFilter, "group", "", "Filter by product group (relevance)")
	cmd.Flags().StringVar(&typeFilter, "type", "", "Filter by function type (client_query|client_infer)")

	return cmd
}
