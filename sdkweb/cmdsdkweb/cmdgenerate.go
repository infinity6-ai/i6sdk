package cmdsdkweb

import (
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsbundle"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func prepareGenerateCmd() *cobra.Command {
	var out string
	cmd := &cobra.Command{
		Use:   "generate",
		Short: "generate the JS client of every API into the web SDK",
		Args:  cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			ctx := cmd.Context()
			out := errorz.Check2(cmd.Flags().GetString("out"))

			outDir := filepath.Dir(out)
			if err := forgejsbundle.Generate(ctx, outDir); err != nil {
				return err
			}
			logger.Info(ctx, "sdkapis granular package generated", map[string]any{"outDir": outDir})
			return nil
		},
	}
	cmd.Flags().StringVar(&out, "out", "src/main/sdkapis/sdkapis.js", "output path for generated sdkapis.js")
	return cmd
}
