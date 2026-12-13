package cmdget

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apipipez/pipezget"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'get' command under 'i6 pipe'.
func New(ctx context.Context) *cobra.Command {
	var datasetFlag string

	cmd := &cobra.Command{
		Use:           "get <pipeline-id>",
		Short:         "Get details, execution timings, and states of a pipeline",
		Long:          `Retrieves detailed state history and parameters for a specific pipeline execution.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			pipeId := args[0]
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

			cli, err := cliconfig.NewLegacyClient(profile, c)
			if err != nil {
				return err
			}

			api := &pipezget.Api{
				Req: &pipezget.Req{
					Params: &pipezget.ReqParams{
						Dataset: ds,
						Id:      pipeId,
					},
				},
			}

			code, err := cli.Apis().Pipe().Get(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to get pipeline %q: %w", pipeId, err))
			}

			if api.Resp == nil || api.Resp.Payload == nil || api.Resp.Payload.Pipeline == nil {
				return exitcode.Wrap(exitcode.NotFound, fmt.Errorf("pipeline %q not found", pipeId))
			}

			p := api.Resp.Payload.Pipeline

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			currentStatus := "unknown"
			if len(p.States) > 0 && p.States[len(p.States)-1] != nil {
				currentStatus = p.States[len(p.States)-1].Status
			}

			summaryRows := [][]string{
				{"Pipeline ID", p.Id},
				{"Name", p.Name},
				{"Dataset", p.Dataset},
				{"Solution Domain", p.SolutionDomain.String()},
				{"Concurrent ID", p.ConcurrentId},
				{"Current Status", currentStatus},
				{"Total States", fmt.Sprintf("%d", len(p.States))},
			}

			for i, st := range p.States {
				if st != nil {
					summaryRows = append(summaryRows, []string{
						fmt.Sprintf("State #%d", i+1),
						fmt.Sprintf("%s (%s)", st.Status, st.CreatedAt),
					})
				}
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows:    summaryRows,
				QuietId: []string{p.Id},
				Raw:     p.Id,
				JSON:    p,
			}

			logger.Debug(c, "pipe-get-complete", map[string]any{
				"dataset":     targetDataset,
				"pipeline_id": pipeId,
				"status":      currentStatus,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")

	return cmd
}
