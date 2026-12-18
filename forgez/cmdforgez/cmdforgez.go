package cmdforgez

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocbundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepybundle"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdk"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/infinity6-ai/i6sdk/versionz/version"
	"github.com/spf13/cobra"
)

func Prepare(ctx context.Context) *cobra.Command {
	var rootCmd = &cobra.Command{
		Version: version.Version(),
		Use:     "forgez",
		Short:   "forgez",
	}

	rootCmd.AddCommand(&cobra.Command{
		Use: "version",
		Run: func(cmd *cobra.Command, args []string) {
			fmt.Println(version.Version())
		},
	})

	rootCmd.AddCommand(preparePyCmd())
	rootCmd.AddCommand(prepareDocCmd())
	rootCmd.AddCommand(prepareSdkModelCmd())
	rootCmd.AddCommand(prepareVerifyCmd())

	return rootCmd
}

func preparePyCmd() *cobra.Command {
	var out string
	cmd := &cobra.Command{
		Use:   "py",
		Short: "generate the Python client of every API into sdkpy",
		Args:  cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			ctx := cmd.Context()
			outVal := errorz.Check2(cmd.Flags().GetString("out"))

			schemaParser := forgepyschema.NewSdk()
			apiParser := apispecz.New(schemaParser)
			sdkFuncParser := forgesdkfunc.New(schemaParser)

			apis := sdkspecz.Apis()
			parsedApis := apiParser.ParseApis(ctx, apis)

			var parsedFuncs []*forgesdkfunc.SdkFunc
			for _, df := range sdkspecz.AllDashFuncs() {
				parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseDashFunc(ctx, df))
			}
			for _, inf := range sdkspecz.AllInferFuncs() {
				parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseInferFunc(ctx, inf))
			}

			sdkModel, err := forgesdk.New().Parse(ctx)
			if err != nil {
				return fmt.Errorf("failed to parse sdk model: %w", err)
			}

			repoRoot, err := forgesdk.FindRepoRoot()
			if err != nil {
				return fmt.Errorf("failed to find repo root: %w", err)
			}
			targetDir := outVal
			if !filepath.IsAbs(targetDir) {
				targetDir = filepath.Join(repoRoot, outVal)
			}

			if err := forgepybundle.WriteDir(ctx, targetDir, forgepybundle.Options{
				Apis:     parsedApis.Apis,
				SdkFuncs: parsedFuncs,
				SdkModel: sdkModel,
			}); err != nil {
				return fmt.Errorf("failed to generate python SDK: %w", err)
			}
			return nil
		},
	}
	cmd.Flags().StringVar(&out, "out", "sdkpy/src/i6sdkpy/sdkapis", "output directory for generated python sdkapis")
	return cmd
}

func prepareDocCmd() *cobra.Command {
	var out string
	var templates string
	cmd := &cobra.Command{
		Use:   "doc",
		Short: "generate 1:1 HTML documentation into sdkdocs",
		Args:  cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			ctx := cmd.Context()
			outVal := errorz.Check2(cmd.Flags().GetString("out"))
			templatesVal := errorz.Check2(cmd.Flags().GetString("templates"))

			schemaParser := forgejsschema.NewSdk()
			apiParser := apispecz.New(schemaParser)
			sdkFuncParser := forgesdkfunc.New(schemaParser)

			apis := sdkspecz.Apis()
			parsedApis := apiParser.ParseApis(ctx, apis)

			var parsedFuncs []*forgesdkfunc.SdkFunc
			for _, df := range sdkspecz.AllDashFuncs() {
				parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseDashFunc(ctx, df))
			}
			for _, inf := range sdkspecz.AllInferFuncs() {
				parsedFuncs = append(parsedFuncs, sdkFuncParser.ParseInferFunc(ctx, inf))
			}

			repoRoot, err := forgesdk.FindRepoRoot()
			if err != nil {
				return fmt.Errorf("failed to find repo root: %w", err)
			}

			targetDir := outVal
			if !filepath.IsAbs(targetDir) {
				targetDir = filepath.Join(repoRoot, outVal)
			}

			templatesDir := templatesVal
			if !filepath.IsAbs(templatesDir) {
				templatesDir = filepath.Join(repoRoot, templatesVal)
			}

			modelParser := forgesdk.New()
			sdkModel, err := modelParser.Parse(ctx)
			if err != nil {
				return fmt.Errorf("failed to parse sdkmodel for doc generation: %w", err)
			}

			if err := forgedocbundle.WriteDir(ctx, targetDir, forgedocbundle.Options{
				Apis:         parsedApis.Apis,
				SdkFuncs:     parsedFuncs,
				Engines:      sdkModel.Engines,
				TemplatesDir: templatesDir,
			}); err != nil {
				return fmt.Errorf("failed to generate HTML docs: %w", err)
			}
			return nil
		},
	}
	cmd.Flags().StringVar(&out, "out", "sdkdocs/stzfiles", "output directory for generated HTML docs")
	cmd.Flags().StringVar(&templates, "templates", "sdkdocs/stzfiles/templates", "directory containing HTML templates")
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

			parser := forgesdk.New()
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

			results, err := forgesdk.Verify(cmd.Context(), root)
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
