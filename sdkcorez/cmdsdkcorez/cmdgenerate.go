package cmdsdkcorez

import (
	"fmt"

	"github.com/infinity6-ai/i6sdk/sdkcorez/schemagen"
	"github.com/spf13/cobra"
)

func prepareGenerateCmd() *cobra.Command {
	var dir string
	cmd := &cobra.Command{
		Use:   "generate [dir]",
		Short: "generate ApiDataRefs, FuncDataRefs, and TableDataRefs schemas for sdkcorez",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			targetDir := dir
			if len(args) > 0 {
				targetDir = args[0]
			}
			if targetDir == "" {
				targetDir = "."
			}

			files, err := schemagen.GenerateTree(targetDir)
			if err != nil {
				return err
			}
			for _, f := range files {
				fmt.Printf("Generated %s\n", f)
			}
			return nil
		},
	}
	cmd.Flags().StringVar(&dir, "dir", ".", "root directory to scan for schema definitions (default .)")
	return cmd
}
