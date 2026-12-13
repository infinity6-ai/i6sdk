package cmdsdkspecz

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/i6sdk/sdkspecz/internal/apisgen"
	"github.com/spf13/cobra"
)

func prepareGenerateCmd() *cobra.Command {
	var dir string
	cmd := &cobra.Command{
		Use:   "generate [dir]",
		Short: "generate SdkApis method delegations for sdkspecz",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			targetDir := dir
			if len(args) > 0 {
				targetDir = args[0]
			}
			if targetDir == "" || targetDir == "." {
				// If running from sdkspecz module root, default to ./sdkspecz subpackage
				if _, err := os.Stat("sdkspecz/apis.go"); err == nil {
					targetDir = "sdkspecz"
				} else if _, err := os.Stat("apis.go"); err == nil {
					targetDir = "."
				} else {
					targetDir = "sdkspecz"
				}
			}

			outFile, err := apisgen.GenerateDir(targetDir)
			if err != nil {
				return err
			}
			fmt.Printf("Generated %s\n", outFile)
			funcsFile := filepath.Join(targetDir, "sdkfuncs.donotedit.go")
			if _, err := os.Stat(funcsFile); err == nil {
				fmt.Printf("Generated %s\n", funcsFile)
			}
			dashFuncsFile := filepath.Join(targetDir, "dashfuncs.donotedit.go")
			if _, err := os.Stat(dashFuncsFile); err == nil {
				fmt.Printf("Generated %s\n", dashFuncsFile)
			}
			inferFuncsFile := filepath.Join(targetDir, "inferfuncs.donotedit.go")
			if _, err := os.Stat(inferFuncsFile); err == nil {
				fmt.Printf("Generated %s\n", inferFuncsFile)
			}
			return nil
		},
	}
	cmd.Flags().StringVar(&dir, "dir", "", "target directory containing apis.go (default sdkspecz)")
	return cmd
}
