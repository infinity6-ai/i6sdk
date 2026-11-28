package cmdingest

import (
	"context"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest/cmdgeturl"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest/cmdsummary"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest/cmdupload"
	"github.com/spf13/cobra"
)

// New constructs the 'ingest' command group.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "ingest",
		Short: "Upload and inspect lake ingestion data batches",
		Long:  `Manage batch lake data ingestion, signed upload URLs, and batch validation summaries.`,
	}

	cmd.AddCommand(cmdupload.New(ctx))
	cmd.AddCommand(cmdgeturl.New(ctx))
	cmd.AddCommand(cmdsummary.New(ctx))

	return cmd
}
