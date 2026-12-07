package forgejsbundle

import (
	"context"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/filez"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsgranular"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejssdkfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

type Options struct {
	Apis     []*apispecz.Api
	SdkFuncs []*moldsdkfunc.SdkFunc
	SdkModel *moldsdk.SdkModel
}

type jsgenerator struct {
	Apis     []*apispecz.Api
	SdkFuncs []*moldsdkfunc.SdkFunc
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
// It first removes the files and folders a previous generate wrote there (forgejsgranular.Files),
// so files of renamed or removed APIs do not stay behind.
func WriteDir(ctx context.Context, outDir string, opts Options) error {
	files := WriteFiles(ctx, opts)
	for _, name := range forgejsgranular.Files {
		if err := os.RemoveAll(filepath.Join(outDir, name)); err != nil {
			return err
		}
	}
	for relPath, content := range files {
		fullPath := filepath.Join(outDir, relPath)
		if err := filez.CreateParentDirs(fullPath); err != nil {
			return err
		}
		if err := os.WriteFile(fullPath, []byte(content), 0644); err != nil {
			return err
		}
	}
	return nil
}

// Write returns the content of index.js, the entry file of the generated package.
func Write(ctx context.Context, opts Options) string {
	files := WriteFiles(ctx, opts)
	return files["index.js"]
}
