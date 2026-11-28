package cmdlist

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apipipez/pipezlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'list' command under 'i6 pipe'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag   string
		solDomainFlag string
		statusFlag    string
		nameFlag      string
		limitFlag     int
		cursorFlag    string
	)

	cmd := &cobra.Command{
		Use:   "list [<dataset>]",
		Short: "List pipeline executions for a dataset",
		Long:  `Lists pipeline runs, their current state, and execution history.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.MaximumNArgs(1),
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

			targetDataset := datasetFlag
			if len(args) > 0 && args[0] != "" {
				targetDataset = args[0]
			}
			targetDataset, err = cliconfig.ResolveDataset(targetDataset, cfg, c)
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

			sd := solutiondomain.MustParseString("relevance_fashion")
			if solDomainFlag != "" {
				sd, err = solutiondomain.ParseString(solDomainFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid solution domain %q: %w", solDomainFlag, err))
				}
			}

			req := &pipezlist.Req{
				Params: &pipezlist.ReqParams{
					Dataset: ds,
				},
				Query: &pipezlist.ReqQuery{
					SolutionDomain: sd,
					Status:         statusFlag,
					Name:           nameFlag,
					Limit:          limitFlag,
					Cursor:         cursorFlag,
				},
			}

			api := &pipezlist.Api{
				Req: req,
			}

			code, err := cli.Apis().PipezList(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to list pipelines: %w", err))
			}

			var pipelines []*pipez.Pipeline
			var nextCursor string
			if api.Resp != nil && api.Resp.Payload != nil {
				pipelines = api.Resp.Payload.Pipelines
				nextCursor = api.Resp.Payload.Cursor
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			headers := []string{"Pipeline ID", "Name", "Status", "Concurrent ID", "Updated At"}
			var rows [][]string
			var quietIds []string

			for _, p := range pipelines {
				if p == nil {
					continue
				}
				quietIds = append(quietIds, p.Id)
				latestStatus := "unknown"
				latestTime := "-"
				if len(p.States) > 0 {
					lastState := p.States[len(p.States)-1]
					if lastState != nil {
						latestStatus = lastState.Status
						latestTime = lastState.CreatedAt
					}
				}
				rows = append(rows, []string{
					p.Id,
					p.Name,
					latestStatus,
					p.ConcurrentId,
					latestTime,
				})
			}

			data := outfmt.Data{
				Headers: headers,
				Rows:    rows,
				QuietId: quietIds,
				JSON: map[string]any{
					"dataset":   targetDataset,
					"pipelines": pipelines,
					"cursor":    nextCursor,
				},
			}

			logger.Debug(c, "pipe-list-complete", map[string]any{
				"dataset": targetDataset,
				"count":   len(pipelines),
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or I6_CLI_DATASET)")
	cmd.Flags().StringVar(&solDomainFlag, "solution-domain", "relevance_fashion", "Solution domain filter (default: relevance_fashion)")
	cmd.Flags().StringVar(&statusFlag, "status", "", "Filter by pipeline status")
	cmd.Flags().StringVar(&nameFlag, "name", "", "Filter by pipeline name")
	cmd.Flags().IntVar(&limitFlag, "limit", 50, "Maximum number of results")
	cmd.Flags().StringVar(&cursorFlag, "cursor", "", "Pagination cursor")

	return cmd
}
