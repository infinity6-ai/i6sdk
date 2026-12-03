package sdkwebdocs

import (
	"encoding/json"
	"fmt"
	"html"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// searchEntry is one result of the header search: a method, module, type
// or field. Url is relative to the docs root.
type searchEntry struct {
	Title   string `json:"t"`
	Kind    string `json:"k"`
	Url     string `json:"u"`
	Context string `json:"c,omitempty"` // the method or type a field belongs to
	Text    string `json:"d,omitempty"` // summary
}

// addMethodSearch adds a method page and its request and response fields.
// A field's context is the method's call, or its name when it has none.
func (g *siteGenerator) addMethodSearch(kind string, item NavItem, context string, d MethodPageData) {
	g.search = append(g.search, searchEntry{Title: item.Title, Kind: kind, Url: item.Url, Context: context, Text: item.Summary})
	fieldContext := item.Title
	if item.Call != "" {
		fieldContext = strings.TrimPrefix(item.Call, "sdk.")
	}
	for _, fields := range [][]FieldDoc{d.RequestFields, d.ResponseFields} {
		for _, f := range fields {
			g.search = append(g.search, searchEntry{Title: f.Name, Kind: "Field", Url: item.Url + "#" + f.Anchor, Context: fieldContext, Text: htmlText(string(f.SummaryHtml))})
		}
	}
}

// writeSearchIndex writes search.json, which search.js loads on the first
// search.
func (g *siteGenerator) writeSearchIndex() error {
	b, err := json.Marshal(g.search)
	if err != nil {
		return fmt.Errorf("failed to marshal search.json: %w", err)
	}
	if err := os.WriteFile(filepath.Join(g.opts.OutDir, "search.json"), b, 0o644); err != nil {
		return fmt.Errorf("failed to write search.json: %w", err)
	}
	return nil
}

var reHtmlTag = regexp.MustCompile(`<[^>]+>`)

// htmlText is the text of rendered HTML, on one line.
func htmlText(s string) string {
	return strings.Join(strings.Fields(html.UnescapeString(reHtmlTag.ReplaceAllString(s, " "))), " ")
}
