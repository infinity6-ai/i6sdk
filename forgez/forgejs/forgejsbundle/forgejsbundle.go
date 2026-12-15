package forgejsbundle

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsgranular"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdk"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

var knownTargets = []string{
	"apis",
	"sdkfuncs",
	"types",
	"config.js",
	"sdkapis.js",
}

func cleanKnownTargets(outDir string) error {
	for _, target := range knownTargets {
		targetPath := filepath.Join(outDir, target)
		if err := os.RemoveAll(targetPath); err != nil {
			return fmt.Errorf("failed to clean target %s: %w", targetPath, err)
		}
	}
	return nil
}

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

type Options struct {
	Apis     []*apispecz.Api
	SdkFuncs []*forgesdkfunc.SdkFunc
	SdkModel *forgesdk.SdkModel
}

type jsgenerator struct {
	Apis     []*apispecz.Api
	SdkFuncs []*forgesdkfunc.SdkFunc
	Typedefs typeastz.Typedefs
}

func (js *jsgenerator) Prepare(ctx context.Context, opts Options) {
	js.Apis = opts.Apis
	js.SdkFuncs = opts.SdkFuncs
	for _, element := range js.Apis {
		logger.Info(ctx, "parsing js api", map[string]any{"spec": element.Spec.Id})
		js.Typedefs.Merge(element.Typedefs)
	}
	js.Typedefs.Merge(apispecz.ExtractTypedefs(js.Apis))

	for _, element := range js.SdkFuncs {
		logger.Info(ctx, "parsing js sdk func", map[string]any{"spec": element.Spec.Id})
		js.Typedefs.Merge(element.Typedefs)
	}
	js.Typedefs.Merge(forgejssdkfunc.ExtractTypedefs(js.SdkFuncs))
}

// WriteFiles generates a map of relative path to JavaScript file contents for granular output.
func WriteFiles(ctx context.Context, opts Options) map[string]string {
	var js jsgenerator
	js.Prepare(ctx, opts)
	return forgejsgranular.Generate(ctx, js.Apis, js.SdkFuncs, js.Typedefs, opts.SdkModel)
}

// WriteDir writes all granular JavaScript package files into the target output directory.
func WriteDir(ctx context.Context, outDir string, opts Options) error {
	if err := cleanKnownTargets(outDir); err != nil {
		return fmt.Errorf("failed to clean known targets in %s: %w", outDir, err)
	}
	files := WriteFiles(ctx, opts)
	for relPath, content := range files {
		fullPath := filepath.Join(outDir, relPath)
		if err := os.MkdirAll(filepath.Dir(fullPath), 0755); err != nil {
			return fmt.Errorf("failed to create parent dirs for %s: %w", fullPath, err)
		}
		if err := os.WriteFile(fullPath, []byte(content), 0644); err != nil {
			return fmt.Errorf("failed to write %s: %w", fullPath, err)
		}
		logger.Info(ctx, "sdkapis file generated", map[string]any{"path": fullPath, "len": len(content)})
	}
	return nil
}

// Generate parses all specifications from sdkspecz and writes the complete JS SDK into outDir.
func Generate(ctx context.Context, outDir string) error {
	schemaParser := forgejsschema.NewSdk()
	apiParser := apispecz.New(schemaParser)
	sdkFuncParser := forgesdkfunc.New(schemaParser)

	apis := sdkspecz.Apis()
	parsedApis := apiParser.ParseApis(ctx, apis)

	var allSdkFuncs []*forgesdkfunc.SdkFunc
	seenIds := make(map[string]bool)

	for _, fn := range sdkspecz.AllDashFuncs() {
		if parsed := sdkFuncParser.ParseDashFunc(ctx, fn); parsed != nil {
			allSdkFuncs = append(allSdkFuncs, parsed)
			seenIds[parsed.Spec.Id] = true
		}
	}
	for _, fn := range sdkspecz.AllInferFuncs() {
		if parsed := sdkFuncParser.ParseInferFunc(ctx, fn); parsed != nil {
			allSdkFuncs = append(allSdkFuncs, parsed)
			seenIds[parsed.Spec.Id] = true
		}
	}
	for _, fn := range sdkspecz.Funcs() {
		id := fn.SdkFuncSpec().Id
		grp := sdkspecz.FuncGroup(id)
		if grp == "infer" || grp == "dash" || grp == "ingest" || grp == "tokens" || grp == "auth" {
			continue
		}
		if !seenIds[id] {
			if parsed := sdkFuncParser.ParseSdkFunc(ctx, fn); parsed != nil {
				allSdkFuncs = append(allSdkFuncs, parsed)
				seenIds[id] = true
			}
		}
	}

	sdkModel, err := forgesdk.New().Parse(ctx)
	if err != nil {
		return fmt.Errorf("failed to parse sdk model: %w", err)
	}

	return WriteDir(ctx, outDir, Options{
		Apis:     parsedApis.Apis,
		SdkFuncs: allSdkFuncs,
		SdkModel: sdkModel,
	})
}

// Write returns the consolidated sdkapis.js bundle content for backward-compatibility.
func Write(ctx context.Context, opts Options) string {
	files := WriteFiles(ctx, opts)
	return files["sdkapis.js"]
}
