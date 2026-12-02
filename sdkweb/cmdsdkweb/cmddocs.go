package cmdsdkweb

import (
	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdocs"
	"github.com/spf13/cobra"
)

func prepareDocsCmd() *cobra.Command {
	var sdk, out, baseUrl string
	var allowMissing bool
	cmd := &cobra.Command{
		Use:   "docs",
		Short: "generate static HTML docs site for sdkweb",
		Args:  cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			ctx := cmd.Context()
			sdk := errorz.Check2(cmd.Flags().GetString("sdk"))
			out := errorz.Check2(cmd.Flags().GetString("out"))
			baseUrl := errorz.Check2(cmd.Flags().GetString("base-url"))
			allowMissing := errorz.Check2(cmd.Flags().GetBool("allow-missing"))

			errorz.Check(sdkwebdocs.Run(ctx, sdkwebdocs.Options{
				SdkJsonPath:  sdk,
				OutDir:       out,
				BaseUrl:      baseUrl,
				AllowMissing: allowMissing,
			}))
			return nil
		},
	}
	cmd.Flags().StringVar(&sdk, "sdk", "target/sdk.json", "path to sdk.json containing handwritten modules")
	cmd.Flags().StringVar(&out, "out", "target/docs", "output directory for static HTML pages")
	cmd.Flags().StringVar(&baseUrl, "base-url", "https://stack.infinity6.ai", "canonical base URL for documentation links")
	cmd.Flags().BoolVar(&allowMissing, "allow-missing", false, "continue generating even if missing docs are found")
	return cmd
}
