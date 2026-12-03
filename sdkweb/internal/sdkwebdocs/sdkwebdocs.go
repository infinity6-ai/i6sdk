package sdkwebdocs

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
	"unicode"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdts"
)

//go:embed docstpl/*.tmpl
var docsTemplatesFS embed.FS

// NavItem is a sidebar link. Section pages list the same items as cards.
type NavItem struct {
	Id       string
	Title    string
	Call     string // the call it documents: sdk.apis().dataset().createStore
	Url      string
	Method   string // HTTP method, APIs only
	Summary  string
	Icon     string // sidebar icon, groups only
	Count    int    // number of methods, groups only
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
	NavApis          []NavItem // the API groups, their methods in SubItems
	NavFunctions     []NavItem // the function groups, their methods in SubItems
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
	Groups          []NavItem // overview pages: the groups, then their methods
	Typedefs        []sdkwebdts.Typedef
}

type Options struct {
	DtsPath      string // the .d.ts files of the SDK (dist/types)
	SrcPath      string // their JS source (src/main), for the typedef docs tsc leaves out
	OutDir       string
	BaseUrl      string
	AllowMissing bool
}

// Run builds the docs site into opts.OutDir.
func Run(ctx context.Context, opts Options) error {
	schemaParser := forgejsschema.NewSdk()
	apis := apispecz.New(schemaParser).ParseApis(ctx, apicollectionz.Apis()).Apis
	funcs := moldsdkfunc.New(schemaParser).ParseSdkFuncs(ctx, apicollectionz.Funcs()).SdkFuncs

	sdkData, err := sdkwebdts.Read(opts.DtsPath, opts.SrcPath)
	if err != nil {
		return fmt.Errorf("failed to read the SDK docs: %w", err)
	}

	if missing := MissingDocs(apis, funcs, sdkData); len(missing) > 0 {
		for _, m := range missing {
			fmt.Fprintln(os.Stderr, m)
		}
		if !opts.AllowMissing {
			return fmt.Errorf("doc check failed with %d missing doc(s)", len(missing))
		}
	}

	g, err := newSiteGenerator(opts, apis, funcs, sdkData)
	if err != nil {
		return err
	}
	return g.Generate()
}

// MissingDocs lists every API, SdkFunc, group and leaf field with an empty
// summary, and every handwritten method, param and typedef property with no
// doc.
func MissingDocs(apis []*apispecz.Api, funcs []*moldsdkfunc.SdkFunc, sdk sdkwebdts.Sdk) []string {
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
	seenGroup := map[string]bool{}
	needGroup := func(call string, info groupInfo) {
		if !seenGroup[call] {
			seenGroup[call] = true
			need(info.Summary, call)
		}
	}
	for _, api := range apis {
		req, resp := apiGroups(api)
		check(api.Spec.Id, schemamold.DescSummary(api.Spec.Desc), api.Typedefs, req, resp)
		if id := apicollectionz.ApiGroup(api.Spec.Id); id != "" {
			needGroup("sdk.apis()."+id+"()", apiGroupInfos[id])
		}
	}
	for _, fn := range funcs {
		req, resp := funcGroups(fn)
		check(fn.Spec.Id, schemamold.DescSummary(fn.Spec.Desc), fn.Typedefs, req, resp)
		if id := apicollectionz.FuncGroup(fn.Spec.Id); id != "" {
			needGroup("sdk.funcs()."+id+"()", funcGroupInfos[id])
		}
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
func (g *siteGenerator) fieldDocs(tdfs typeastz.Typedefs, groups []fieldGroup, anchorPrefix, base string) []FieldDoc {
	var docs []FieldDoc
	for _, f := range walkFields(tdfs, groups) {
		docs = append(docs, FieldDoc{
			Name:        f.name,
			Type:        strings.TrimSuffix(f.Typ, "?"),
			Optional:    strings.HasSuffix(f.Typ, "?"),
			SummaryHtml: g.markdown(f.Summary, base),
			Anchor:      anchorPrefix + strings.ReplaceAll(f.name, ".", "-"),
		})
	}
	return docs
}

type siteGenerator struct {
	opts     Options
	apis     []*apispecz.Api
	sdkFuncs []*moldsdkfunc.SdkFunc
	sdkData  sdkwebdts.Sdk

	navModules   []NavItem
	navApis      []NavItem // groups
	navFunctions []NavItem // groups

	sitemapUrls []string
	search      []searchEntry
}

func newSiteGenerator(opts Options, apis []*apispecz.Api, funcs []*moldsdkfunc.SdkFunc, sdk sdkwebdts.Sdk) (*siteGenerator, error) {
	g := &siteGenerator{opts: opts, apis: apis, sdkFuncs: funcs, sdkData: sdk}

	for _, mod := range sdk.Modules {
		item := NavItem{Id: mod.Id, Title: mod.Name, Url: mod.Id + ".html", Summary: plainText(mod.Summary)}
		for _, m := range mod.Methods {
			item.SubItems = append(item.SubItems, NavItem{
				Id:      moduleMethodId(mod, m),
				Title:   m.Name,
				Call:    m.CallPath,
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

	apiGroups, funcGroups, err := buildGroups(apis, funcs)
	if err != nil {
		return nil, err
	}
	g.navApis = navGroups(apiGroups)
	g.navFunctions = navGroups(funcGroups)
	return g, nil
}

// noTryIt are the module methods whose example is shown as plain code,
// without a Try it box to run it: ingest.upload needs a file from the
// user's disk, which the example cannot give.
var noTryIt = map[string]bool{"ingest-upload": true}

func moduleMethodId(mod sdkwebdts.Module, m sdkwebdts.Method) string { return mod.Id + "-" + m.Name }

func moduleMethodSlug(mod sdkwebdts.Module, m sdkwebdts.Method) string {
	return mod.Id + "-" + camelz.P(m.Name).QL() + ".html"
}

// page fills the fields every page has.
func (g *siteGenerator) page(title, description, section, baseRelativePath string) BasePageData {
	return BasePageData{
		Title:            title,
		Description:      plainText(description),
		BaseRelativePath: baseRelativePath,
		CurrentSection:   section,
		NavModules:       g.navModules,
		NavApis:          g.navApis,
		NavFunctions:     g.navFunctions,
	}
}

// wordBreaks lets a camelCase name wrap between its words: a <wbr> before
// each capital that follows a lowercase letter or a digit.
func wordBreaks(name string) template.HTML {
	var sb strings.Builder
	for i, r := range name {
		if i > 0 && unicode.IsUpper(r) {
			if prev := rune(name[i-1]); unicode.IsLower(prev) || unicode.IsDigit(prev) {
				sb.WriteString("<wbr>")
			}
		}
		sb.WriteString(html.EscapeString(string(r)))
	}
	return template.HTML(sb.String())
}

// plainText is doc Markdown for places that show plain text (nav, cards):
// `code` and {@link X} become their text.
func plainText(s string) string {
	s = reJsDocLink.ReplaceAllString(s, "$1")
	return strings.ReplaceAll(s, "`", "")
}

// linkTo is the page of a {@link Class#method}, {@link Class} or
// {@link Type}, from a page at base; "" when the docs have no page for it.
func (g *siteGenerator) linkTo(target, base string) string {
	class, method, isMethod := strings.Cut(target, "#")
	for _, mod := range g.sdkData.Modules {
		if mod.Name != class {
			continue
		}
		if !isMethod {
			return base + mod.Id + ".html"
		}
		for _, m := range mod.Methods {
			if m.Name == method {
				return base + moduleMethodSlug(mod, m)
			}
		}
		return ""
	}
	if _, ok := g.sdkData.Typedefs[target]; ok && !isMethod {
		return base + "types.html#type-" + target
	}
	return ""
}

// markdown renders doc Markdown on a page at base.
func (g *siteGenerator) markdown(s, base string) template.HTML {
	return template.HTML(RenderMarkdown(s, func(target string) string { return g.linkTo(target, base) }))
}

func (g *siteGenerator) layoutTemplate(content string) *template.Template {
	return template.Must(template.New("").
		Funcs(template.FuncMap{"lower": strings.ToLower, "typeLink": g.typeLink, "icon": icon, "navIcon": navIcon, "markdown": g.markdown, "wordBreaks": wordBreaks, "dict": dict, "trimKind": trimKind}).
		ParseFS(docsTemplatesFS, "docstpl/layout.html.tmpl", "docstpl/"+content))
}

// trimKind is the group id of a group's section id: apis-dataset is dataset.
func trimKind(navId string) string {
	_, id, _ := strings.Cut(navId, "-")
	return id
}

// dict makes a map from key, value pairs, to pass several values to a
// template.
func dict(kv ...any) map[string]any {
	m := map[string]any{}
	for i := 0; i+1 < len(kv); i += 2 {
		m[kv[i].(string)] = kv[i+1]
	}
	return m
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
			return fmt.Errorf("failed to create %s: %w", filepath.Join(g.opts.OutDir, dir), err)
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
		BasePageData: g.page("API Reference", "Direct JSON APIs for Infinity6 platform services, grouped by service.", "apis", ""),
		CallPath:     "sdk.apis()",
		SummaryHtml:  "<p>Direct JSON APIs for Infinity6 platform services, grouped by service: call them as <code>sdk.apis().dataset().createStore(...)</code>.</p>",
		Groups:       g.navApis,
	}); err != nil {
		return err
	}

	if len(g.navFunctions) > 0 {
		if err := g.writePage("functions.html", tmpl, SectionPageData{
			BasePageData: g.page("Functions Reference", "Client-side product routines and domain queries, grouped by product.", "functions", ""),
			CallPath:     "sdk.funcs()",
			SummaryHtml:  "<p>Client-side product routines and domain queries, grouped by product: call them as <code>sdk.funcs().relevance().fashionFbtV1(...)</code>.</p>",
			Groups:       g.navFunctions,
		}); err != nil {
			return err
		}
	}

	for _, groups := range [][]NavItem{g.navApis, g.navFunctions} {
		for _, grp := range groups {
			if err := g.writePage(grp.Url, tmpl, SectionPageData{
				BasePageData: g.page(grp.Title+" Reference", grp.Summary, grp.Id, "../"),
				CallPath:     grp.Call,
				SummaryHtml:  g.markdown(grp.Summary, "../"),
				Methods:      grp.SubItems,
			}); err != nil {
				return err
			}
			g.search = append(g.search, searchEntry{Title: grp.Title, Kind: "Group", Url: grp.Url, Context: grp.Call, Text: grp.Summary})
		}
	}

	for i, mod := range g.sdkData.Modules {
		if err := g.writePage(mod.Id+".html", tmpl, SectionPageData{
			BasePageData:    g.page(mod.Name+" Reference", mod.Summary, mod.Id, ""),
			CallPath:        mod.CallPath,
			SummaryHtml:     g.markdown(mod.Summary, ""),
			DescriptionHtml: g.markdown(mod.Description, ""),
			Methods:         g.navModules[i].SubItems,
		}); err != nil {
			return err
		}
	}

	var typedefs []sdkwebdts.Typedef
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
	apisById := map[string]*apispecz.Api{}
	for _, api := range g.apis {
		apisById[api.Spec.Id] = api
	}
	apiItems := flatItems(g.navApis)
	for _, grp := range g.navApis {
		for _, item := range grp.SubItems {
			api := apisById[item.Id]
			callPath := item.Call
			name := schemamold.DescName(api.Spec.Desc)
			summary := schemamold.DescSummary(api.Spec.Desc)
			req, resp := apiGroups(api)
			d := MethodPageData{
				BasePageData:   g.page(name+" ("+callPath+")", summary, grp.Id, "../"),
				CallPath:       callPath,
				Name:           name,
				SummaryHtml:    g.markdown(summary, "../"),
				HttpMethod:     api.Spec.Method,
				HttpPath:       api.Spec.Path,
				TokenType:      apiTokenType(api),
				RequestFields:  g.fieldDocs(api.Typedefs, req, "field-", "../"),
				ResponseFields: g.fieldDocs(api.Typedefs, resp, "resp-", "../"),
				ExampleCode:    sampleExampleCode(callPath, apiSample(api)),
			}
			if api.Resp.Payload.Head != nil {
				d.ResponseExample = responseExample(forgesample.SampleFromTuple(*api.Resp.Payload.Head, forgesample.IndexTypedefs(&api.Typedefs), map[string]bool{}))
			}
			d.MethodId = api.Spec.Id
			d.Prev, d.Next = neighbors(apiItems, indexOf(apiItems, item.Id))
			g.addMethodSearch("API", item, grp.Call, d)
			if err := g.writePage(item.Url, tmpl, d); err != nil {
				return err
			}
		}
	}

	funcsById := map[string]*moldsdkfunc.SdkFunc{}
	for _, fn := range g.sdkFuncs {
		funcsById[fn.Spec.Id] = fn
	}
	funcItems := flatItems(g.navFunctions)
	for _, grp := range g.navFunctions {
		for _, item := range grp.SubItems {
			fn := funcsById[item.Id]
			callPath := item.Call
			name := schemamold.DescName(fn.Spec.Desc)
			summary := schemamold.DescSummary(fn.Spec.Desc)
			req, resp := funcGroups(fn)
			d := MethodPageData{
				BasePageData:   g.page(name+" ("+callPath+")", summary, grp.Id, "../"),
				CallPath:       callPath,
				Name:           name,
				SummaryHtml:    g.markdown(summary, "../"),
				RequestFields:  g.fieldDocs(fn.Typedefs, req, "field-", "../"),
				ResponseFields: g.fieldDocs(fn.Typedefs, resp, "resp-", "../"),
				ExampleCode:    sampleExampleCode(callPath, funcSample(fn)),
			}
			if fn.Resp.Output.Head != nil {
				d.ResponseExample = responseExample(forgesample.SampleFromTuple(*fn.Resp.Output.Head, forgesample.IndexTypedefs(&fn.Typedefs), map[string]bool{}))
			}
			d.MethodId = fn.Spec.Id
			d.Prev, d.Next = neighbors(funcItems, indexOf(funcItems, item.Id))
			g.addMethodSearch("Function", item, grp.Call, d)
			if err := g.writePage(item.Url, tmpl, d); err != nil {
				return err
			}
		}
	}

	for mi, mod := range g.sdkData.Modules {
		for j, m := range mod.Methods {
			d := MethodPageData{
				BasePageData:    g.page(m.Name+" ("+m.CallPath+")", m.Summary, mod.Id, ""),
				CallPath:        m.CallPath,
				Name:            m.Name,
				SummaryHtml:     g.markdown(m.Summary, ""),
				DescriptionHtml: g.markdown(m.Description, ""),
				RequestFields:   g.paramDocs(m),
				ExampleCode:     g.handwrittenExampleCode(m),
			}
			if m.ReturnType != "" && m.ReturnType != "void" {
				d.ResponseFields = []FieldDoc{{Name: "return", Type: m.ReturnType, SummaryHtml: g.markdown(m.ReturnDoc, ""), Anchor: "return-val"}}
				d.ResponseExample = responseExample(g.sdkTypeSample(m.ReturnType, false, 0))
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
func (g *siteGenerator) paramDocs(m sdkwebdts.Method) []FieldDoc {
	var docs []FieldDoc
	for _, p := range m.Params {
		docs = append(docs, FieldDoc{Name: p.Name, Type: p.Type, Optional: p.Optional, SummaryHtml: g.markdown(p.Doc, ""), Anchor: "param-" + p.Name})
		for _, prop := range g.sdkData.Typedefs[p.Type].Properties {
			docs = append(docs, FieldDoc{
				Name:        p.Name + "." + prop.Name,
				Type:        prop.Type,
				Optional:    prop.Optional,
				SummaryHtml: g.markdown(prop.Doc, ""),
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
			return fmt.Errorf("failed to read %s: %w", src, err)
		}
		if err := os.WriteFile(filepath.Join(g.opts.OutDir, filepath.Base(src)), b, 0o644); err != nil {
			return fmt.Errorf("failed to copy %s: %w", src, err)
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
	if err := os.WriteFile(outPath, b, 0o644); err != nil {
		return fmt.Errorf("failed to write %s: %w", outPath, err)
	}
	return nil
}

// flatItems are the methods of the groups, in sidebar order, so previous /
// next go on from one group to the next.
func flatItems(groups []NavItem) []NavItem {
	var items []NavItem
	for _, grp := range groups {
		items = append(items, grp.SubItems...)
	}
	return items
}

func indexOf(items []NavItem, id string) int {
	for i, it := range items {
		if it.Id == id {
			return i
		}
	}
	return -1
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
