package forgedocbundle

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/gox/commonz/trokerz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocapi"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfunc"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocsnippet"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// DefaultApiTemplate is the API page template used when templates/api.html is not found.
const DefaultApiTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{title}}</title>
  <link rel="icon" type="image/png" sizes="32x32" href="/sdkdocs/favicon.png">
  <link rel="stylesheet" href="/sdkdocs/docs.css">
  <script src="/sdkdocs/docs.js" defer></script>
</head>
<body>
  <div class="layout">
    {{sidebar}}
    <div class="page">
      <header>
        <nav class="breadcrumb">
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
    </div>
  </div>
</body>
</html>
`

// DefaultFuncTemplate is the function page template used when templates/func.html is not found.
const DefaultFuncTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{title}}</title>
  <link rel="icon" type="image/png" sizes="32x32" href="/sdkdocs/favicon.png">
  <link rel="stylesheet" href="/sdkdocs/docs.css">
  <script src="/sdkdocs/docs.js" defer></script>
</head>
<body>
  <div class="layout">
    {{sidebar}}
    <div class="page">
      <header>
        <nav class="breadcrumb">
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
    </div>
  </div>
</body>
</html>
`

// DefaultIndexTemplate is the index page template used when templates/index.html is not found.
const DefaultIndexTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{title}}</title>
  <link rel="icon" type="image/png" sizes="32x32" href="/sdkdocs/favicon.png">
  <link rel="stylesheet" href="/sdkdocs/docs.css">
  <script src="/sdkdocs/docs.js" defer></script>
</head>
<body>
  <div class="layout">
    {{sidebar}}
    <div class="page">
      <header>
        <h1>Infinity6 SDK Documentation</h1>
        <p>Reference for every SDK API and function.</p>
      </header>

      <main>
        {{setup_sample}}
        {{content}}
      </main>
    </div>
  </div>
</body>
</html>
`

// Options holds the parsed model and the templates for one doc generation run.
type Options struct {
	Apis         []*apispecz.Api
	SdkFuncs     []*moldsdkfunc.SdkFunc
	ApiTemplate  string
	FuncTemplate string
	// IndexTemplate overrides templates/index.html.
	IndexTemplate string
	TemplatesDir  string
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

func resolveIndexTemplate(opts *Options) string {
	if opts.IndexTemplate != "" {
		return opts.IndexTemplate
	}
	if opts.TemplatesDir != "" {
		path := filepath.Join(opts.TemplatesDir, "index.html")
		if data, err := os.ReadFile(path); err == nil && len(data) > 0 {
			return string(data)
		}
	}
	return DefaultIndexTemplate
}

// RenderIndexPage fills the index template with the sidebar and one table per group.
// setupSample is the rendered client setup section for {{setup_sample}}.
func RenderIndexPage(ctx context.Context, templateStr string, nav forgedocnav.Nav, setupSample string) (string, error) {
	res, err := trokerz.Troke(templateStr, trokerz.Options{
		Ctx:   ctx,
		Begin: "{{",
		End:   "}}",
		Get: func(k string) (string, bool, error) {
			switch strings.TrimSpace(k) {
			case "title":
				return "Infinity6 SDK Docs", true, nil
			case "sidebar":
				return nav.RenderSidebar(forgedocnav.IndexHref()), true, nil
			case "content":
				return nav.RenderIndex(), true, nil
			case "setup_sample":
				return setupSample, true, nil
			default:
				return "", false, nil
			}
		},
	})
	if err != nil {
		return "", fmt.Errorf("failed to troke index page template: %w", err)
	}
	return res, nil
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

// BuildNav lists every API and function page, grouped in the order the options list them.
func BuildNav(opts Options) forgedocnav.Nav {
	var nav forgedocnav.Nav
	for _, api := range opts.Apis {
		grp := apiGroup(api)
		nav.Add("APIs", grp, forgedocnav.Item{
			Id:      api.Spec.Id,
			Href:    forgedocnav.ApiHref(grp, api.Spec.Id),
			Summary: schemamold.DescSummary(api.Spec.Desc),
		})
	}
	for _, fn := range opts.SdkFuncs {
		grp := funcGroup(fn)
		nav.Add("Functions", grp, forgedocnav.Item{
			Id:      fn.Spec.Id,
			Href:    forgedocnav.FuncHref(grp, fn.Spec.Id),
			Summary: schemamold.DescSummary(fn.Spec.Desc),
		})
	}
	return nav
}

// WriteFiles renders every page. It fails when the model has gaps, and returns the
// missing summaries as warnings.
func WriteFiles(ctx context.Context, opts Options) (map[string]string, []string, error) {
	apiTpl, funcTpl := resolveTemplates(&opts)
	files := make(map[string]string)
	var c forgedocfields.Collector
	var sc forgedocsnippet.Collector
	nav := BuildNav(opts)

	for _, api := range opts.Apis {
		grp := apiGroup(api)
		sidebar := nav.RenderSidebar(forgedocnav.ApiHref(grp, api.Spec.Id))
		codeSample := forgedocsnippet.RenderSection("code-sample", "Code Sample", sc.Api(api))
		htmlContent, err := forgedocapi.RenderPage(ctx, apiTpl, api, grp, &c, sidebar, codeSample)
		if err != nil {
			return nil, nil, fmt.Errorf("failed to render api doc for %s: %w", api.Spec.Id, err)
		}
		relPath := filepath.Join("docapis", grp, api.Spec.Id+".html")
		files[relPath] = htmlContent
	}

	for _, fn := range opts.SdkFuncs {
		grp := funcGroup(fn)
		sidebar := nav.RenderSidebar(forgedocnav.FuncHref(grp, fn.Spec.Id))
		codeSample := forgedocsnippet.RenderSection("code-sample", "Code Sample", sc.Func(fn))
		htmlContent, err := forgedocfunc.RenderPage(ctx, funcTpl, fn, grp, &c, sidebar, codeSample)
		if err != nil {
			return nil, nil, fmt.Errorf("failed to render func doc for %s: %w", fn.Spec.Id, err)
		}
		relPath := filepath.Join("docfuncs", grp, fn.Spec.Id+".html")
		files[relPath] = htmlContent
	}

	if err := errors.Join(c.Err(), sc.Err()); err != nil {
		return nil, nil, err
	}

	setupSample := forgedocsnippet.RenderSection("setup-sample", "Quickstart", forgedocsnippet.Setup())
	indexContent, err := RenderIndexPage(ctx, resolveIndexTemplate(&opts), nav, setupSample)
	if err != nil {
		return nil, nil, err
	}
	files["index.html"] = indexContent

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

// WriteDir renders every page with WriteFiles and writes them under targetDir.
// Missing summaries are printed to stderr as warnings; gaps fail the run.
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
