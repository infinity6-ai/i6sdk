package cmdlist

import (
	"context"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func resolveGroup(id, path string) string {
	if strings.HasPrefix(id, "user-") || strings.HasPrefix(path, "/api/userz/") {
		return "user"
	}
	if strings.HasPrefix(id, "ingestz-") || strings.HasPrefix(path, "/api/ingest/") {
		return "ingest"
	}
	if strings.HasPrefix(id, "pipez-") || strings.HasPrefix(path, "/api/pipe/") {
		return "pipe"
	}
	if strings.HasPrefix(id, "tfz-") || strings.HasPrefix(path, "/api/model/") {
		return "tf"
	}
	return "dataset"
}

func resolveService(path string) string {
	if strings.HasPrefix(path, "/api/userz/") {
		return "userz"
	}
	if strings.HasPrefix(path, "/api/model/") {
		return "tfinfer"
	}
	return "decsuite"
}

func resolveTokenType(labels map[string]string) string {
	if labels == nil {
		return "none"
	}
	if tt, ok := labels[speclabeltokentype.Key]; ok && tt != "" {
		return tt
	}
	return "none"
}

// New constructs the 'list' command under 'i6 apis'.
func New(ctx context.Context) *cobra.Command {
	var (
		groupFlag   string
		serviceFlag string
		methodFlag  string
	)

	cmd := &cobra.Command{
		Use:   "list",
		Short: "List all registered platform RPC endpoints",
		Long:  `Lists all 40+ HTTP endpoints registered in the SDK catalog across user, dataset, ingest, pipe, and tf groups.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			apis := apicollectionz.Apis()
			headers := []string{"Group", "API ID", "Method", "Path", "Service", "Auth"}
			var rows [][]string
			var quietIds []string
			var jsonList []map[string]any

			for _, a := range apis {
				spec := a.ApiSpec()
				group := resolveGroup(spec.Id, spec.Path)
				service := resolveService(spec.Path)
				tokenType := "none"
				summary := ""

				if spec.Desc != nil {
					if d := spec.Desc(); d != nil {
						tokenType = resolveTokenType(d.Labels)
						summary = d.Summary
					}
				}

				if groupFlag != "" && !strings.EqualFold(group, groupFlag) {
					continue
				}
				if serviceFlag != "" && !strings.EqualFold(service, serviceFlag) {
					continue
				}
				if methodFlag != "" && !strings.EqualFold(spec.Method, methodFlag) {
					continue
				}

				rows = append(rows, []string{
					group,
					spec.Id,
					spec.Method,
					spec.Path,
					service,
					tokenType,
				})
				quietIds = append(quietIds, spec.Id)
				jsonList = append(jsonList, map[string]any{
					"group":      group,
					"id":         spec.Id,
					"method":     spec.Method,
					"path":       spec.Path,
					"service":    service,
					"token_type": tokenType,
					"summary":    summary,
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

	cmd.Flags().StringVar(&groupFlag, "group", "", "Filter by API group (user|dataset|ingest|pipe|tf)")
	cmd.Flags().StringVar(&serviceFlag, "service", "", "Filter by backend service (userz|decsuite|tfinfer)")
	cmd.Flags().StringVar(&methodFlag, "method", "", "Filter by HTTP method (GET|POST|PUT|DELETE)")

	return cmd
}
