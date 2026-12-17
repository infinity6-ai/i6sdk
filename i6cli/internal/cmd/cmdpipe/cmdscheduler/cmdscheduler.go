package cmdscheduler

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/schedulerlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'scheduler' command under 'i6 pipe'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "scheduler",
		Short: "Manage recurring pipeline schedulers",
		Long:  `Inspect and list automated recurring pipeline schedulers.`,
	}

	cmd.AddCommand(newListCmd(ctx))

	return cmd
}

func newListCmd(ctx context.Context) *cobra.Command {
	var datasetFlag string

	cmd := &cobra.Command{
		Use:           "list",
		Short:         "List pipeline schedulers for a dataset",
		Long:          `Lists all automated recurring pipeline schedulers configured on a dataset.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			targetDataset, err := cliconfig.ResolveDataset(datasetFlag, cfg, c)
			if err != nil {
				return err
			}

			var ds lakedsz.Dataset
			if err := checked.Set(&ds, targetDataset); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid dataset name %q: %w", targetDataset, err))
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			api := &schedulerlist.Api{
				Req: &schedulerlist.Req{
					Params: &schedulerlist.ReqParams{
						Dataset: ds,
					},
				},
			}

			code, err := cli.Apis().Pipe().SchedulerList(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to list schedulers: %w", err))
			}

			var schedulers []schedulerlist.Scheduler
			if api.Resp != nil && api.Resp.Payload != nil {
				schedulers = api.Resp.Payload.Schedulers
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			headers := []string{"Pipeline", "Solution Domain", "Active", "Params"}
			var rows [][]string
			var quietIds []string

			for _, s := range schedulers {
				quietIds = append(quietIds, s.Pipename)

				var paramParts []string
				if len(s.Params) > 0 {
					var keys []string
					for k := range s.Params {
						keys = append(keys, k)
					}
					sort.Strings(keys)
					for _, k := range keys {
						paramParts = append(paramParts, fmt.Sprintf("%s=%s", k, s.Params[k]))
					}
				}
				paramsStr := strings.Join(paramParts, ", ")
				if paramsStr == "" {
					paramsStr = "-"
				}

				rows = append(rows, []string{
					s.Pipename,
					s.SolutionDomain.String(),
					fmt.Sprintf("%t", s.Active),
					paramsStr,
				})
			}

			data := outfmt.Data{
				Headers: headers,
				Rows:    rows,
				QuietId: quietIds,
				JSON: map[string]any{
					"dataset":    targetDataset,
					"schedulers": schedulers,
				},
			}

			logger.Debug(c, "pipe-scheduler-list-complete", map[string]any{
				"dataset": targetDataset,
				"count":   len(schedulers),
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")

	return cmd
}
