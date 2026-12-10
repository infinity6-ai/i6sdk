package forgepyapi

import (
	"context"
	"fmt"
	"regexp"
	"sort"
	"strings"
	"unicode"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// NewSdk returns an API parser that maps schema types to Python types.
func NewSdk() *apispecz.Parser {
	return apispecz.New(forgepyschema.NewSdk())
}

var pathParamRe = regexp.MustCompile(`\{([A-Za-z0-9_]+)(\.\.\.)?\}`)

func writeln(sb *strings.Builder, msg string, args ...any) {
	_, err := fmt.Fprintf(sb, msg, args...)
	errorz.Check(err)
	_, err = sb.WriteRune('\n')
	errorz.Check(err)
}

func indent(s, prefix string) string {
	lines := strings.Split(strings.TrimSuffix(s, "\n"), "\n")
	for i, l := range lines {
		if l != "" {
			lines[i] = prefix + l
		}
	}
	return strings.Join(lines, "\n")
}

func servNameOf(api *apispecz.Api) string {
	if api.Spec.Desc == nil || api.Spec.Desc.Labels == nil {
		return ""
	}
	return api.Spec.Desc.Labels["servname"]
}

func toSnakeCase(s string) string {
	var result strings.Builder
	runes := []rune(s)
	for i := 0; i < len(runes); i++ {
		r := runes[i]
		if unicode.IsUpper(r) {
			if i > 0 && (unicode.IsLower(runes[i-1]) || (i+1 < len(runes) && unicode.IsLower(runes[i+1]))) {
				result.WriteByte('_')
			}
			result.WriteRune(unicode.ToLower(r))
		} else {
			result.WriteRune(r)
		}
	}
	return result.String()
}

func funcName(apiId string) string {
	name := strings.TrimPrefix(apiId, "api")
	return toSnakeCase(name)
}

func cleanFuncName(group, fullSnake string) string {
	grpPrefix := strings.ToLower(group) + "_"
	if strings.HasPrefix(strings.ToLower(fullSnake), grpPrefix) && len(fullSnake) > len(grpPrefix) {
		return fullSnake[len(grpPrefix):]
	}
	return fullSnake
}

// MethodName returns the method name of api on its group in the Python SDK.
func MethodName(api *apispecz.Api) string {
	return cleanFuncName(sdkspecz.ApiGroup(api.Spec.Id), funcName(api.Spec.CamelId))
}

type groupInfo struct {
	id          string
	className   string
	samplesName string
	apis        []*apispecz.Api
}

// Write returns the generated Python API client: one samples class and one client class per group,
// plus the aggregating classes.
func Write(ctx context.Context, apis []*apispecz.Api) string {
	if len(apis) == 0 {
		return ""
	}

	groupsMap := map[string]*groupInfo{
		"dataset": {id: "dataset", className: "DatasetApis", samplesName: "DatasetApiSamples"},
		"ingest":  {id: "ingest", className: "IngestApis", samplesName: "IngestApiSamples"},
		"pipe":    {id: "pipe", className: "PipeApis", samplesName: "PipeApiSamples"},
		"tf":      {id: "tf", className: "TfApis", samplesName: "TfApiSamples"},
		"user":    {id: "user", className: "UserApis", samplesName: "UserApiSamples"},
	}

	for _, api := range apis {
		grpId := sdkspecz.ApiGroup(api.Spec.Id)
		checker.True(grpId != "", "api %q has no registered group in sdkspecz; please add it to an API group in sdkspecz/apis.go", api.Spec.Id)
		gi, ok := groupsMap[grpId]
		if !ok {
			gi = &groupInfo{id: grpId, className: strings.Title(grpId) + "Apis", samplesName: strings.Title(grpId) + "ApiSamples"}
			groupsMap[grpId] = gi
		}
		gi.apis = append(gi.apis, api)
	}

	var groupIds []string
	for grpId := range groupsMap {
		groupIds = append(groupIds, grpId)
	}
	sort.Strings(groupIds)

	var b strings.Builder

	// 1. Emit group samples and group api classes
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.apis) == 0 {
			continue
		}

		// Group samples class
		writeln(&b, "class %s:", gi.samplesName)
		writeln(&b, "    \"\"\"Sample request dictionaries for %s API endpoints.\"\"\"", gi.id)
		writeln(&b, "")
		writeln(&b, "    def __call__(self) -> %q:", gi.samplesName)
		writeln(&b, "        return self")
		for _, api := range gi.apis {
			writeln(&b, "")
			var decl strings.Builder
			cleanName := cleanFuncName(gi.id, funcName(api.Spec.CamelId))
			writeApiSampleDeclWithName(&decl, api, cleanName)
			writeln(&b, "%s", indent(decl.String(), "    "))
		}
		writeln(&b, "")
		writeln(&b, "")

		// Group apis class
		writeln(&b, "class %s:", gi.className)
		writeln(&b, "    \"\"\"API client methods for %s services.\"\"\"", gi.id)
		writeln(&b, "")
		writeln(&b, "    def __init__(self, services: Any) -> None:")
		writeln(&b, "        self._services = services")
		writeln(&b, "        self.samples = %s()", gi.samplesName)
		writeln(&b, "")
		writeln(&b, "    def __call__(self) -> %q:", gi.className)
		writeln(&b, "        return self")
		for _, api := range gi.apis {
			writeln(&b, "")
			var decl strings.Builder
			cleanName := cleanFuncName(gi.id, funcName(api.Spec.CamelId))
			writeApiDeclWithName(&decl, api, cleanName)
			writeln(&b, "%s", indent(decl.String(), "    "))
		}
		writeln(&b, "")
		writeln(&b, "")
	}

	// 2. Emit global ApiSamples class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "class ApiSamples:")
	writeln(&b, "    \"\"\"Sample request dictionaries for i6 API endpoints.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self) -> None:")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.apis) > 0 {
			writeln(&b, "        self.%s = %s()", gi.id, gi.samplesName)
		}
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"ApiSamples\":")
	writeln(&b, "        return self")

	for _, api := range apis {
		writeln(&b, "")
		var decl strings.Builder
		writeApiSampleDecl(&decl, api)
		writeln(&b, "%s", indent(decl.String(), "    "))
	}

	// 3. Emit global Apis class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "")
	writeln(&b, "")
	writeln(&b, "class Apis:")
	writeln(&b, "    \"\"\"Auto-generated API client methods for i6 services.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self, services: Any) -> None:")
	writeln(&b, "        self._services = services")
	writeln(&b, "        self.samples = ApiSamples()")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.apis) > 0 {
			writeln(&b, "        self.%s = %s(services)", gi.id, gi.className)
		}
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"Apis\":")
	writeln(&b, "        return self")

	for _, api := range apis {
		writeln(&b, "")
		var decl strings.Builder
		writeApiDecl(&decl, api)
		writeln(&b, "%s", indent(decl.String(), "    "))
	}

	return b.String()
}

func sampleLiteral(api *apispecz.Api) string {
	tdfs := forgesample.IndexTypedefs(&api.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if api.Req.Params.Head != nil {
		out["params"] = forgesample.SampleFromType(api.Req.Params.Head.Typ, tdfs, visited)
	}
	if api.Req.Query.Head != nil {
		out["query"] = forgesample.SampleFromType(api.Req.Query.Head.Typ, tdfs, visited)
	}
	if api.Req.Headers.Head != nil {
		out["headers"] = forgesample.SampleFromType(api.Req.Headers.Head.Typ, tdfs, visited)
	}
	if api.Req.Payload.Head != nil {
		out["payload"] = forgesample.SampleFromType(api.Req.Payload.Head.Typ, tdfs, visited)
	}

	return forgesample.ToPythonLiteral(out)
}

func groupClassName(grp string) string {
	return strings.Title(grp) + "Apis"
}

func groupSamplesName(grp string) string {
	return strings.Title(grp) + "ApiSamples"
}

func writeApiDocstring(b *strings.Builder, api *apispecz.Api, hasReq bool, reqType, respType, indentPrefix string) {
	var docLines []string
	if name := schemamold.DescName(api.Spec.Desc); name != "" {
		docLines = append(docLines, name)
	}
	if summary := schemamold.DescSummary(api.Spec.Desc); summary != "" {
		docLines = append(docLines, summary)
	}
	if hasReq {
		docLines = append(docLines, fmt.Sprintf(":param req: %s request payload.", reqType))
	}
	docLines = append(docLines, ":param opts: Optional per-request execution overrides.")
	docLines = append(docLines, fmt.Sprintf(":return: Resp containing parsed %s.", respType))

	writeln(b, "%s\"\"\"%s\"\"\"", indentPrefix, strings.Join(docLines, "\n\n"+indentPrefix))
}

func writeApiCallBody(b *strings.Builder, api *apispecz.Api, servicesVar string) {
	hasParams := api.Req.Params.Head != nil
	hasQuery := api.Req.Query.Head != nil
	hasReqHeaders := api.Req.Headers.Head != nil
	hasPayload := api.Req.Payload.Head != nil
	hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

	if hasReq {
		writeln(b, "    req = req or {}")
	}

	pyPath := strings.TrimPrefix(api.Spec.Path, "/")
	if hasParams {
		// Use urllib.parse.quote for path parameters
		interpolated := pathParamRe.ReplaceAllStringFunc(pyPath, func(m string) string {
			sub := pathParamRe.FindStringSubmatch(m)
			paramName := sub[1]
			if len(sub) > 2 && sub[2] == "..." {
				return fmt.Sprintf("{quote(str((req.get('params') or {}).get('%s', '')), safe='/')}", paramName)
			}
			return fmt.Sprintf("{quote(str((req.get('params') or {}).get('%s', '')))}", paramName)
		})
		writeln(b, "    path = f%q", interpolated)
	} else {
		writeln(b, "    path = %q", pyPath)
	}

	if api.Spec.Desc != nil && len(api.Spec.Desc.Labels) > 0 {
		var labelKeys []string
		for k := range api.Spec.Desc.Labels {
			labelKeys = append(labelKeys, k)
		}
		sort.Strings(labelKeys)

		writeln(b, "    effective_opts: Dict[str, Any] = dict(opts or {})")
		writeln(b, "    labels = {")
		for _, k := range labelKeys {
			writeln(b, "        %q: %q,", k, api.Spec.Desc.Labels[k])
		}
		writeln(b, "    }")
		writeln(b, "    labels.update(effective_opts.get(\"labels\") or {})")
		writeln(b, "    effective_opts[\"labels\"] = labels")
	}

	writeln(b, "    invoke_kwargs: Dict[str, Any] = {")
	writeln(b, "        \"method\": %q,", api.Spec.Method)

	servName := servNameOf(api)
	if servName == "" {
		servName = "decsuite"
	}
	writeln(b, "        \"url\": f\"{((%s.config().serv_urls or {}).get('%s') or '')}/{path}\",", servicesVar, servName)

	if hasQuery {
		writeln(b, "        \"query\": req.get(\"query\"),")
	}
	if hasReqHeaders {
		writeln(b, "        \"headers\": req.get(\"headers\"),")
	}
	if hasPayload {
		writeln(b, "        \"json\": req.get(\"payload\"),")
	}

	if api.Spec.Desc != nil && len(api.Spec.Desc.Labels) > 0 {
		writeln(b, "        \"opts\": effective_opts,")
	} else {
		writeln(b, "        \"opts\": opts,")
	}

	if api.Spec.Desc != nil && api.Spec.Desc.Labels != nil && api.Spec.Desc.Labels["sinkable"] == "true" {
		writeln(b, "        \"sinkable\": True,")
	}

	writeln(b, "    }")
	writeln(b, "    return %s.invoker().invoke_result(**invoke_kwargs)", servicesVar)
}

func writeApiSampleDecl(b *strings.Builder, api *apispecz.Api) {
	writeApiSampleDeclWithName(b, api, funcName(api.Spec.CamelId))
}

func writeApiSampleDeclWithName(b *strings.Builder, api *apispecz.Api, methodName string) {
	pyLiteral := sampleLiteral(api)

	writeln(b, "def %s(self) -> Dict[str, Any]:", methodName)
	writeln(b, "    \"\"\"Sample request for %s.\"\"\"", methodName)
	writeln(b, "    return %s", pyLiteral)
}

func writeApiDecl(b *strings.Builder, api *apispecz.Api) {
	writeApiDeclWithName(b, api, funcName(api.Spec.CamelId))
}

func writeApiDeclWithName(b *strings.Builder, api *apispecz.Api, methodName string) {
	apiId := api.Spec.CamelId

	hasParams := api.Req.Params.Head != nil
	hasQuery := api.Req.Query.Head != nil
	hasReqHeaders := api.Req.Headers.Head != nil
	hasPayload := api.Req.Payload.Head != nil
	hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

	reqType := apiId + "Req"
	respType := apiId + "Resp"
	if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.Typ != "" {
		respType = api.Resp.Payload.Head.Typ
	}

	writeln(b, "def %s(", methodName)
	writeln(b, "    self,")
	if hasReq {
		writeln(b, "    req: Optional[Union[%s, Dict[str, Any]]] = None,", reqType)
	}
	writeln(b, "    opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
	writeln(b, ") -> Resp[%s]:", respType)

	writeApiDocstring(b, api, hasReq, reqType, respType, "    ")
	writeApiCallBody(b, api, "self._services")
}

// WriteEndpointFile generates the Python code for a single API endpoint module.
func WriteEndpointFile(ctx context.Context, api *apispecz.Api) string {
	var b strings.Builder
	writeln(&b, "# Code generated by mold/forgez. DO NOT EDIT.")

	summary := schemamold.DescSummary(api.Spec.Desc)
	if summary == "" {
		summary = schemamold.DescName(api.Spec.Desc)
	}
	if summary != "" {
		writeln(&b, "\"\"\"%s\"\"\"", summary)
		writeln(&b, "")
	}

	writeln(&b, "from __future__ import annotations")
	writeln(&b, "")
	writeln(&b, "from typing import Any, Dict, List, Optional, Union")
	writeln(&b, "from urllib.parse import quote")
	writeln(&b, "")
	writeln(&b, "from ....invoker import Resp, ServiceOptions")
	writeln(&b, "from ...types import *")
	writeln(&b, "")
	writeln(&b, "")

	apiId := api.Spec.CamelId
	hasParams := api.Req.Params.Head != nil
	hasQuery := api.Req.Query.Head != nil
	hasReqHeaders := api.Req.Headers.Head != nil
	hasPayload := api.Req.Payload.Head != nil
	hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

	reqType := apiId + "Req"
	respType := apiId + "Resp"
	if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.Typ != "" {
		respType = api.Resp.Payload.Head.Typ
	}

	writeln(&b, "def call(")
	writeln(&b, "    services: Any,")
	if hasReq {
		writeln(&b, "    req: Optional[Union[%s, Dict[str, Any]]] = None,", reqType)
	}
	writeln(&b, "    opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
	writeln(&b, ") -> Resp[%s]:", respType)

	writeApiDocstring(&b, api, hasReq, reqType, respType, "    ")
	writeApiCallBody(&b, api, "services")

	writeln(&b, "")
	writeln(&b, "")
	cleanName := MethodName(api)
	writeln(&b, "def sample() -> Dict[str, Any]:")
	writeln(&b, "    \"\"\"Sample request for %s.\"\"\"", cleanName)
	writeln(&b, "    return %s", sampleLiteral(api))

	return b.String()
}

// WriteGroupPackage generates the Python code for a group package (apis/<group>/__init__.py).
func WriteGroupPackage(ctx context.Context, groupName string, apis []*apispecz.Api) string {
	var b strings.Builder
	writeln(&b, "# Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "\"\"\"Generated API endpoint methods for %s services.\"\"\"", groupName)
	writeln(&b, "")
	writeln(&b, "from __future__ import annotations")
	writeln(&b, "")
	writeln(&b, "from typing import Any, Dict, List, Optional, Union")
	writeln(&b, "")
	writeln(&b, "from ....invoker import Resp, ServiceOptions")
	writeln(&b, "from ...types import *")
	writeln(&b, "")

	sortedApis := make([]*apispecz.Api, len(apis))
	copy(sortedApis, apis)
	sort.Slice(sortedApis, func(i, j int) bool {
		return MethodName(sortedApis[i]) < MethodName(sortedApis[j])
	})

	for _, api := range sortedApis {
		writeln(&b, "from . import %s", MethodName(api))
	}
	writeln(&b, "")
	writeln(&b, "")

	className := groupClassName(groupName)
	samplesName := groupSamplesName(groupName)

	// 1. Group samples class
	writeln(&b, "class %s:", samplesName)
	writeln(&b, "    \"\"\"Sample request dictionaries for %s API endpoints.\"\"\"", groupName)
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> %q:", samplesName)
	writeln(&b, "        return self")
	for _, api := range sortedApis {
		mName := MethodName(api)
		writeln(&b, "")
		writeln(&b, "    def %s(self) -> Dict[str, Any]:", mName)
		writeln(&b, "        \"\"\"Sample request for %s.\"\"\"", mName)
		writeln(&b, "        return %s.sample()", mName)
	}
	writeln(&b, "")
	writeln(&b, "")

	// 2. Group apis class
	writeln(&b, "class %s:", className)
	writeln(&b, "    \"\"\"API client methods for %s services.\"\"\"", groupName)
	writeln(&b, "")
	writeln(&b, "    def __init__(self, services: Any) -> None:")
	writeln(&b, "        self._services = services")
	writeln(&b, "        self.samples = %s()", samplesName)
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> %q:", className)
	writeln(&b, "        return self")

	for _, api := range sortedApis {
		mName := MethodName(api)
		apiId := api.Spec.CamelId
		hasParams := api.Req.Params.Head != nil
		hasQuery := api.Req.Query.Head != nil
		hasReqHeaders := api.Req.Headers.Head != nil
		hasPayload := api.Req.Payload.Head != nil
		hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

		reqType := apiId + "Req"
		respType := apiId + "Resp"
		if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.Typ != "" {
			respType = api.Resp.Payload.Head.Typ
		}

		writeln(&b, "")
		writeln(&b, "    def %s(", mName)
		writeln(&b, "        self,")
		if hasReq {
			writeln(&b, "        req: Optional[Union[%s, Dict[str, Any]]] = None,", reqType)
		}
		writeln(&b, "        opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		writeln(&b, ") -> Resp[%s]:", respType)

		writeApiDocstring(&b, api, hasReq, reqType, respType, "        ")

		if hasReq {
			writeln(&b, "        return %s.call(self._services, req=req, opts=opts)", mName)
		} else {
			writeln(&b, "        return %s.call(self._services, opts=opts)", mName)
		}
	}
	writeln(&b, "")
	writeln(&b, "")
	writeln(&b, "__all__ = [%q, %q]", className, samplesName)

	return b.String()
}

// WriteRootAggregator generates the thin aggregating apis/__init__.py.
func WriteRootAggregator(ctx context.Context, apis []*apispecz.Api) string {
	groupsMap := make(map[string][]*apispecz.Api)
	for _, api := range apis {
		grpId := sdkspecz.ApiGroup(api.Spec.Id)
		if grpId == "" {
			grpId = "misc"
		}
		groupsMap[grpId] = append(groupsMap[grpId], api)
	}

	var groupIds []string
	for grpId := range groupsMap {
		groupIds = append(groupIds, grpId)
	}
	sort.Strings(groupIds)

	var b strings.Builder
	writeln(&b, "# Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "\"\"\"Generated API endpoint methods for i6 services.\"\"\"")
	writeln(&b, "")
	writeln(&b, "from __future__ import annotations")
	writeln(&b, "")
	writeln(&b, "from typing import Any, Dict, List, Optional, Union")
	writeln(&b, "")
	writeln(&b, "from ...invoker import Resp, ServiceOptions")
	writeln(&b, "from ..types import *")
	writeln(&b, "")

	for _, grpId := range groupIds {
		className := groupClassName(grpId)
		samplesName := groupSamplesName(grpId)
		writeln(&b, "from .%s import %s, %s", grpId, className, samplesName)
	}
	writeln(&b, "")
	writeln(&b, "")

	// 1. ApiSamples class
	writeln(&b, "class ApiSamples:")
	writeln(&b, "    \"\"\"Sample request dictionaries for i6 API endpoints.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self) -> None:")
	for _, grpId := range groupIds {
		samplesName := groupSamplesName(grpId)
		writeln(&b, "        self.%s = %s()", grpId, samplesName)
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"ApiSamples\":")
	writeln(&b, "        return self")

	for _, api := range apis {
		grpId := sdkspecz.ApiGroup(api.Spec.Id)
		if grpId == "" {
			grpId = "misc"
		}
		flatName := funcName(api.Spec.CamelId)
		cleanName := MethodName(api)

		writeln(&b, "")
		writeln(&b, "    def %s(self) -> Dict[str, Any]:", flatName)
		writeln(&b, "        \"\"\"Sample request for %s.\"\"\"", flatName)
		writeln(&b, "        return self.%s.%s()", grpId, cleanName)
	}
	writeln(&b, "")
	writeln(&b, "")

	// 2. Apis class
	writeln(&b, "class Apis:")
	writeln(&b, "    \"\"\"Auto-generated API client methods for i6 services.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self, services: Any) -> None:")
	writeln(&b, "        self._services = services")
	writeln(&b, "        self.samples = ApiSamples()")
	for _, grpId := range groupIds {
		className := groupClassName(grpId)
		writeln(&b, "        self.%s = %s(services)", grpId, className)
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"Apis\":")
	writeln(&b, "        return self")

	for _, api := range apis {
		grpId := sdkspecz.ApiGroup(api.Spec.Id)
		if grpId == "" {
			grpId = "misc"
		}
		flatName := funcName(api.Spec.CamelId)
		cleanName := MethodName(api)
		apiId := api.Spec.CamelId
		hasParams := api.Req.Params.Head != nil
		hasQuery := api.Req.Query.Head != nil
		hasReqHeaders := api.Req.Headers.Head != nil
		hasPayload := api.Req.Payload.Head != nil
		hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

		reqType := apiId + "Req"
		respType := apiId + "Resp"
		if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.Typ != "" {
			respType = api.Resp.Payload.Head.Typ
		}

		writeln(&b, "")
		writeln(&b, "    def %s(", flatName)
		writeln(&b, "        self,")
		if hasReq {
			writeln(&b, "        req: Optional[Union[%s, Dict[str, Any]]] = None,", reqType)
		}
		writeln(&b, "        opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		writeln(&b, "    ) -> Resp[%s]:", respType)

		writeApiDocstring(&b, api, hasReq, reqType, respType, "        ")

		if hasReq {
			writeln(&b, "        return self.%s.%s(req=req, opts=opts)", grpId, cleanName)
		} else {
			writeln(&b, "        return self.%s.%s(opts=opts)", grpId, cleanName)
		}
	}

	return b.String()
}
