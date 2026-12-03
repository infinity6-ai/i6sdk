package forgepybundle

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/gox/commonz/filez"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepygranular"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepysdkfunc"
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

type pygenerator struct {
	Apis     []*apispecz.Api
	SdkFuncs []*moldsdkfunc.SdkFunc
	Typedefs typeastz.Typedefs
}

func (py *pygenerator) Prepare(ctx context.Context, opts Options) {
	py.Apis = opts.Apis
	py.SdkFuncs = opts.SdkFuncs
	for _, element := range py.Apis {
		logger.Info(ctx, "parsing py api", map[string]any{"spec": element.Spec.Id})
		py.Typedefs.Merge(element.Typedefs)
	}
	py.Typedefs.Merge(apispecz.ExtractTypedefs(py.Apis))

	for _, element := range py.SdkFuncs {
		logger.Info(ctx, "parsing py sdk func", map[string]any{"spec": element.Spec.Id})
		py.Typedefs.Merge(element.Typedefs)
	}
	py.Typedefs.Merge(forgepysdkfunc.ExtractTypedefs(py.SdkFuncs))
}

// WriteFiles generates a map of filename to content for granular package output.
func WriteFiles(ctx context.Context, opts Options) map[string]string {
	var py pygenerator
	py.Prepare(ctx, opts)
	return forgepygranular.Generate(ctx, py.Apis, py.SdkFuncs, py.Typedefs, opts.SdkModel)
}

// WriteDir writes the generated Python package files to the target directory.
func WriteDir(ctx context.Context, outDir string, opts Options) error {
	files := WriteFiles(ctx, opts)
	for relPath, content := range files {
		fullPath := filepath.Join(outDir, relPath)
		if err := filez.CreateParentDirs(fullPath); err != nil {
			return fmt.Errorf("failed to create parent dirs for %s: %w", fullPath, err)
		}
		if err := os.WriteFile(fullPath, []byte(content), os.ModePerm); err != nil {
			return fmt.Errorf("failed to write %s: %w", fullPath, err)
		}
		logger.Info(ctx, "sdkapis file generated", map[string]any{"path": fullPath, "len": len(content)})
	}
	return nil
}
