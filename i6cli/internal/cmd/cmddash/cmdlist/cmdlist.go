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

// QueryInfo describes a supported analytical query.
type QueryInfo struct {
	Id          string `json:"id"`
	Group       string `json:"group"`
	Version     string `json:"version"`
	Table       string `json:"table"`
	Description string `json:"description"`
}

// Queries returns all registered analytical queries across all groups.
func Queries() []QueryInfo {
	var catalog []QueryInfo
	for _, fn := range sdkspecz.AllDashFuncs() {
		spec := fn.DashSpec()
		grp := sdkspecz.DashFuncGroup(spec.Id)
		if grp == "" {
			panic(fmt.Sprintf("cmddash: dash func %s has no group", spec.Id))
		}
		summary := ""
		if refs := fn.DashDataRefs(); refs != nil && refs.Output != nil && refs.Output.Desc != nil {
			summary = refs.Output.Desc.Summary
		}
		catalog = append(catalog, QueryInfo{
			Id:          spec.Id,
			Group:       grp,
			Version:     spec.Version,
			Table:       spec.Table,
			Description: summary,
		})
	}

	sort.Slice(catalog, func(i, j int) bool {
		return catalog[i].Id < catalog[j].Id
	})

	return catalog
}

// New constructs the 'list' command under 'i6 dash'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:           "list",
		Short:         "List supported analytical named queries across groups",
		Long:          `Lists all analytical dashboard queries across product groups supported by SQLite bundles.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			catalog := Queries()

			headers := []string{"ID", "Group", "Version", "Table", "Description"}
			var rows [][]string
			var quietIds []string

			for _, q := range catalog {
				rows = append(rows, []string{q.Id, q.Group, q.Version, q.Table, q.Description})
				quietIds = append(quietIds, q.Id)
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
