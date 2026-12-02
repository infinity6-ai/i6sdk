package cmdlist

import (
	"context"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func resolveFuncGroup(id string) string {
	clean := strings.TrimPrefix(id, "product-")
	parts := strings.Split(clean, "-")
	if len(parts) > 0 && parts[0] != "" {
		return parts[0]
	}
	return "relevance"
}

// New constructs the 'list' command under 'i6 funcs'.
func New(ctx context.Context) *cobra.Command {
	var (
		typeFilter  string
		groupFilter string
	)

	cmd := &cobra.Command{
		Use:   "list",
		Short: "List all registered universal SDK functions",
		Long:  `Lists all registered analytical query (client_query) and ML inference (client_infer) functions.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			funcs := apicollectionz.Funcs()
			headers := []string{"Group", "Function ID", "Type", "Version", "Description"}
			var rows [][]string
			var quietIds []string
			var jsonList []map[string]any

			for _, fn := range funcs {
				if fn == nil {
					continue
				}
				spec := fn.SdkFuncSpec()
				group := resolveFuncGroup(spec.Id)

				if groupFilter != "" && !strings.EqualFold(group, groupFilter) {
					continue
				}
				if typeFilter != "" && !strings.EqualFold(string(spec.Typ), typeFilter) {
					continue
				}

				summary := ""
				if spec.Desc != nil {
					if desc := spec.Desc(); desc != nil {
						summary = desc.Summary
					}
				}

				rows = append(rows, []string{
					group,
					spec.Id,
					string(spec.Typ),
					spec.Version,
					summary,
				})
				quietIds = append(quietIds, spec.Id)
				jsonList = append(jsonList, map[string]any{
					"group":       group,
					"id":          spec.Id,
					"type":        spec.Typ,
					"version":     spec.Version,
					"event_api":   spec.EventApi,
					"description": summary,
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
