package cmdcli

import (
	"context"
	"fmt"
	"os"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdauth"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdcache"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddash"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmddataset"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdinfer"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdingest"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdlowlevel"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdpipe"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdtokens"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// Prepare constructs the root command tree with context and persistent flags configured.
func Prepare(ctx context.Context) *cobra.Command {
	rootCmd := &cobra.Command{
		Version: version.Version(),
		Use:     "i6",
		Short:   "Infinity6 Command Line Interface",
		Long: `i6 is the official standalone command-line client for Infinity6 platform services, APIs, and workflows.

	ENVIRONMENT VARIABLES:
	  I6_CLI_CONFIG_DIR        Base directory for CLI configuration and profiles (default: $HOME/.config/i6)
	  I6_CLI_CONFIG_PROFILE    Active profile name when --profile is not provided (default: "main")
	  I6_CLI_CONFIG_JSON       Inline JSON configuration for zero-disk execution (CI/CD runners)
	  I6_CLI_PROGRESS          Progress display mode: bar|log|none (default: bar for TTY, log for non-TTY)
	  I6_CLI_HTTP_TRACE_DIR    Directory path to dump runnable curl scripts and request payloads
	  I6_CLI_HTTP_EXEC         Executable binary for external HTTP execution (defaults to "curl")
	  I6_CLI_HTTP_LOG          Enable structured logging for HTTP transactions (true|false)
	  I6_LOGZ_NO_COLOR         Disable ANSI terminal colors in logs (true|false, auto-detected)
	  I6_LOGZ_STRUCTURED       Output structured JSON logs to stderr (true|false)`,
		SilenceUsage:  true,
		SilenceErrors: true,
	}

	// Persistent root flags
	defaultProfile := cliconfig.ResolveProfile("", ctx)
	rootCmd.PersistentFlags().StringP("profile", "p", defaultProfile, "Configuration profile name (or I6_CLI_CONFIG_PROFILE)")
	rootCmd.PersistentFlags().String("format", "", "Output format (table|tsv|json|jsonc|quiet|raw)")
	rootCmd.PersistentFlags().String("progress", "", "Progress display mode (bar|log|none, default: auto-detected)")

	// Version command
	rootCmd.AddCommand(&cobra.Command{
		Use:   "version",
		Short: "Print the current version",
		Run: func(cmd *cobra.Command, args []string) {
			fmt.Fprintln(cmd.OutOrStdout(), version.Version())
		},
	})

	// Profile configuration command group
	rootCmd.AddCommand(cmdconfig.New(ctx))

	// Cache management command group
	rootCmd.AddCommand(cmdcache.New(ctx))

	// Authentication and session command group
	rootCmd.AddCommand(cmdauth.New(ctx))

	// Top-level 'whoami' convenience command alias pointing to 'auth me'
	rootCmd.AddCommand(cmdauth.NewWhoami(ctx))

	// Profile token audit and management command group
	rootCmd.AddCommand(cmdtokens.New(ctx))

	// Dataset and remote machine key registry command group
	rootCmd.AddCommand(cmddataset.New(ctx))

	// Lake batch data ingestion command group
	rootCmd.AddCommand(cmdingest.New(ctx))

	// Data processing pipelines and schedulers command group
	rootCmd.AddCommand(cmdpipe.New(ctx))

	// Analytics and SQLite dashboard querying command group
	rootCmd.AddCommand(cmddash.New(ctx))

	// Model inference and tensor metadata command group
	rootCmd.AddCommand(cmdinfer.New(ctx))

	// Lowlevel command group (infer, dash, cache)
	rootCmd.AddCommand(cmdlowlevel.New(ctx))

	// Product domain workflows and pipelines
	rootCmd.AddCommand(cmdproduct.New(ctx))

	// Dynamic platform RPC API reflection and execution
	rootCmd.AddCommand(cmdapis.New(ctx))

	// Self-update command group
	rootCmd.AddCommand(cmdupdate.New(ctx))

	return rootCmd
}

// ExecuteWithCode runs the command and returns the deterministic exit code without calling os.Exit.
func ExecuteWithCode(ctx context.Context, rootCmd *cobra.Command) int {
	if err := rootCmd.ExecuteContext(ctx); err != nil {
		code := exitcode.Code(err)
		logger.Error(ctx, "cli-error", map[string]any{"exit_code": code}, err)
		return code
	}
	return exitcode.Success
}

// Execute runs the root command with context and exits with the determined exit code.
func Execute(ctx context.Context, rootCmd *cobra.Command) {
	code := ExecuteWithCode(ctx, rootCmd)
	if code != exitcode.Success {
		os.Exit(code)
	}
}
