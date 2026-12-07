package cmdsdkweb

import (
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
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

			schemaParser := forgejsschema.NewSdk()
			apiParser := apispecz.New(schemaParser)
			sdkFuncParser := moldsdkfunc.New(schemaParser)

			apis := sdkspecz.Apis()
			parsedApis := apiParser.ParseApis(ctx, apis)

			funcs := sdkspecz.Funcs()
			parsedSdkFuncs := sdkFuncParser.ParseSdkFuncs(ctx, funcs)

			sdkModel, err := moldsdk.New().Parse(ctx)
			if err != nil {
				return err
			}

			outDir := filepath.Dir(out)
			if err := forgejsbundle.WriteDir(ctx, outDir, forgejsbundle.Options{
				Apis:     parsedApis.Apis,
				SdkFuncs: parsedSdkFuncs.SdkFuncs,
				SdkModel: sdkModel,
			}); err != nil {
				return err
			}
			logger.Info(ctx, "sdkapis granular package generated", map[string]any{"outDir": outDir})
			return nil
		},
	}
	cmd.Flags().StringVar(&out, "out", "src/main/sdkapis/index.js", "output path for the generated entry file; its folder receives the generated package")
	return cmd
}
