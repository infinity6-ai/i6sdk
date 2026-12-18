package forgedocbundle

import (
	"context"
	"errors"
	"fmt"
	"html"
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
	"github.com/infinity6-ai/i6sdk/forgez/forgesdk"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// DefaultApiTemplate is the API page template used when templates/api.html is not found.
const DefaultApiTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{title}}</title>
  <meta name="description" content="{{meta_description}}">
  <link rel="canonical" href="{{canonical}}">
  <link rel="icon" type="image/png" sizes="64x64" href="{{root}}favicon.png">
  <link rel="stylesheet" href="{{root}}docs.css">
  <script src="{{root}}docs.js" defer></script>
</head>
<body>
  <header id="top-bar">
    <div class="shell header-row">
      <button id="nav-toggle" class="icon-btn" type="button" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="false"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg></button>
      <a href="{{root}}index.html" class="logo" aria-label="infinity6 SDK reference">
        <img src="{{root}}i6creation-stack-logo.png" alt="i6Creation Stack" class="logo-img">
        <span class="logo-divider" aria-hidden="true"></span>
        <span class="logo-product">Reference</span>
      </a>
      <div class="search-box">
        <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
        <input type="search" id="search-input" placeholder="Search APIs, functions &amp; fields" aria-label="Search APIs, functions &amp; fields" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="search-results">
        <div id="search-results" class="search-results" role="listbox" hidden></div>
      </div>
    </div>
  </header>

  <div id="container" class="shell">
    {{sidebar}}
    <div id="nav-backdrop" hidden></div>

    <main id="content">
      <div class="method-header">
        <nav class="breadcrumb">
          <a href="{{root}}index.html">Reference</a> /
          <span>{{group}}</span> /
          <span>{{id}}</span>
        </nav>
        <div class="call-path"><code>{{id}}</code></div>
        <h1 class="method-title">{{name}}{{badge}}</h1>
        <p class="method-summary">{{summary}}</p>
      </div>

      <div class="doc-body">
        {{content}}
      </div>

      <footer class="site-footer">
        <span>© infinity6</span>
        <span>i6 SDK reference</span>
      </footer>
    </main>

    <aside id="page-rail">
      <button id="rail-toggle" class="icon-btn rail-toggle" type="button" aria-label="Hide side panel" aria-controls="page-rail" aria-expanded="true"><svg class="icon rail-icon-close" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m8 9 3 3-3 3"/></svg><svg class="icon rail-icon-open" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m10 15-3-3 3-3"/></svg></button>
      <p class="toc-title" hidden>On this page</p>
      <nav id="toc" aria-label="On this page"></nav>
      <div class="rail-support">
        <section class="support-box" aria-label="Implementation support">
          <p class="section-kicker">Support</p>
          <h2 class="support-title">Implementation support</h2>
          <p class="support-lead">Official channels for questions during integration.</p>
          <ul class="support-list">
            <li>
              <div class="support-channel">
                <span class="support-icon"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg></span>
                <div>
                  <span class="support-name">Email</span>
                  <p class="support-note">Response within 1 business day</p>
                </div>
              </div>
              <a class="support-btn" href="mailto:suporte@infinity6.ai">Send email</a>
            </li>
            <li>
              <div class="support-channel">
                <span class="support-icon"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg></span>
                <div>
                  <span class="support-name">WhatsApp</span>
                  <p class="support-note">Response according to the support queue</p>
                </div>
              </div>
              <a class="support-btn" href="https://wa.me/5519971272931" target="_blank" rel="noopener">Open WhatsApp</a>
            </li>
          </ul>
        </section>
      </div>
    </aside>
  </div>

  <script src="{{root}}search.js" defer></script>
  <script src="{{root}}nav.js" defer></script>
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
  <meta name="description" content="{{meta_description}}">
  <link rel="canonical" href="{{canonical}}">
  <link rel="icon" type="image/png" sizes="64x64" href="{{root}}favicon.png">
  <link rel="stylesheet" href="{{root}}docs.css">
  <script src="{{root}}docs.js" defer></script>
</head>
<body>
  <header id="top-bar">
    <div class="shell header-row">
      <button id="nav-toggle" class="icon-btn" type="button" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="false"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg></button>
      <a href="{{root}}index.html" class="logo" aria-label="infinity6 SDK reference">
        <img src="{{root}}i6creation-stack-logo.png" alt="i6Creation Stack" class="logo-img">
        <span class="logo-divider" aria-hidden="true"></span>
        <span class="logo-product">Reference</span>
      </a>
      <div class="search-box">
        <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
        <input type="search" id="search-input" placeholder="Search APIs, functions &amp; fields" aria-label="Search APIs, functions &amp; fields" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="search-results">
        <div id="search-results" class="search-results" role="listbox" hidden></div>
      </div>
    </div>
  </header>

  <div id="container" class="shell">
    {{sidebar}}
    <div id="nav-backdrop" hidden></div>

    <main id="content">
      <div class="method-header">
        <nav class="breadcrumb">
          <a href="{{root}}index.html">Reference</a> /
          <span>{{group}}</span> /
          <span>{{id}}</span>
        </nav>
        <div class="call-path"><code>{{id}}</code></div>
        <h1 class="method-title">{{name}}{{badge}}</h1>
        <p class="method-summary">{{summary}}</p>
      </div>

      <div class="doc-body">
        {{content}}
      </div>

      <footer class="site-footer">
        <span>© infinity6</span>
        <span>i6 SDK reference</span>
      </footer>
    </main>

    <aside id="page-rail">
      <button id="rail-toggle" class="icon-btn rail-toggle" type="button" aria-label="Hide side panel" aria-controls="page-rail" aria-expanded="true"><svg class="icon rail-icon-close" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m8 9 3 3-3 3"/></svg><svg class="icon rail-icon-open" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m10 15-3-3 3-3"/></svg></button>
      <p class="toc-title" hidden>On this page</p>
      <nav id="toc" aria-label="On this page"></nav>
      <div class="rail-support">
        <section class="support-box" aria-label="Implementation support">
          <p class="section-kicker">Support</p>
          <h2 class="support-title">Implementation support</h2>
          <p class="support-lead">Official channels for questions during integration.</p>
          <ul class="support-list">
            <li>
              <div class="support-channel">
                <span class="support-icon"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg></span>
                <div>
                  <span class="support-name">Email</span>
                  <p class="support-note">Response within 1 business day</p>
                </div>
              </div>
              <a class="support-btn" href="mailto:suporte@infinity6.ai">Send email</a>
            </li>
            <li>
              <div class="support-channel">
                <span class="support-icon"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg></span>
                <div>
                  <span class="support-name">WhatsApp</span>
                  <p class="support-note">Response according to the support queue</p>
                </div>
              </div>
              <a class="support-btn" href="https://wa.me/5519971272931" target="_blank" rel="noopener">Open WhatsApp</a>
            </li>
          </ul>
        </section>
      </div>
    </aside>
  </div>

  <script src="{{root}}search.js" defer></script>
  <script src="{{root}}nav.js" defer></script>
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
  <meta name="description" content="{{meta_description}}">
  <link rel="canonical" href="{{canonical}}">
  <link rel="icon" type="image/png" sizes="64x64" href="{{root}}favicon.png">
  <link rel="stylesheet" href="{{root}}docs.css">
  <script src="{{root}}docs.js" defer></script>
</head>
<body>
  <header id="top-bar">
    <div class="shell header-row">
      <button id="nav-toggle" class="icon-btn" type="button" aria-label="Open navigation" aria-controls="sidebar" aria-expanded="false"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg></button>
      <a href="{{root}}index.html" class="logo" aria-label="infinity6 SDK reference">
        <img src="{{root}}i6creation-stack-logo.png" alt="i6Creation Stack" class="logo-img">
        <span class="logo-divider" aria-hidden="true"></span>
        <span class="logo-product">Reference</span>
      </a>
      <div class="search-box">
        <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
        <input type="search" id="search-input" placeholder="Search APIs, functions &amp; fields" aria-label="Search APIs, functions &amp; fields" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="search-results">
        <div id="search-results" class="search-results" role="listbox" hidden></div>
      </div>
    </div>
  </header>

  <div id="container" class="shell">
    {{sidebar}}
    <div id="nav-backdrop" hidden></div>

    <main id="content">
      <div class="method-header">
        <h1 class="method-title">Infinity6 SDK Reference</h1>
        <p class="method-summary">Reference for every SDK API and function.</p>
      </div>

      <div class="doc-body">
        {{setup_sample}}
        {{content}}
      </div>

      <footer class="site-footer">
        <span>© infinity6</span>
        <span>i6 SDK reference</span>
      </footer>
    </main>

    <aside id="page-rail">
      <button id="rail-toggle" class="icon-btn rail-toggle" type="button" aria-label="Hide side panel" aria-controls="page-rail" aria-expanded="true"><svg class="icon rail-icon-close" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m8 9 3 3-3 3"/></svg><svg class="icon rail-icon-open" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/><path d="m10 15-3-3 3-3"/></svg></button>
      <p class="toc-title" hidden>On this page</p>
      <nav id="toc" aria-label="On this page"></nav>
      <div class="rail-support">
        <section class="support-box" aria-label="Implementation support">
          <p class="section-kicker">Support</p>
          <h2 class="support-title">Implementation support</h2>
          <p class="support-lead">Official channels for questions during integration.</p>
          <ul class="support-list">
            <li>
              <div class="support-channel">
                <span class="support-icon"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg></span>
                <div>
                  <span class="support-name">Email</span>
                  <p class="support-note">Response within 1 business day</p>
                </div>
              </div>
              <a class="support-btn" href="mailto:suporte@infinity6.ai">Send email</a>
            </li>
            <li>
              <div class="support-channel">
                <span class="support-icon"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg></span>
                <div>
                  <span class="support-name">WhatsApp</span>
                  <p class="support-note">Response according to the support queue</p>
                </div>
              </div>
              <a class="support-btn" href="https://wa.me/5519971272931" target="_blank" rel="noopener">Open WhatsApp</a>
            </li>
          </ul>
        </section>
      </div>
    </aside>
  </div>

  <script src="{{root}}search.js" defer></script>
  <script src="{{root}}nav.js" defer></script>
</body>
</html>
`

// IndexDescription is the meta description of the index page.
const IndexDescription = "Reference for every API and SDK function of the infinity6 platform: fields, request and response samples, and code in JavaScript, Python, curl and HTTP."

// Options holds the parsed model and the templates for one doc generation run.
type Options struct {
	Apis         []*apispecz.Api
	SdkFuncs     []*forgesdkfunc.SdkFunc
	Engines      []forgesdk.EngineGroupModel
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
				return "Infinity6 SDK Reference", true, nil
			case "meta_description":
				return html.EscapeString(IndexDescription), true, nil
			case "canonical":
				return html.EscapeString(forgedocnav.CanonicalUrl(forgedocnav.IndexHref())), true, nil
			case "root":
				return "", true, nil
			case "sidebar":
				return nav.RenderSidebar(forgedocnav.IndexHref(), ""), true, nil
			case "content":
				return nav.RenderIndex(""), true, nil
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

func funcGroup(fn *forgesdkfunc.SdkFunc) string {
	grp, ok := sdkspecz.FindDashFuncGroup(fn.Spec.Id)
	if !ok {
		grp, ok = sdkspecz.FindInferFuncGroup(fn.Spec.Id)
	}
	if !ok || grp == "" {
		return "misc"
	}
	return grp
}

// BuildNav lists every API, solution, and lowlevel engine page, grouped in the order the options list them.
func BuildNav(opts Options) forgedocnav.Nav {
	var nav forgedocnav.Nav
	for _, fn := range opts.SdkFuncs {
		grp := funcGroup(fn)
		isLowlevel := forgedocfunc.IsLowlevel(fn)
		nav.Add("Solutions", grp, forgedocnav.Item{
			Id:       fn.Spec.Id,
			Href:     forgedocnav.FuncHref(grp, fn.Spec.Id),
			Summary:  schemamold.DescSummary(fn.Spec.Desc),
			Lowlevel: isLowlevel,
		})
	}
	for _, engine := range opts.Engines {
		if engine.Lowlevel {
			continue
		}
		for _, m := range engine.Methods {
			methodId := strings.ToLower(m.Name)
			pageId := engine.Name + "-" + methodId
			summary := m.Doc
			if summary == "" {
				summary = fmt.Sprintf("Execute %s.%s service method", engine.Name, m.Name)
			}
			nav.Add("Services", engine.Name, forgedocnav.Item{
				Id:       pageId,
				Href:     forgedocnav.ServiceHref(engine.Name, methodId),
				Summary:  summary,
				Lowlevel: false,
			})
		}
	}
	for _, api := range opts.Apis {
		grp := apiGroup(api)
		isLowlevel := grp == "lowlevel" || strings.HasPrefix(api.Spec.Id, "lowlevel-")
		nav.Add("APIs", grp, forgedocnav.Item{
			Id:       api.Spec.Id,
			Href:     forgedocnav.ApiHref(grp, api.Spec.Id),
			Summary:  schemamold.DescSummary(api.Spec.Desc),
			Method:   api.Spec.Method,
			Lowlevel: isLowlevel,
		})
	}
	for _, engine := range opts.Engines {
		if !engine.Lowlevel {
			continue
		}
		for _, m := range engine.Methods {
			methodId := strings.ToLower(m.Name)
			pageId := engine.Name + "-" + methodId
			summary := m.Doc
			if summary == "" {
				summary = fmt.Sprintf("Execute %s.%s engine method", engine.Name, m.Name)
			}
			nav.Add("Lowlevel", engine.Name, forgedocnav.Item{
				Id:       pageId,
				Href:     forgedocnav.EngineHref(engine.Name, methodId),
				Summary:  summary,
				Lowlevel: true,
			})
		}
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
		sidebar := nav.RenderSidebar(forgedocnav.ApiHref(grp, api.Spec.Id), "../../")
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
		sidebar := nav.RenderSidebar(forgedocnav.FuncHref(grp, fn.Spec.Id), "../../")
		codeSample := forgedocsnippet.RenderSection("code-sample", "Code Sample", sc.Func(fn))
		htmlContent, err := forgedocfunc.RenderPage(ctx, funcTpl, fn, grp, &c, sidebar, codeSample)
		if err != nil {
			return nil, nil, fmt.Errorf("failed to render func doc for %s: %w", fn.Spec.Id, err)
		}
		relPath := filepath.Join("docfuncs", grp, fn.Spec.Id+".html")
		files[relPath] = htmlContent
	}

	for _, engine := range opts.Engines {
		if engine.Lowlevel {
			continue
		}
		for _, m := range engine.Methods {
			methodId := strings.ToLower(m.Name)
			pageId := engine.Name + "-" + methodId
			sidebar := nav.RenderSidebar(forgedocnav.ServiceHref(engine.Name, methodId), "../../")
			htmlContent, err := renderServicePage(ctx, funcTpl, engine, m, sidebar)
			if err != nil {
				return nil, nil, fmt.Errorf("failed to render service doc for %s: %w", pageId, err)
			}
			relPath := filepath.Join("docservices", engine.Name, methodId+".html")
			files[relPath] = htmlContent
		}
	}

	for _, engine := range opts.Engines {
		if !engine.Lowlevel {
			continue
		}
		for _, m := range engine.Methods {
			methodId := strings.ToLower(m.Name)
			pageId := engine.Name + "-" + methodId
			sidebar := nav.RenderSidebar(forgedocnav.EngineHref(engine.Name, methodId), "../../")
			htmlContent, err := renderEnginePage(ctx, funcTpl, engine, m, sidebar)
			if err != nil {
				return nil, nil, fmt.Errorf("failed to render engine doc for %s: %w", pageId, err)
			}
			relPath := filepath.Join("doclowlevel", engine.Name, methodId+".html")
			files[relPath] = htmlContent
		}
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

	search, err := searchJson(opts)
	if err != nil {
		return nil, nil, err
	}
	files["search.json"] = search
	files["sitemap.xml"] = Sitemap(nav)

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

func capitalize(name string) string {
	r := []rune(name)
	if len(r) == 0 {
		return name
	}
	return strings.ToUpper(string(r[0])) + string(r[1:])
}

func renderEnginePage(ctx context.Context, templateStr string, engine forgesdk.EngineGroupModel, m forgesdk.EngineMethodModel, sidebar string) (string, error) {
	methodId := strings.ToLower(m.Name)
	canonical := forgedocnav.CanonicalUrl(forgedocnav.EngineHref(engine.Name, methodId))
	title := fmt.Sprintf("%s.%s · Lowlevel Engine · %s", engine.Name, m.Name, forgedocnav.SiteName)
	callPath := fmt.Sprintf("client.Lowlevel().%s().%s()", capitalize(engine.Name), m.Name)

	var content strings.Builder
	content.WriteString("<article class=\"func-doc\">\n")
	content.WriteString(`<aside class="callout callout-lowlevel" role="alert">
  <div class="callout-header">
    <svg class="icon icon-hazard" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
    <strong>LOWLEVEL ENGINE &mdash; No Backwards Compatibility Guarantee</strong>
  </div>
  <p>
    This engine method is fully operational, callable, and documented, but is explicitly exempt from backwards compatibility
    guarantees. Parameters, query formats, partition structures, and SQLite schemas may change across releases without notice.
  </p>
</aside>
`)

	// Overview
	content.WriteString("  <section id=\"overview\">\n    <h2>Overview</h2>\n")
	content.WriteString(fmt.Sprintf("    <p>%s</p>\n", html.EscapeString(m.Doc)))
	content.WriteString("  </section>\n")

	// Parameters Table (if Options exist)
	if m.Options != nil && len(m.Options.Fields) > 0 {
		content.WriteString(fmt.Sprintf("  <section id=\"parameters\">\n    <h2>Parameters (<code>%s</code>)</h2>\n", html.EscapeString(m.Options.Name)))
		var rows []forgedocfields.Row
		for _, f := range m.Options.Fields {
			path := f.JsonName
			if !f.Required {
				path += " (optional)"
			}
			rows = append(rows, forgedocfields.Row{
				Path:    path,
				Type:    f.Type,
				Summary: f.Doc,
			})
		}
		content.WriteString(forgedocfields.RenderTable(rows))
		content.WriteString("  </section>\n")
	}

	// Code Sample Section
	var jsSnippet, pySnippet strings.Builder
	switch engine.Name {
	case "infer":
		jsSnippet.WriteString(fmt.Sprintf("const res = await sdk.lowlevel.infer().%s(options);\nconsole.log(res);", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("res = client.lowlevel.infer.%s(**options)\nprint(res)", m.CamelName))
	case "dash":
		jsSnippet.WriteString(fmt.Sprintf("const res = await sdk.lowlevel.dash().%s(options);\nconsole.log(res);", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("res = client.lowlevel.dash.%s(**options)\nprint(res)", m.CamelName))
	case "downloader":
		jsSnippet.WriteString(fmt.Sprintf("const res = await sdk.lowlevel.downloader().%s(options);\nconsole.log(res);", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("res = client.lowlevel.downloader.%s(**options)\nprint(res)", m.CamelName))
	case "cache":
		jsSnippet.WriteString(fmt.Sprintf("await sdk.lowlevel.cache().%s();\nconsole.log(\"Cache wiped\");", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("client.lowlevel.cache.%s()\nprint(\"Cache wiped\")", m.CamelName))
	default:
		jsSnippet.WriteString(fmt.Sprintf("const res = await sdk.lowlevel.%s().%s();\nconsole.log(res);", engine.Name, m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("res = client.lowlevel.%s.%s()\nprint(res)", engine.Name, m.CamelName))
	}

	content.WriteString(forgedocsnippet.RenderSection("code-sample", "Code Sample", forgedocsnippet.Snippets{
		Js: jsSnippet.String(),
		Py: pySnippet.String(),
	}))
	content.WriteString("</article>\n")

	return trokerz.Troke(templateStr, trokerz.Options{
		Ctx:   ctx,
		Begin: "{{",
		End:   "}}",
		Get: func(k string) (string, bool, error) {
			switch strings.TrimSpace(k) {
			case "title":
				return html.EscapeString(title), true, nil
			case "meta_description":
				return html.EscapeString(m.Doc), true, nil
			case "canonical":
				return html.EscapeString(canonical), true, nil
			case "root":
				return "../../", true, nil
			case "sidebar":
				return sidebar, true, nil
			case "id":
				return callPath, true, nil
			case "group":
				return engine.Name, true, nil
			case "name":
				return fmt.Sprintf("%s.%s", engine.Name, m.Name), true, nil
			case "badge":
				return ` <span class="badge badge-lowlevel">LOWLEVEL</span>`, true, nil
			case "summary":
				return html.EscapeString(m.Doc), true, nil
			case "content":
				return content.String(), true, nil
			default:
				return "", false, nil
			}
		},
	})
}

func renderServicePage(ctx context.Context, templateStr string, engine forgesdk.EngineGroupModel, m forgesdk.EngineMethodModel, sidebar string) (string, error) {
	methodId := strings.ToLower(m.Name)
	canonical := forgedocnav.CanonicalUrl(forgedocnav.ServiceHref(engine.Name, methodId))
	title := fmt.Sprintf("%s.%s · Platform Service · %s", engine.Name, m.Name, forgedocnav.SiteName)
	callPath := fmt.Sprintf("client.%s.%s()", engine.Name, m.Name)
	if engine.Name == "auth" {
		callPath = fmt.Sprintf("cli.Auth().%s()", m.Name)
	} else if engine.Name == "tokens" {
		callPath = fmt.Sprintf("cli.Tokens().%s()", m.Name)
	} else if engine.Name == "ingest" {
		callPath = fmt.Sprintf("cli.Ingest().%s()", m.Name)
	}

	var content strings.Builder
	content.WriteString("<article class=\"func-doc\">\n")

	// Overview
	content.WriteString("  <section id=\"overview\">\n    <h2>Overview</h2>\n")
	content.WriteString(fmt.Sprintf("    <p>%s</p>\n", html.EscapeString(m.Doc)))
	content.WriteString("  </section>\n")

	// Parameters Table (if Options exist)
	if m.Options != nil && len(m.Options.Fields) > 0 {
		content.WriteString(fmt.Sprintf("  <section id=\"parameters\">\n    <h2>Parameters (<code>%s</code>)</h2>\n", html.EscapeString(m.Options.Name)))
		var rows []forgedocfields.Row
		for _, f := range m.Options.Fields {
			path := f.JsonName
			if !f.Required {
				path += " (optional)"
			}
			rows = append(rows, forgedocfields.Row{
				Path:    path,
				Type:    f.Type,
				Summary: f.Doc,
			})
		}
		content.WriteString(forgedocfields.RenderTable(rows))
		content.WriteString("  </section>\n")
	}

	// Code Sample Section
	var jsSnippet, pySnippet strings.Builder
	switch engine.Name {
	case "auth":
		jsSnippet.WriteString(fmt.Sprintf("await sdk.auth().%s(...);\n", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("client.auth.%s(...)\n", m.CamelName))
	case "tokens":
		jsSnippet.WriteString(fmt.Sprintf("const token = await sdk.tokens().%s(...);\nconsole.log(token);", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("token = client.tokens.%s(...)\nprint(token)", m.CamelName))
	case "ingest":
		jsSnippet.WriteString(fmt.Sprintf("await sdk.ingest().%s(options);\n", m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("client.ingest.%s(**options)\n", m.CamelName))
	default:
		jsSnippet.WriteString(fmt.Sprintf("await sdk.%s().%s();\n", engine.Name, m.CamelName))
		pySnippet.WriteString(fmt.Sprintf("client.%s.%s()\n", engine.Name, m.CamelName))
	}

	content.WriteString(forgedocsnippet.RenderSection("code-sample", "Code Sample", forgedocsnippet.Snippets{
		Js: jsSnippet.String(),
		Py: pySnippet.String(),
	}))
	content.WriteString("</article>\n")

	return trokerz.Troke(templateStr, trokerz.Options{
		Ctx:   ctx,
		Begin: "{{",
		End:   "}}",
		Get: func(k string) (string, bool, error) {
			switch strings.TrimSpace(k) {
			case "title":
				return html.EscapeString(title), true, nil
			case "meta_description":
				return html.EscapeString(m.Doc), true, nil
			case "canonical":
				return html.EscapeString(canonical), true, nil
			case "root":
				return "../../", true, nil
			case "sidebar":
				return sidebar, true, nil
			case "id":
				return callPath, true, nil
			case "group":
				return engine.Name, true, nil
			case "name":
				return fmt.Sprintf("%s.%s", engine.Name, m.Name), true, nil
			case "badge":
				return "", true, nil
			case "summary":
				return html.EscapeString(m.Doc), true, nil
			case "content":
				return content.String(), true, nil
			default:
				return "", false, nil
			}
		},
	})
}
