package cmdsdkweb

import (
	"context"
	"embed"
	"encoding/json"
	"fmt"
	"html"
	"html/template"
	"io"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	texttemplate "text/template"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/filez"
	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/spf13/cobra"
)

//go:embed docstpl/*.tmpl
var docsTemplatesFS embed.FS

// SdkJson is what docgen.mjs extracts from the handwritten modules.
type SdkJson struct {
	Modules  []SdkModule           `json:"modules"`
	Typedefs map[string]SdkTypedef `json:"typedefs"`
}

type SdkModule struct {
	Id          string      `json:"id"`
	Name        string      `json:"name"`
	CallPath    string      `json:"callPath"`
	Summary     string      `json:"summary"`
	Description string      `json:"description"`
	Methods     []SdkMethod `json:"methods"`
}

type SdkMethod struct {
	Name        string     `json:"name"`
	CallPath    string     `json:"callPath"`
	Summary     string     `json:"summary"`
	Description string     `json:"description"`
	Params      []SdkField `json:"params"`
	ReturnType  string     `json:"returnType"`
	ReturnDoc   string     `json:"returnDoc"`
}

type SdkTypedef struct {
	Name        string     `json:"name"`
	Summary     string     `json:"summary"`
	Description string     `json:"description"`
	Properties  []SdkField `json:"properties"`
}

// SdkField is a method param or a typedef property.
type SdkField struct {
	Name     string `json:"name"`
	Type     string `json:"type"`
	Optional bool   `json:"optional"`
	Doc      string `json:"doc"`
}

// NavItem is a sidebar link. Section pages list the same items as cards.
type NavItem struct {
	Id       string
	Title    string
	Url      string
	Method   string // HTTP method, APIs only
	Summary  string
	SubItems []NavItem
}

// FieldDoc is one row of a request or response table.
type FieldDoc struct {
	Name        string
	Type        string
	Optional    bool
	SummaryHtml template.HTML
	Anchor      string
}

// BasePageData is what the layout needs on every page.
type BasePageData struct {
	Title            string
	Description      string
	MethodId         string // method pages only: highlights it in the nav, loads Try it
	NoTryIt          bool   // method page without a Try it box (see noTryIt)
	BaseRelativePath string
	CurrentSection   string
	NavModules       []NavItem
	NavApis          []NavItem
	NavFunctions     []NavItem
}

type MethodPageData struct {
	BasePageData
	CallPath        string
	Name            string
	SummaryHtml     template.HTML
	DescriptionHtml template.HTML
	HttpMethod      string
	HttpPath        string
	TokenType       string
	RequestFields   []FieldDoc
	ResponseFields  []FieldDoc
	ResponseExample string // JSON; empty when the method returns no object
	ExampleCode     string
	Prev, Next      *NavItem // the methods before and after it in the sidebar
}

type SectionPageData struct {
	BasePageData
	CallPath        string
	SummaryHtml     template.HTML
	DescriptionHtml template.HTML
	Methods         []NavItem
	Typedefs        []SdkTypedef
}

type DocsOptions struct {
	SdkJsonPath  string
	OutDir       string
	BaseUrl      string
	AllowMissing bool
}

func prepareDocsCmd() *cobra.Command {
	var sdk, out, baseUrl string
	var allowMissing bool
	cmd := &cobra.Command{
		Use:   "docs",
		Short: "generate static HTML docs site for sdkweb",
		Args:  cobra.NoArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			ctx := cmd.Context()
			sdk := errorz.Check2(cmd.Flags().GetString("sdk"))
			out := errorz.Check2(cmd.Flags().GetString("out"))
			baseUrl := errorz.Check2(cmd.Flags().GetString("base-url"))
			allowMissing := errorz.Check2(cmd.Flags().GetBool("allow-missing"))

			return RunDocs(ctx, DocsOptions{
				SdkJsonPath:  sdk,
				OutDir:       out,
				BaseUrl:      baseUrl,
				AllowMissing: allowMissing,
			})
		},
	}
	cmd.Flags().StringVar(&sdk, "sdk", "target/sdk.json", "path to sdk.json containing handwritten modules")
	cmd.Flags().StringVar(&out, "out", "target/docs", "output directory for static HTML pages")
	cmd.Flags().StringVar(&baseUrl, "base-url", "https://stack.infinity6.ai", "canonical base URL for documentation links")
	cmd.Flags().BoolVar(&allowMissing, "allow-missing", false, "continue generating even if missing docs are found")
	return cmd
}

func RunDocs(ctx context.Context, opts DocsOptions) error {
	schemaParser := forgejsschema.NewSdk()
	apis := apispecz.New(schemaParser).ParseApis(ctx, apicollectionz.Apis()).Apis
	funcs := moldsdkfunc.New(schemaParser).ParseSdkFuncs(ctx, apicollectionz.Funcs()).SdkFuncs

	var sdkData SdkJson
	if opts.SdkJsonPath != "" && filez.FileExists(opts.SdkJsonPath) {
		b, err := os.ReadFile(opts.SdkJsonPath)
		if err != nil {
			return fmt.Errorf("failed to read sdk.json: %w", err)
		}
		if err := json.Unmarshal(b, &sdkData); err != nil {
			return fmt.Errorf("failed to parse sdk.json: %w", err)
		}
	}

	if missing := MissingDocs(apis, funcs, sdkData); len(missing) > 0 {
		for _, m := range missing {
			fmt.Fprintln(os.Stderr, m)
		}
		if !opts.AllowMissing {
			return fmt.Errorf("doc check failed with %d missing doc(s)", len(missing))
		}
	}

	return newSiteGenerator(opts, apis, funcs, sdkData).Generate()
}

// MissingDocs lists every API, SdkFunc and leaf field with an empty summary,
// and every handwritten method, param and typedef property with no doc.
func MissingDocs(apis []*apispecz.Api, funcs []*moldsdkfunc.SdkFunc, sdk SdkJson) []string {
	var missing []string
	need := func(doc string, what string) {
		if strings.TrimSpace(doc) == "" {
			missing = append(missing, what+": missing doc")
		}
	}
	check := func(id string, desc string, tdfs typeastz.Typedefs, req, resp []fieldGroup) {
		need(desc, id)
		for side, groups := range map[string][]fieldGroup{"": req, "response ": resp} {
			for _, f := range walkFields(tdfs, groups) {
				if f.leaf {
					need(f.Summary, id+": "+side+f.name)
				}
			}
		}
	}
	for _, api := range apis {
		req, resp := apiGroups(api)
		check(api.Spec.Id, schemamold.DescSummary(api.Spec.Desc), api.Typedefs, req, resp)
	}
	for _, fn := range funcs {
		req, resp := funcGroups(fn)
		check(fn.Spec.Id, schemamold.DescSummary(fn.Spec.Desc), fn.Typedefs, req, resp)
	}
	for _, mod := range sdk.Modules {
		for _, m := range mod.Methods {
			need(m.Summary, m.CallPath)
			for _, p := range m.Params {
				need(p.Doc, m.CallPath+" param "+p.Name)
			}
		}
	}
	for _, td := range sdk.Typedefs {
		for _, p := range td.Properties {
			need(p.Doc, td.Name+"."+p.Name)
		}
	}
	sort.Strings(missing)
	return missing
}

// fieldGroup is one top-level part of a request or response (params,
// payload, ...) and the typedef that describes it.
type fieldGroup struct {
	prefix string
	td     typeastz.Typedef
}

func (fg fieldGroup) typeName() string {
	if fg.td.Head == nil {
		return ""
	}
	return fg.td.Head.Typ
}

func apiGroups(api *apispecz.Api) (req, resp []fieldGroup) {
	return []fieldGroup{
			{"params", api.Req.Params},
			{"query", api.Req.Query},
			{"headers", api.Req.Headers},
			{"payload", api.Req.Payload},
		}, []fieldGroup{
			{"payload", api.Resp.Payload},
			{"headers", api.Resp.Headers},
		}
}

func funcGroups(fn *moldsdkfunc.SdkFunc) (req, resp []fieldGroup) {
	return []fieldGroup{
			{"input", fn.Req.Input},
			{"partitions", fn.Req.Partitions},
		}, []fieldGroup{
			{"output", fn.Resp.Output},
		}
}

func findTypedef(tdfs typeastz.Typedefs, name string) *typeastz.Typedef {
	for _, td := range tdfs.All() {
		if td != nil && td.Head != nil && td.Head.Name == name {
			return td
		}
	}
	return nil
}

// recordOf is the typedef of a record type (or of the elements of an array
// of records), or nil.
func recordOf(tdfs typeastz.Typedefs, typ string) *typeastz.Typedef {
	typ = strings.TrimSuffix(typ, "?")
	if strings.HasPrefix(typ, "Array<") && strings.HasSuffix(typ, ">") {
		typ = typ[len("Array<") : len(typ)-1]
	}
	if td := findTypedef(tdfs, typ); td != nil && td.Properties != nil && len(td.Properties.All()) > 0 {
		return td
	}
	return nil
}

// field is one dotted field of a request or response. A field whose type
// is a record is not a leaf: its properties follow it, one level deep.
type field struct {
	typeastz.Tuple
	name string
	leaf bool
}

func walkFields(tdfs typeastz.Typedefs, groups []fieldGroup) []field {
	var fields []field
	for _, fg := range groups {
		td := findTypedef(tdfs, fg.typeName())
		if td == nil || td.Properties == nil {
			continue
		}
		for _, p := range td.Properties.All() {
			name := fg.prefix + "." + p.Name
			nested := recordOf(tdfs, p.Typ)
			fields = append(fields, field{p, name, nested == nil})
			if nested != nil {
				for _, np := range nested.Properties.All() {
					fields = append(fields, field{np, name + "." + np.Name, true})
				}
			}
		}
	}
	return fields
}

// fieldDocs are the table rows of the groups. anchorPrefix keeps request
// and response anchors apart on the same page.
func fieldDocs(tdfs typeastz.Typedefs, groups []fieldGroup, anchorPrefix string) []FieldDoc {
	var docs []FieldDoc
	for _, f := range walkFields(tdfs, groups) {
		docs = append(docs, FieldDoc{
			Name:        f.name,
			Type:        strings.TrimSuffix(f.Typ, "?"),
			Optional:    strings.HasSuffix(f.Typ, "?"),
			SummaryHtml: markdown(f.Summary),
			Anchor:      anchorPrefix + strings.ReplaceAll(f.name, ".", "-"),
		})
	}
	return docs
}

type siteGenerator struct {
	opts     DocsOptions
	apis     []*apispecz.Api
	sdkFuncs []*moldsdkfunc.SdkFunc
	sdkData  SdkJson

	navModules   []NavItem
	navApis      []NavItem
	navFunctions []NavItem

	sitemapUrls []string
	search      []searchEntry
}

func newSiteGenerator(opts DocsOptions, apis []*apispecz.Api, funcs []*moldsdkfunc.SdkFunc, sdk SdkJson) *siteGenerator {
	g := &siteGenerator{opts: opts, apis: apis, sdkFuncs: funcs, sdkData: sdk}

	for _, mod := range sdk.Modules {
		item := NavItem{Id: mod.Id, Title: mod.Name, Url: mod.Id + ".html", Summary: plainText(mod.Summary)}
		for _, m := range mod.Methods {
			item.SubItems = append(item.SubItems, NavItem{
				Id:      moduleMethodId(mod, m),
				Title:   m.Name,
				Url:     moduleMethodSlug(mod, m),
				Summary: plainText(m.Summary),
			})
		}
		g.navModules = append(g.navModules, item)
	}
	g.navModules = append(g.navModules, NavItem{
		Id:      "types",
		Title:   "Types & Helpers",
		Url:     "types.html",
		Summary: "Types, constants (Grants, bitmapz), and response envelopes (Resp).",
	})

	for _, api := range apis {
		g.navApis = append(g.navApis, NavItem{
			Id:      api.Spec.Id,
			Title:   apiFuncName(api.Spec.CamelId),
			Url:     "apis/" + api.Spec.Id + ".html",
			Method:  api.Spec.Method,
			Summary: plainText(schemamold.DescSummary(api.Spec.Desc)),
		})
	}

	for _, fn := range funcs {
		g.navFunctions = append(g.navFunctions, NavItem{
			Id:      fn.Spec.Id,
			Title:   sdkFuncName(fn.Spec.CamelId, fn.Spec.Version),
			Url:     "functions/" + fn.Spec.Id + ".html",
			Summary: plainText(schemamold.DescSummary(fn.Spec.Desc)),
		})
	}
	return g
}

// noTryIt are the module methods whose example is shown as plain code,
// without a Try it box to run it: ingest.upload needs a file from the
// user's disk, which the example cannot give.
var noTryIt = map[string]bool{"ingest-upload": true}

func moduleMethodId(mod SdkModule, m SdkMethod) string { return mod.Id + "-" + m.Name }

func moduleMethodSlug(mod SdkModule, m SdkMethod) string {
	return mod.Id + "-" + camelz.P(m.Name).QL() + ".html"
}

// page fills the fields every page has.
func (g *siteGenerator) page(title, description, section, baseRelativePath string) BasePageData {
	return BasePageData{
		Title:            title,
		Description:      description,
		BaseRelativePath: baseRelativePath,
		CurrentSection:   section,
		NavModules:       g.navModules,
		NavApis:          g.navApis,
		NavFunctions:     g.navFunctions,
	}
}

// plainText is doc Markdown for places that show plain text (nav, cards):
// `code` and {@link X} become their text.
func plainText(s string) string {
	s = reJsDocLink.ReplaceAllString(s, "$1")
	return strings.ReplaceAll(s, "`", "")
}

// linkTo is the page of a {@link Target} or {@link Class#method}.
func linkTo(target string) string {
	if class, method, ok := strings.Cut(target, "#"); ok {
		return strings.ToLower(class) + "-" + camelz.P(method).QL() + ".html"
	}
	return strings.ToLower(target) + ".html"
}

func markdown(s string) template.HTML {
	return template.HTML(RenderMarkdown(s, linkTo))
}

func (g *siteGenerator) layoutTemplate(content string) *template.Template {
	return template.Must(template.New("").
		Funcs(template.FuncMap{"lower": strings.ToLower, "typeLink": g.typeLink, "icon": icon, "navIcon": navIcon, "markdown": markdown}).
		ParseFS(docsTemplatesFS, "docstpl/layout.html.tmpl", "docstpl/"+content))
}

var reTypeIdent = regexp.MustCompile(`[A-Za-z_$][A-Za-z0-9_$]*`)

// typeLink renders a type like Promise<FileRef | null> with each SDK typedef
// linked to its block on the types page. typesPage is the types page URL,
// opened in a new tab; empty means the page is the types page itself.
func (g *siteGenerator) typeLink(typ, typesPage string) template.HTML {
	var b strings.Builder
	last := 0
	for _, m := range reTypeIdent.FindAllStringIndex(typ, -1) {
		b.WriteString(html.EscapeString(typ[last:m[0]]))
		name := typ[m[0]:m[1]]
		if _, ok := g.sdkData.Typedefs[name]; !ok {
			b.WriteString(html.EscapeString(name))
		} else if typesPage == "" {
			fmt.Fprintf(&b, `<a class="type-link" href="#type-%s">%s</a>`, name, name)
		} else {
			fmt.Fprintf(&b, `<a class="type-link" href="%s#type-%s" target="_blank" rel="noopener">%s</a>`, html.EscapeString(typesPage), name, name)
		}
		last = m[1]
	}
	b.WriteString(html.EscapeString(typ[last:]))
	return template.HTML(b.String())
}

// write renders the template into the out dir.
func (g *siteGenerator) write(slug string, tmpl interface {
	ExecuteTemplate(w io.Writer, name string, data any) error
}, name string, data any) error {
	f, err := os.Create(filepath.Join(g.opts.OutDir, slug))
	if err != nil {
		return fmt.Errorf("failed to create %s: %w", slug, err)
	}
	defer f.Close()
	if err := tmpl.ExecuteTemplate(f, name, data); err != nil {
		return fmt.Errorf("failed to render %s: %w", slug, err)
	}
	return nil
}

// writePage writes a page of the site and lists it in the sitemap.
func (g *siteGenerator) writePage(slug string, tmpl *template.Template, data any) error {
	g.sitemapUrls = append(g.sitemapUrls, slug)
	return g.write(slug, tmpl, "layout", data)
}

func (g *siteGenerator) Generate() error {
	for _, dir := range []string{"", "apis", "functions"} {
		if err := os.MkdirAll(filepath.Join(g.opts.OutDir, dir), os.ModePerm); err != nil {
			return err
		}
	}

	home := g.page("i6 Web SDK Reference", "Interactive API reference and documentation for the i6 Web SDK.", "", "")
	if err := g.writePage("index.html", g.layoutTemplate("index.html.tmpl"), home); err != nil {
		return err
	}
	if err := g.writeSections(g.layoutTemplate("section.html.tmpl")); err != nil {
		return err
	}
	if err := g.writeMethods(g.layoutTemplate("method.html.tmpl")); err != nil {
		return err
	}
	if err := g.writeSearchIndex(); err != nil {
		return err
	}
	for _, name := range []string{"callback.html", "404.html"} {
		tmpl := template.Must(template.ParseFS(docsTemplatesFS, "docstpl/"+name+".tmpl"))
		if err := g.write(name, tmpl, name+".tmpl", map[string]any{"Root": g.rootPath()}); err != nil {
			return err
		}
	}
	if err := g.writeSitemap(); err != nil {
		return err
	}
	if err := g.copyAssets(); err != nil {
		return err
	}
	return writeTypesJson(filepath.Join("dist", "types"), filepath.Join(g.opts.OutDir, "types.json"))
}

func (g *siteGenerator) writeSections(tmpl *template.Template) error {
	if err := g.writePage("apis.html", tmpl, SectionPageData{
		BasePageData: g.page("API Reference", "Direct JSON APIs for Infinity6 platform services.", "apis", ""),
		CallPath:     "sdk.apis()",
		SummaryHtml:  "<p>Direct JSON APIs for Infinity6 platform services.</p>",
		Methods:      g.navApis,
	}); err != nil {
		return err
	}

	if len(g.navFunctions) > 0 {
		if err := g.writePage("functions.html", tmpl, SectionPageData{
			BasePageData: g.page("Functions Reference", "Client-side product routines and domain queries.", "functions", ""),
			CallPath:     "sdk.funcs()",
			SummaryHtml:  "<p>Client-side product routines and domain queries.</p>",
			Methods:      g.navFunctions,
		}); err != nil {
			return err
		}
	}

	for i, mod := range g.sdkData.Modules {
		if err := g.writePage(mod.Id+".html", tmpl, SectionPageData{
			BasePageData:    g.page(mod.Name+" Reference", mod.Summary, mod.Id, ""),
			CallPath:        mod.CallPath,
			SummaryHtml:     markdown(mod.Summary),
			DescriptionHtml: markdown(mod.Description),
			Methods:         g.navModules[i].SubItems,
		}); err != nil {
			return err
		}
	}

	var typedefs []SdkTypedef
	for _, t := range g.sdkData.Typedefs {
		typedefs = append(typedefs, t)
	}
	sort.Slice(typedefs, func(i, j int) bool { return typedefs[i].Name < typedefs[j].Name })

	for _, mod := range g.navModules {
		g.search = append(g.search, searchEntry{Title: mod.Title, Kind: "Module", Url: mod.Url, Text: mod.Summary})
	}
	for _, t := range typedefs {
		url := "types.html#type-" + t.Name
		g.search = append(g.search, searchEntry{Title: t.Name, Kind: "Type", Url: url, Text: plainText(t.Summary)})
		for _, p := range t.Properties {
			g.search = append(g.search, searchEntry{Title: p.Name, Kind: "Field", Url: url, Context: t.Name, Text: plainText(p.Doc)})
		}
	}

	return g.writePage("types.html", tmpl, SectionPageData{
		BasePageData: g.page("Types & Helpers Reference", "Reference for shared SDK types, constants, and envelopes.", "types", ""),
		CallPath:     "I6Sdk.Resp / I6Sdk.Grants",
		SummaryHtml:  "<p>Catalog of shared types, configuration options, and permission bitmasks.</p>",
		Typedefs:     typedefs,
	})
}

func (g *siteGenerator) writeMethods(tmpl *template.Template) error {
	for i, api := range g.apis {
		callPath := "sdk.apis()." + apiFuncName(api.Spec.CamelId)
		name := schemamold.DescName(api.Spec.Desc)
		summary := schemamold.DescSummary(api.Spec.Desc)
		req, resp := apiGroups(api)
		d := MethodPageData{
			BasePageData:   g.page(name+" ("+callPath+")", summary, "apis", "../"),
			CallPath:       callPath,
			Name:           name,
			SummaryHtml:    markdown(summary),
			HttpMethod:     api.Spec.Method,
			HttpPath:       api.Spec.Path,
			TokenType:      apiTokenType(api),
			RequestFields:  fieldDocs(api.Typedefs, req, "field-"),
			ResponseFields: fieldDocs(api.Typedefs, resp, "resp-"),
			ExampleCode:    sampleExampleCode(callPath, apiSample(api)),
		}
		if api.Resp.Payload.Head != nil {
			d.ResponseExample = jsonExample(forgesample.SampleFromTuple(*api.Resp.Payload.Head, forgesample.IndexTypedefs(&api.Typedefs), map[string]bool{}))
		}
		d.MethodId = api.Spec.Id
		d.Prev, d.Next = neighbors(g.navApis, i)
		g.addMethodSearch("API", g.navApis[i], name, d)
		if err := g.writePage("apis/"+api.Spec.Id+".html", tmpl, d); err != nil {
			return err
		}
	}

	for i, fn := range g.sdkFuncs {
		callPath := "sdk.funcs()." + sdkFuncName(fn.Spec.CamelId, fn.Spec.Version)
		name := schemamold.DescName(fn.Spec.Desc)
		summary := schemamold.DescSummary(fn.Spec.Desc)
		req, resp := funcGroups(fn)
		d := MethodPageData{
			BasePageData:   g.page(name+" ("+callPath+")", summary, "functions", "../"),
			CallPath:       callPath,
			Name:           name,
			SummaryHtml:    markdown(summary),
			RequestFields:  fieldDocs(fn.Typedefs, req, "field-"),
			ResponseFields: fieldDocs(fn.Typedefs, resp, "resp-"),
			ExampleCode:    sampleExampleCode(callPath, funcSample(fn)),
		}
		if fn.Resp.Output.Head != nil {
			d.ResponseExample = jsonExample(forgesample.SampleFromTuple(*fn.Resp.Output.Head, forgesample.IndexTypedefs(&fn.Typedefs), map[string]bool{}))
		}
		d.MethodId = fn.Spec.Id
		d.Prev, d.Next = neighbors(g.navFunctions, i)
		g.addMethodSearch("Function", g.navFunctions[i], name, d)
		if err := g.writePage("functions/"+fn.Spec.Id+".html", tmpl, d); err != nil {
			return err
		}
	}

	for mi, mod := range g.sdkData.Modules {
		for j, m := range mod.Methods {
			d := MethodPageData{
				BasePageData:    g.page(m.Name+" ("+m.CallPath+")", m.Summary, mod.Id, ""),
				CallPath:        m.CallPath,
				Name:            m.Name,
				SummaryHtml:     markdown(m.Summary),
				DescriptionHtml: markdown(m.Description),
				RequestFields:   g.paramDocs(m),
				ExampleCode:     g.handwrittenExampleCode(m),
			}
			if m.ReturnType != "" && m.ReturnType != "void" {
				d.ResponseFields = []FieldDoc{{Name: "return", Type: m.ReturnType, SummaryHtml: markdown(m.ReturnDoc), Anchor: "return-val"}}
				d.ResponseExample = jsonExample(g.sdkTypeSample(m.ReturnType, 0))
			}
			d.MethodId = moduleMethodId(mod, m)
			d.NoTryIt = noTryIt[d.MethodId]
			d.Prev, d.Next = neighbors(g.navModules[mi].SubItems, j)
			g.addMethodSearch("Method", g.navModules[mi].SubItems[j], m.CallPath, d)
			if err := g.writePage(moduleMethodSlug(mod, m), tmpl, d); err != nil {
				return err
			}
		}
	}

	return nil
}

// paramDocs are the params of a handwritten method; a param whose type is
// a typedef is followed by its properties.
func (g *siteGenerator) paramDocs(m SdkMethod) []FieldDoc {
	var docs []FieldDoc
	for _, p := range m.Params {
		docs = append(docs, FieldDoc{Name: p.Name, Type: p.Type, Optional: p.Optional, SummaryHtml: markdown(p.Doc), Anchor: "param-" + p.Name})
		for _, prop := range g.sdkData.Typedefs[p.Type].Properties {
			docs = append(docs, FieldDoc{
				Name:        p.Name + "." + prop.Name,
				Type:        prop.Type,
				Optional:    prop.Optional,
				SummaryHtml: markdown(prop.Doc),
				Anchor:      "field-" + p.Name + "-" + prop.Name,
			})
		}
	}
	return docs
}

// rootPath is the path of the docs root on the host, from the base URL
// ("/" for https://stack.infinity6.ai). The 404 page is served at any
// missing path, so it links its assets from there.
func (g *siteGenerator) rootPath() string {
	u, err := url.Parse(g.opts.BaseUrl)
	if err != nil {
		return "/"
	}
	return strings.TrimRight(u.Path, "/") + "/"
}

func (g *siteGenerator) writeSitemap() error {
	var urls []string
	sort.Strings(g.sitemapUrls)
	for _, u := range g.sitemapUrls {
		urls = append(urls, strings.TrimRight(g.opts.BaseUrl, "/")+"/"+u)
	}
	tmpl := texttemplate.Must(texttemplate.ParseFS(docsTemplatesFS, "docstpl/sitemap.xml.tmpl"))
	return g.write("sitemap.xml", tmpl, "sitemap.xml.tmpl", map[string]any{"Urls": urls})
}

// copyAssets copies the page JS/CSS/images (favicon included) and the SDK bundle
// next to the pages. A missing source is skipped (the unit tests run without
// a build).
func (g *siteGenerator) copyAssets() error {
	files, _ := filepath.Glob(filepath.Join("src", "site", "docs", "*"))
	files = append(files, filepath.Join("dist", "bundle", "i6sdkweb.min.js"))
	for _, src := range files {
		b, err := os.ReadFile(src)
		if os.IsNotExist(err) {
			continue
		}
		if err != nil {
			return err
		}
		if err := os.WriteFile(filepath.Join(g.opts.OutDir, filepath.Base(src)), b, 0o644); err != nil {
			return err
		}
	}
	return nil
}

// writeTypesJson writes every .d.ts under typesDir as {relative path: content},
// for the editor autocomplete. Nothing is written if typesDir is missing.
func writeTypesJson(typesDir, outPath string) error {
	if info, err := os.Stat(typesDir); err != nil || !info.IsDir() {
		return nil
	}
	files := map[string]string{}
	err := filepath.WalkDir(typesDir, func(path string, d os.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(path, ".d.ts") {
			return err
		}
		content, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(typesDir, path)
		if err != nil {
			return err
		}
		files[filepath.ToSlash(rel)] = string(content)
		return nil
	})
	if err != nil {
		return fmt.Errorf("failed to read %s: %w", typesDir, err)
	}
	b, err := json.Marshal(files)
	if err != nil {
		return fmt.Errorf("failed to marshal types.json: %w", err)
	}
	return os.WriteFile(outPath, b, 0o644)
}

// exampleProp is one property of a type, for building example values.
type exampleProp struct {
	name string
	typ  string
}

// exampleTypes finds a type by name: its properties if it is a record, or
// the type it stands for if it is an alias.
type exampleTypes func(name string) (props []exampleProp, alias string, ok bool)

func (g *siteGenerator) sdkExampleTypes(name string) ([]exampleProp, string, bool) {
	td, ok := g.sdkData.Typedefs[name]
	if !ok || len(td.Properties) == 0 {
		return nil, "", false
	}
	var props []exampleProp
	for _, p := range td.Properties {
		typ := p.Type
		if p.Optional {
			typ += "?"
		}
		props = append(props, exampleProp{name: p.Name, typ: typ})
	}
	return props, "", true
}

// exampleValue is a placeholder of type t that type checks: "" for strings,
// 0 for numbers, and records filled in property by property.
func exampleValue(t string, types exampleTypes, indent string, depth int) string {
	t = strings.TrimSpace(strings.TrimSuffix(t, "?"))
	if !strings.HasPrefix(t, "{") {
		switch {
		case strings.Contains(t, "=> Promise<"):
			return "async () => {}"
		case strings.Contains(t, "=>") || strings.Contains(t, "Function"):
			return "() => {}"
		}
	}
	if i := strings.Index(t, "|"); i >= 0 {
		t = strings.TrimSpace(t[:i])
	}
	switch {
	case t == "string":
		return `""`
	case t == "number":
		return "0"
	case t == "boolean":
		return "false"
	case t == "any" || t == "unknown":
		return "{}"
	case strings.HasPrefix(t, `"`) || (t != "" && strings.ContainsRune("0123456789-", rune(t[0]))):
		return t // a literal
	case strings.HasPrefix(t, "Array<") || strings.HasSuffix(t, "[]"):
		return "[]"
	case strings.HasPrefix(t, "Record<") || strings.HasPrefix(t, "{"):
		return "{}"
	case t == "File":
		return `new File([], "file.txt")`
	}
	props, alias, ok := types(t)
	if !ok || depth > 3 {
		return "{}"
	}
	if alias != "" {
		return exampleValue(alias, types, indent, depth+1)
	}
	return exampleObject(props, types, indent, depth+1)
}

func exampleObject(props []exampleProp, types exampleTypes, indent string, depth int) string {
	var sb strings.Builder
	for _, p := range props {
		if strings.HasSuffix(p.typ, "?") {
			continue // optional: listed in the field table, left out of the example
		}
		fmt.Fprintf(&sb, "%s  %s: %s,\n", indent, p.name, exampleValue(p.typ, types, indent+"  ", depth))
	}
	if sb.Len() == 0 {
		return "{}"
	}
	return "{\n" + sb.String() + indent + "}"
}

// exampleCall is the code of a Try it box. The result is kept in a const
// before it is returned: the editor does not type check what follows a
// top-level return.
func exampleCall(callPath string, args ...string) string {
	return fmt.Sprintf("const result = await %s(%s)\nreturn result", callPath, strings.Join(args, ", "))
}

// apiSample is the sample request of an API, built like
// forgesample.SampleFromApi does, from the API already parsed here.
func apiSample(api *apispecz.Api) map[string]any {
	tdfs := forgesample.IndexTypedefs(&api.Typedefs)
	visited := map[string]bool{}
	out := map[string]any{}
	for name, head := range map[string]*typeastz.Tuple{
		"params":  api.Req.Params.Head,
		"query":   api.Req.Query.Head,
		"headers": api.Req.Headers.Head,
		"payload": api.Req.Payload.Head,
	} {
		if head != nil {
			out[name] = forgesample.SampleFromTuple(*head, tdfs, visited)
		}
	}
	return out
}

// funcSample is the sample request of an SdkFunc, built like
// forgesample.SampleFromFunc does, from the SdkFunc already parsed here.
func funcSample(fn *moldsdkfunc.SdkFunc) map[string]any {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := map[string]bool{}
	out := map[string]any{}
	for name, head := range map[string]*typeastz.Tuple{
		"input":      fn.Req.Input.Head,
		"partitions": fn.Req.Partitions.Head,
	} {
		if head != nil {
			out[name] = forgesample.SampleFromTuple(*head, tdfs, visited)
		}
	}
	return out
}

// jsonExample is a response sample as indented JSON; empty unless the sample
// is an object or a list (a lone "" or 0 tells the reader nothing).
func jsonExample(sample any) string {
	switch sample.(type) {
	case map[string]any, []any:
	default:
		return ""
	}
	b, err := json.MarshalIndent(sample, "", "  ")
	if err != nil {
		return ""
	}
	return string(b)
}

// sdkTypeSample is a sample value of a handwritten module type, like
// forgesample does for the forge types: Promise<T> and "T | null" are T.
// Functions, and objects left with no property, are nil: left out.
func (g *siteGenerator) sdkTypeSample(typ string, depth int) any {
	typ = strings.TrimSpace(typ)
	if strings.HasPrefix(typ, "Promise<") && strings.HasSuffix(typ, ">") {
		typ = typ[len("Promise<") : len(typ)-1]
	}
	if strings.Contains(typ, "=>") && !strings.Contains(typ, "|") {
		return nil
	}
	for _, part := range strings.Split(typ, "|") {
		if part = strings.TrimSpace(part); part != "null" && part != "undefined" {
			typ = part
			break
		}
	}
	switch {
	case strings.Contains(typ, "=>") || typ == "Function":
		return nil
	case typ == "string":
		return ""
	case typ == "number":
		return 0
	case typ == "boolean":
		return false
	case strings.HasPrefix(typ, "Array<") && strings.HasSuffix(typ, ">"):
		return []any{g.sdkTypeSample(typ[len("Array<"):len(typ)-1], depth+1)}
	case strings.HasSuffix(typ, "[]"):
		return []any{g.sdkTypeSample(strings.TrimSuffix(typ, "[]"), depth+1)}
	case strings.HasPrefix(typ, "Record<"):
		return map[string]any{"key": ""}
	}
	td, ok := g.sdkData.Typedefs[typ]
	if !ok {
		return ""
	}
	if len(td.Properties) == 0 || depth > 3 {
		return nil // a function type (Fetcher, ...) or too deep
	}
	m := map[string]any{}
	for _, p := range td.Properties {
		if v := g.sdkTypeSample(p.Type, depth+1); v != nil {
			m[p.Name] = v
		}
	}
	if len(m) == 0 {
		return nil
	}
	return m
}

// neighbors are the items before and after items[i], nil at the ends.
func neighbors(items []NavItem, i int) (prev, next *NavItem) {
	if i > 0 {
		prev = &items[i-1]
	}
	if i+1 < len(items) {
		next = &items[i+1]
	}
	return prev, next
}

// jsCode is code put in an example as is, not as a JSON value.
type jsCode string

// sampleExampleCode calls an API or SdkFunc with its request sample. An
// authorization header gets the user's token (the SDK adds it only for APIs
// labeled with token_types).
func sampleExampleCode(callPath string, sample any) string {
	if req, ok := sample.(map[string]any); ok {
		if headers, ok := req["headers"].(map[string]any); ok {
			for k := range headers {
				if strings.EqualFold(k, "authorization") {
					headers[k] = jsCode(`"Bearer " + (await sdk.auth().getValidAccessToken())`)
				}
			}
		}
	}
	return exampleCall(callPath, jsLiteral(sample, ""))
}

// sampleGroupOrder is the order of the request groups, as in the field
// tables; other keys are sorted.
var sampleGroupOrder = map[string]int{"params": 1, "query": 2, "headers": 3, "payload": 4, "input": 5, "partitions": 6}

var reJsIdent = regexp.MustCompile(`^[A-Za-z_$][A-Za-z0-9_$]*$`)

// jsLiteral writes a sample as a JS literal, in the style of exampleObject.
func jsLiteral(v any, indent string) string {
	switch v := v.(type) {
	case nil:
		return "{}"
	case jsCode:
		return string(v)
	case map[string]any:
		if len(v) == 0 {
			return "{}"
		}
		keys := make([]string, 0, len(v))
		for k := range v {
			keys = append(keys, k)
		}
		sort.Slice(keys, func(i, j int) bool {
			oi, oj := sampleGroupOrder[keys[i]], sampleGroupOrder[keys[j]]
			if oi != oj && oi != 0 && oj != 0 {
				return oi < oj
			}
			return keys[i] < keys[j]
		})
		var sb strings.Builder
		for _, k := range keys {
			name := k
			if !reJsIdent.MatchString(k) {
				name = jsonString(k)
			}
			fmt.Fprintf(&sb, "%s  %s: %s,\n", indent, name, jsLiteral(v[k], indent+"  "))
		}
		return "{\n" + sb.String() + indent + "}"
	case []any:
		if len(v) == 0 {
			return "[]"
		}
		var sb strings.Builder
		for _, e := range v {
			fmt.Fprintf(&sb, "%s  %s,\n", indent, jsLiteral(e, indent+"  "))
		}
		return "[\n" + sb.String() + indent + "]"
	case []string:
		items := make([]any, len(v))
		for i, e := range v {
			items[i] = e
		}
		return jsLiteral(items, indent)
	default:
		return jsonString(v)
	}
}

func jsonString(v any) string {
	b, err := json.Marshal(v)
	if err != nil {
		return "null"
	}
	return string(b)
}

// handwrittenExampleCode passes the required params, in order.
func (g *siteGenerator) handwrittenExampleCode(m SdkMethod) string {
	var args []string
	for _, p := range m.Params {
		if p.Optional {
			break
		}
		args = append(args, exampleValue(p.Type, g.sdkExampleTypes, "", 0))
	}
	return exampleCall(m.CallPath, args...)
}

func apiFuncName(apiCamelId string) string {
	name := strings.TrimPrefix(apiCamelId, "api")
	if name == "" {
		return name
	}
	return strings.ToLower(name[:1]) + name[1:]
}

func sdkFuncName(funcCamelId, version string) string {
	name := strings.TrimPrefix(funcCamelId, "sdkFunc")
	if name == "" {
		return name
	}
	name = strings.ToLower(name[:1]) + name[1:]
	if version != "" {
		name += camelz.P(version).P()
	}
	return name
}

func apiTokenType(api *apispecz.Api) string {
	if api.Spec.Desc == nil || api.Spec.Desc.Labels == nil {
		return ""
	}
	return api.Spec.Desc.Labels["token_types"]
}
