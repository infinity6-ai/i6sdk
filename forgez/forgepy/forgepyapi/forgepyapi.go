package forgepyapi

import (
	"context"
	"fmt"
	"regexp"
	"sort"
	"strings"
	"unicode"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
)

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

func groupOfApi(api *apispecz.Api) string {
	id := api.Spec.Id
	if strings.HasPrefix(id, "user-") {
		return "user"
	}
	if strings.HasPrefix(id, "dsz-") {
		return "dataset"
	}
	if strings.HasPrefix(id, "ingestz-") {
		return "ingest"
	}
	if strings.HasPrefix(id, "pipez-") {
		return "pipe"
	}
	if strings.HasPrefix(id, "tfz-") {
		return "tf"
	}
	p := api.Spec.Path
	if strings.HasPrefix(p, "/api/userz/") {
		return "user"
	}
	if strings.HasPrefix(p, "/api/model/") {
		return "tf"
	}
	if strings.HasPrefix(p, "/api/ingest/") {
		return "ingest"
	}
	if strings.HasPrefix(p, "/api/pipe/") {
		return "pipe"
	}
	return "dataset"
}

func cleanFuncName(group, fullSnake string) string {
	var prefixes []string
	switch group {
	case "user":
		prefixes = []string{"user_"}
	case "dataset":
		prefixes = []string{"dsz_"}
	case "ingest":
		prefixes = []string{"ingestz_"}
	case "pipe":
		prefixes = []string{"pipez_"}
	case "tf":
		prefixes = []string{"tfz_"}
	}
	for _, p := range prefixes {
		if strings.HasPrefix(fullSnake, p) && len(fullSnake) > len(p) {
			return fullSnake[len(p):]
		}
	}
	return fullSnake
}

type groupInfo struct {
	id          string
	className   string
	samplesName string
	apis        []*apispecz.Api
}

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
		grpId := groupOfApi(api)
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

func writeApiSampleDecl(b *strings.Builder, api *apispecz.Api) {
	writeApiSampleDeclWithName(b, api, funcName(api.Spec.CamelId))
}

func writeApiSampleDeclWithName(b *strings.Builder, api *apispecz.Api, methodName string) {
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

	pyLiteral := forgesample.ToPythonLiteral(out)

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

	// Docstring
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

	writeln(b, "    \"\"\"%s\"\"\"", strings.Join(docLines, "\n\n    "))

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
	writeln(b, "        \"url\": f\"{((self._services.config().serv_urls or {}).get('%s') or '')}/{path}\",", servName)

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
	writeln(b, "    return self._services.invoker().invoke_result(**invoke_kwargs)")
}
