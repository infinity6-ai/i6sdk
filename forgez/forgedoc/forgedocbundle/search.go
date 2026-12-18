package forgedocbundle

import (
	"encoding/json"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
)

// SearchEntry is one result of the header search (search.js): an API, a function or a field.
// The JSON names are the ones search.js reads. Url is relative to the docs root (/sdkdocs/).
type SearchEntry struct {
	Title   string `json:"t"`
	Kind    string `json:"k"`
	Url     string `json:"u"`
	Context string `json:"c,omitempty"` // the group of a page, or the page a field belongs to
	Text    string `json:"d,omitempty"` // summary
}

// searchPart is one field table of a page: the typedef it flattens and the section it is in.
type searchPart struct {
	anchor string
	td     *typeastz.Typedef
}

// SearchIndex lists every API and function page and every field of their tables, for search.json.
// Fields are flattened with their own collector, so the build's gaps and warnings are not counted twice.
func SearchIndex(opts Options) []SearchEntry {
	var entries []SearchEntry
	var c forgedocfields.Collector

	addFields := func(pageUrl, pageId, where string, tdfs map[string]*typeastz.Typedef, parts []searchPart) {
		for _, p := range parts {
			if p.td == nil || p.td.Head == nil {
				continue
			}
			for _, r := range c.Flatten(where, p.td.Head.Typ, tdfs) {
				entries = append(entries, SearchEntry{Title: r.Path, Kind: "Field", Url: pageUrl + "#" + p.anchor, Context: pageId, Text: r.Summary})
			}
		}
	}

	for _, api := range opts.Apis {
		grp := apiGroup(api)
		pageUrl := fmt.Sprintf("docapis/%s/%s.html", grp, api.Spec.Id)
		entries = append(entries, SearchEntry{Title: api.Spec.Id, Kind: "API", Url: pageUrl, Context: grp, Text: schemamold.DescSummary(api.Spec.Desc)})
		tdfs := forgesample.IndexTypedefs(&api.Typedefs)
		addFields(pageUrl, api.Spec.Id, "search api "+api.Spec.Id, tdfs, []searchPart{
			{"parameters", &api.Req.Params},
			{"parameters", &api.Req.Query},
			{"parameters", &api.Req.Headers},
			{"request-body", &api.Req.Payload},
			{"response-body", &api.Resp.Payload},
		})
	}

	for _, fn := range opts.SdkFuncs {
		grp := funcGroup(fn)
		pageUrl := fmt.Sprintf("docfuncs/%s/%s.html", grp, fn.Spec.Id)
		entries = append(entries, SearchEntry{Title: fn.Spec.Id, Kind: "Solution", Url: pageUrl, Context: grp, Text: schemamold.DescSummary(fn.Spec.Desc)})
		tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
		addFields(pageUrl, fn.Spec.Id, "search func "+fn.Spec.Id, tdfs, []searchPart{
			{"input", &fn.Req.Input},
			{"partitions", &fn.Req.Partitions},
			{"params", &fn.Req.Params},
			{"output", &fn.Resp.Output},
		})
	}

	for _, engine := range opts.Engines {
		kind := "Service"
		urlFn := forgedocnav.ServiceHref
		if engine.Lowlevel {
			kind = "Lowlevel"
			urlFn = forgedocnav.EngineHref
		}
		for _, m := range engine.Methods {
			methodId := strings.ToLower(m.Name)
			pageId := engine.Name + "-" + methodId
			pageUrl := urlFn(engine.Name, methodId)
			entries = append(entries, SearchEntry{
				Title:   pageId,
				Kind:    kind,
				Url:     pageUrl,
				Context: engine.Name,
				Text:    m.Doc,
			})
		}
	}
	return entries
}

// searchJson is SearchIndex as the search.json file.
func searchJson(opts Options) (string, error) {
	b, err := json.Marshal(SearchIndex(opts))
	if err != nil {
		return "", fmt.Errorf("failed to marshal search.json: %w", err)
	}
	return string(b), nil
}
