package cmdsdkdocs

import (
	"context"
	"fmt"
	"os"

	"github.com/infinity6-ai/i6sdk/sdkdocs/internal/cmd/cmdserver"
	"github.com/infinity6-ai/i6sdk/sdkdocs/version"
	"github.com/spf13/cobra"
)

func Prepare(ctx context.Context) *cobra.Command {
	var rootCmd = &cobra.Command{
		Version: version.Version(),
		Use:     "sdkdocs",
		Short:   "sdkdocs",
	}

	rootCmd.AddCommand(&cobra.Command{
		Use: "version",
		Run: func(cmd *cobra.Command, args []string) {
			fmt.Println(version.Version())
		},
	})

	cmdserver.Prepare(rootCmd)

	return rootCmd
}

func Execute(ctx context.Context, rootCmd *cobra.Command) {
	if err := rootCmd.ExecuteContext(ctx); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
