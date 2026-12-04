package cmdserver

import (
	"github.com/infinity6-ai/i6sdk/sdkdocs/internal/sdkdocsservice"
	"github.com/spf13/cobra"
)

func prepareServerStart(parent *cobra.Command) {
	cmd := &cobra.Command{
		Use: "start",
		Run: func(cmd *cobra.Command, args []string) {
			s := sdkdocsservice.Start(sdkdocsservice.Options{
				Context: cmd.Context(),
			})
			s.Serve()
		},
	}
	parent.AddCommand(cmd)
}

func Prepare(parent *cobra.Command) {
	cmd := &cobra.Command{Use: "server"}
	parent.AddCommand(cmd)

	prepareServerStart(cmd)
}
