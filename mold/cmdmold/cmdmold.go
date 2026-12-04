package cmdmold

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"github.com/infinity6-ai/i6sdk/mold/apisgen"
	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
	"github.com/infinity6-ai/i6sdk/mold/schemagen"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/spf13/cobra"
)

func Prepare(ctx context.Context) *cobra.Command {
	var rootCmd = &cobra.Command{
		Version: version.Version(),
		Use:     "mold",
		Short:   "mold",
	}

	rootCmd.AddCommand(&cobra.Command{
		Use: "version",
		Run: func(cmd *cobra.Command, args []string) {
			fmt.Println(version.Version())
		},
	})

	rootCmd.AddCommand(prepareSchemagenCmd())
	rootCmd.AddCommand(prepareApisgenCmd())
	rootCmd.AddCommand(prepareSdkModelCmd())
	rootCmd.AddCommand(prepareVerifyCmd())

	return rootCmd
}

func resolveTargetDir(flagDir string, args []string) string {
	targetDir := ""
	if len(args) > 0 {
		targetDir = args[0]
	} else if flagDir != "" && flagDir != "." {
		targetDir = flagDir
	}
	targetDir = strings.Trim(targetDir, "\"'")
	if targetDir == "" || targetDir == "." || targetDir == "$(pwd)" || targetDir == "`pwd`" || targetDir == "$PWD" {
		if pwd := os.Getenv("PWD"); pwd != "" {
			return pwd
		}
		return "."
	}
	return targetDir
}

func prepareApisgenCmd() *cobra.Command {
	var dir string
	cmd := &cobra.Command{
		Use:   "apisgen [dir]",
		Short: "generate SdkApis method delegations for sdkspecz",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			targetDir := resolveTargetDir(dir, args)
			outFile, err := apisgen.GenerateDir(targetDir)
			if err != nil {
				return err
			}
			fmt.Printf("Generated %s\n", outFile)
			return nil
		},
	}
	cmd.Flags().StringVar(&dir, "dir", ".", "target package directory")
	return cmd
}

func prepareSchemagenCmd() *cobra.Command {
	var dir string
	cmd := &cobra.Command{
		Use:   "schemagen [dir]",
		Short: "generate ApiDataRefs schema code for Go API packages",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			targetDir := resolveTargetDir(dir, args)
			outFile, err := schemagen.GenerateDir(targetDir)
			if err != nil {
				return err
			}
			fmt.Printf("Generated %s\n", outFile)
			return nil
		},
	}
	cmd.Flags().StringVar(&dir, "dir", ".", "target package directory")
	return cmd
}

func prepareSdkModelCmd() *cobra.Command {
	var outPath string
	cmd := &cobra.Command{
		Use:   "sdkmodel [outfile]",
		Short: "extract unified SdkModel JSON representing all SDK contracts and capabilities",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			outFile := outPath
			if len(args) > 0 {
				outFile = args[0]
			}

			parser := moldsdk.New()
			model, err := parser.Parse(cmd.Context())
			if err != nil {
				return fmt.Errorf("failed to parse sdkmodel: %w", err)
			}

			data, err := json.MarshalIndent(model, "", "  ")
			if err != nil {
				return fmt.Errorf("failed to marshal sdkmodel JSON: %w", err)
			}

			if outFile == "" || outFile == "-" {
				fmt.Println(string(data))
				return nil
			}

			if err := os.WriteFile(outFile, data, 0644); err != nil {
				return fmt.Errorf("failed to write sdkmodel to %q: %w", outFile, err)
			}
			fmt.Printf("Generated %s\n", outFile)
			return nil
		},
	}
	cmd.Flags().StringVar(&outPath, "out", "", "output file path (default stdout)")
	return cmd
}

func prepareVerifyCmd() *cobra.Command {
	var repoRoot string
	cmd := &cobra.Command{
		Use:   "verify [repoRoot]",
		Short: "verify Go, Python, and Web SDK implementations for API conformance against SdkModel",
		Args:  cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			root := repoRoot
			if len(args) > 0 {
				root = args[0]
			}

			results, err := moldsdk.Verify(cmd.Context(), root)
			if err != nil {
				return err
			}

			hasFailed := false
			for _, r := range results {
				status := "PASS"
				if !r.Passed {
					status = "FAIL"
					hasFailed = true
				}
				fmt.Printf("\n==> [%s] %s\n", status, r.Language)
				for _, c := range r.Checks {
					mark := "  ✓"
					if !c.Passed {
						mark = "  ✗"
					}
					fmt.Printf("%s %s: %s\n", mark, c.Name, c.Message)
				}
			}

			if hasFailed {
				return fmt.Errorf("SDK conformance verification failed")
			}
			fmt.Printf("\nAll SDK surfaces verified conformant with SdkModel!\n")
			return nil
		},
	}
	cmd.Flags().StringVar(&repoRoot, "root", "", "monorepo root directory")
	return cmd
}

func Execute(ctx context.Context, rootCmd *cobra.Command) {
	if err := rootCmd.ExecuteContext(ctx); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
