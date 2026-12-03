package cmdmetadata

import (
	"context"
	"fmt"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelmetadata"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'metadata' command under 'i6 infer'.
func New(ctx context.Context) *cobra.Command {
	var versionFlag string

	cmd := &cobra.Command{
		Use:   "metadata <model-name>",
		Short: "Fetch input and output tensor metadata for a model",
		Long:  `Retrieves tensor names, indices, data types, and dimensional shapes for a model version.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			modelName := args[0]
			version := versionFlag
			if version == "" {
				version = "v1"
			}

			profile, _ := cmd.Flags().GetString("profile")
			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			api := &tfzapimodelmetadata.Api{
				Req: &tfzapimodelmetadata.Req{
					Params: &tfzapimodelmetadata.ReqParams{
						ModelName: modelName,
						Version:   version,
					},
				},
			}

			code, err := cli.Apis().Tf().ModelMetadata(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("failed to get model metadata for %s/%s: %w", modelName, version, err))
			}

			if api.Resp == nil || api.Resp.Payload == nil {
				return exitcode.Wrap(exitcode.NotFound, fmt.Errorf("no metadata found for model %s/%s", modelName, version))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			headers := []string{"Direction", "Index", "Name", "Data Type", "Shape"}
			var rows [][]string

			for _, in := range api.Resp.Payload.Inputs {
				shapeStr := fmt.Sprintf("%v", in.Shape)
				rows = append(rows, []string{"INPUT", fmt.Sprintf("%d", in.Index), in.Name, in.DType, shapeStr})
			}
			for _, out := range api.Resp.Payload.Outputs {
				shapeStr := fmt.Sprintf("%v", out.Shape)
				rows = append(rows, []string{"OUTPUT", fmt.Sprintf("%d", out.Index), out.Name, out.DType, shapeStr})
			}

			data := outfmt.Data{
				Headers: headers,
				Rows:    rows,
				JSON: map[string]any{
					"model_name": modelName,
					"version":    version,
					"inputs":     api.Resp.Payload.Inputs,
					"outputs":    api.Resp.Payload.Outputs,
				},
			}

			logger.Debug(c, "infer-metadata-complete", map[string]any{
				"model_name": modelName,
				"version":    version,
				"inputs":     len(api.Resp.Payload.Inputs),
				"outputs":    len(api.Resp.Payload.Outputs),
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&versionFlag, "version", "v1", "Model version (default: v1)")

	return cmd
}
