package cmdsdkweb

import (
	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdocs"
	"github.com/spf13/cobra"
)

func prepareDocsCmd() *cobra.Command {
	var dts, src, out, baseUrl string
	var allowMissing bool
	cmd := &cobra.Command{
		Use:   "docs",
		Short: "generate static HTML docs site for sdkweb",
		Args:  cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			ctx := cmd.Context()
			dts := errorz.Check2(cmd.Flags().GetString("dts"))
			src := errorz.Check2(cmd.Flags().GetString("src"))
			out := errorz.Check2(cmd.Flags().GetString("out"))
			baseUrl := errorz.Check2(cmd.Flags().GetString("base-url"))
			allowMissing := errorz.Check2(cmd.Flags().GetBool("allow-missing"))

			errorz.Check(sdkwebdocs.Run(ctx, sdkwebdocs.Options{
				DtsPath:      dts,
				SrcPath:      src,
				OutDir:       out,
				BaseUrl:      baseUrl,
				AllowMissing: allowMissing,
			}))
			return nil
		},
	}
	cmd.Flags().StringVar(&dts, "dts", "dist/types", "directory of the SDK .d.ts files, with the handwritten modules")
	cmd.Flags().StringVar(&src, "src", "src/main", "directory of the SDK JS source, for the typedef docs tsc leaves out of the .d.ts")
	cmd.Flags().StringVar(&out, "out", "target/docs", "output directory for static HTML pages")
	cmd.Flags().StringVar(&baseUrl, "base-url", "https://stack.infinity6.ai", "canonical base URL for documentation links")
	cmd.Flags().BoolVar(&allowMissing, "allow-missing", false, "continue generating even if missing docs are found")
	return cmd
}
