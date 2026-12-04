package forgedocbundle

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfunc"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

const DefaultApiTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{title}}</title>
</head>
<body>
  <header>
    <nav>
      <a href="/sdkdocs/index.html">Docs</a> /
      <span>{{group}}</span> /
      <span>{{id}}</span>
    </nav>
    <h1>{{id}}</h1>
    <p>{{summary}}</p>
  </header>

  <main>
    {{content}}
  </main>
</body>
</html>
`

const DefaultFuncTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{title}}</title>
</head>
<body>
  <header>
    <nav>
      <a href="/sdkdocs/index.html">Docs</a> /
      <span>{{group}}</span> /
      <span>{{id}}</span>
    </nav>
    <h1>{{id}}</h1>
    <p>{{summary}}</p>
  </header>

  <main>
    {{content}}
  </main>
</body>
</html>
`

type Options struct {
	Apis         []*apispecz.Api
	SdkFuncs     []*moldsdkfunc.SdkFunc
	ApiTemplate  string
	FuncTemplate string
	TemplatesDir string
}

func resolveTemplates(opts *Options) (string, string) {
	apiTpl := opts.ApiTemplate
	funcTpl := opts.FuncTemplate

	if apiTpl == "" && opts.TemplatesDir != "" {
		path := filepath.Join(opts.TemplatesDir, "api.html")
		if data, err := os.ReadFile(path); err == nil && len(data) > 0 {
			apiTpl = string(data)
		}
	}
	if apiTpl == "" {
		apiTpl = DefaultApiTemplate
	}

	if funcTpl == "" && opts.TemplatesDir != "" {
		path := filepath.Join(opts.TemplatesDir, "func.html")
		if data, err := os.ReadFile(path); err == nil && len(data) > 0 {
			funcTpl = string(data)
		}
	}
	if funcTpl == "" {
		funcTpl = DefaultFuncTemplate
	}

	return apiTpl, funcTpl
}

func apiGroup(api *apispecz.Api) string {
	grp := sdkspecz.ApiGroup(api.Spec.Id)
	if grp == "" {
		return "misc"
	}
	return grp
}

func funcGroup(fn *moldsdkfunc.SdkFunc) string {
	grp, ok := sdkspecz.FindFuncGroup(fn.Spec.Id)
	if !ok || grp == "" {
		return "misc"
	}
	return grp
}

// WriteFiles renders every page. It fails when the model has gaps, and returns the
// missing summaries as warnings.
func WriteFiles(ctx context.Context, opts Options) (map[string]string, []string, error) {
	apiTpl, funcTpl := resolveTemplates(&opts)
	files := make(map[string]string)
	var c forgedocfields.Collector

	for _, api := range opts.Apis {
		grp := apiGroup(api)
		htmlContent, err := forgedocapi.RenderPage(ctx, apiTpl, api, grp, &c)
		if err != nil {
			return nil, nil, fmt.Errorf("failed to render api doc for %s: %w", api.Spec.Id, err)
		}
		relPath := filepath.Join("docapis", grp, api.Spec.Id+".html")
		files[relPath] = htmlContent
	}

	for _, fn := range opts.SdkFuncs {
		grp := funcGroup(fn)
		htmlContent, err := forgedocfunc.RenderPage(ctx, funcTpl, fn, grp, &c)
		if err != nil {
			return nil, nil, fmt.Errorf("failed to render func doc for %s: %w", fn.Spec.Id, err)
		}
		relPath := filepath.Join("docfuncs", grp, fn.Spec.Id+".html")
		files[relPath] = htmlContent
	}

	if err := c.Err(); err != nil {
		return nil, nil, err
	}

	var warnings []string
	seen := make(map[string]bool)
	for _, m := range c.MissingSummaries {
		if !seen[m] {
			seen[m] = true
			warnings = append(warnings, "missing summary: "+m)
		}
	}
	return files, warnings, nil
}

func WriteDir(ctx context.Context, targetDir string, opts Options) error {
	files, warnings, err := WriteFiles(ctx, opts)
	if err != nil {
		return fmt.Errorf("failed to generate doc files: %w", err)
	}
	for _, w := range warnings {
		fmt.Fprintln(os.Stderr, "warning:", w)
	}
	if len(warnings) > 0 {
		fmt.Fprintf(os.Stderr, "warning: %d missing summaries\n", len(warnings))
	}

	for relPath, content := range files {
		fullPath := filepath.Join(targetDir, relPath)
		if err := os.MkdirAll(filepath.Dir(fullPath), 0755); err != nil {
			return fmt.Errorf("failed to create directory for %s: %w", fullPath, err)
		}
		if err := os.WriteFile(fullPath, []byte(content), 0644); err != nil {
			return fmt.Errorf("failed to write doc file %s: %w", fullPath, err)
		}
	}

	return nil
}
