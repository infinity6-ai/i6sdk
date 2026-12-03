package sdkwebdocs

import (
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
)

// groupInfo is how the docs show a product group of sdk.apis() or
// sdk.funcs(): its title, a one-line summary and its sidebar icon.
type groupInfo struct {
	Title   string
	Summary string
	Icon    string
}

// apiGroupInfos are the groups of sdk.apis(), by apicollectionz.ApiGroup.
var apiGroupInfos = map[string]groupInfo{
	"dataset": {"Dataset", "Datasets, stores, tables, models, results, plans and billing.", "database"},
	"ingest":  {"Ingest", "Send catalog and event data, and follow the ingestion batches.", "upload"},
	"pipe":    {"Pipe", "Run the data pipelines and turn their schedules on and off.", "workflow"},
	"tf":      {"Tf", "Model metadata and predictions.", "box"},
	"user":    {"User", "Sign-in, the signed-in user, settings and dataset tokens.", "user"},
}

// funcGroupInfos are the groups of sdk.funcs(), by apicollectionz.FuncGroup.
var funcGroupInfos = map[string]groupInfo{
	"relevance": {"Relevance", "Recommendations and dashboard metrics for fashion and retail.", "target"},
}

// apiGroupPrefixes are the prefixes the SDK drops from the API names in a
// group (dszCreateStore is dataset().createStore). Same rule as forgejsapi.
var apiGroupPrefixes = map[string]string{
	"dataset": "dsz",
	"ingest":  "ingestz",
	"pipe":    "pipez",
	"tf":      "tfz",
	"user":    "user",
}

// docGroup is a product group with the methods the docs list in it.
type docGroup struct {
	Id    string // apicollectionz group id: dataset, relevance, ...
	NavId string // section id of its pages: apis-dataset, functions-relevance
	Info  groupInfo
	Call  string // sdk.apis().dataset()
	Url   string // apis/dataset.html
	Items []NavItem
}

func trimPrefixLower(name, prefix string) string {
	if prefix == "" || !strings.HasPrefix(name, prefix) || len(name) == len(prefix) {
		return name
	}
	rest := name[len(prefix):]
	return strings.ToLower(rest[:1]) + rest[1:]
}

// apiGroupMethodName is the name of an API in its group.
func apiGroupMethodName(group, apiCamelId string) string {
	return trimPrefixLower(apiFuncName(apiCamelId), apiGroupPrefixes[group])
}

// funcGroupMethodName is the name of an SdkFunc in its group. Same rule as
// forgejssdkfunc: productRelevanceFashionFbtV1 is relevance().fashionFbtV1.
func funcGroupMethodName(group, funcCamelId, version string) string {
	return trimPrefixLower(sdkFuncName(funcCamelId, version), "product"+camelz.P(group).P())
}

func groupTitle(infos map[string]groupInfo, id string) groupInfo {
	if info, ok := infos[id]; ok {
		return info
	}
	return groupInfo{Title: camelz.P(id).P()}
}

// buildGroups puts each API and SdkFunc in its group: groups sorted by id,
// methods by name.
func buildGroups(apis []*apispecz.Api, funcs []*moldsdkfunc.SdkFunc) (apiGroups, funcGroups []*docGroup, err error) {
	byId := map[string]*docGroup{}
	group := func(kind, id string, infos map[string]groupInfo, root string) *docGroup {
		key := kind + "/" + id
		if g, ok := byId[key]; ok {
			return g
		}
		g := &docGroup{
			Id:    id,
			NavId: kind + "-" + id,
			Info:  groupTitle(infos, id),
			Call:  root + "." + id + "()",
			Url:   kind + "/" + id + ".html",
		}
		byId[key] = g
		if kind == "apis" {
			apiGroups = append(apiGroups, g)
		} else {
			funcGroups = append(funcGroups, g)
		}
		return g
	}

	for _, api := range apis {
		id := apicollectionz.ApiGroup(api.Spec.Id)
		if id == "" {
			return nil, nil, fmt.Errorf("api %q has no group in apicollectionz", api.Spec.Id)
		}
		g := group("apis", id, apiGroupInfos, "sdk.apis()")
		name := apiGroupMethodName(id, api.Spec.CamelId)
		g.Items = append(g.Items, NavItem{
			Id:      api.Spec.Id,
			Title:   name,
			Call:    g.Call + "." + name,
			Url:     "apis/" + id + "-" + camelz.P(name).QL() + ".html",
			Method:  api.Spec.Method,
			Summary: plainText(schemamold.DescSummary(api.Spec.Desc)),
		})
	}
	for _, fn := range funcs {
		id := apicollectionz.FuncGroup(fn.Spec.Id)
		if id == "" {
			return nil, nil, fmt.Errorf("sdkfunc %q has no group in apicollectionz", fn.Spec.Id)
		}
		g := group("functions", id, funcGroupInfos, "sdk.funcs()")
		name := funcGroupMethodName(id, fn.Spec.CamelId, fn.Spec.Version)
		g.Items = append(g.Items, NavItem{
			Id:      fn.Spec.Id,
			Title:   name,
			Call:    g.Call + "." + name,
			Url:     "functions/" + id + "-" + camelz.P(name).QL() + ".html",
			Summary: plainText(schemamold.DescSummary(fn.Spec.Desc)),
		})
	}

	for _, gs := range [][]*docGroup{apiGroups, funcGroups} {
		sort.Slice(gs, func(i, j int) bool { return gs[i].Id < gs[j].Id })
		for _, g := range gs {
			sort.SliceStable(g.Items, func(i, j int) bool { return g.Items[i].Title < g.Items[j].Title })
		}
	}
	return apiGroups, funcGroups, nil
}

// navGroups are the sidebar items of the groups.
func navGroups(groups []*docGroup) []NavItem {
	var items []NavItem
	for _, g := range groups {
		items = append(items, NavItem{
			Id:       g.NavId,
			Title:    g.Info.Title,
			Call:     g.Call,
			Url:      g.Url,
			Icon:     g.Info.Icon,
			Summary:  g.Info.Summary,
			Count:    len(g.Items),
			SubItems: g.Items,
		})
	}
	return items
}
