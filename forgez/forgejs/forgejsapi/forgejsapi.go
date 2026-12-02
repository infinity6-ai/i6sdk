package forgejsapi

import (
	"context"
	"encoding/json"
	"fmt"
	"regexp"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
)

func NewSdk() *apispecz.Parser {
	return apispecz.New(forgejsschema.NewSdk())
}

var pathParamRe = regexp.MustCompile(`\{([A-Za-z0-9_]+)\}`)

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

func funcName(apiId string) string {
	name := strings.TrimPrefix(apiId, "api")
	return strings.ToLower(name[0:1]) + name[1:]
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

func cleanFuncNameJs(group, fullCamel string) string {
	var prefixes []string
	switch group {
	case "user":
		prefixes = []string{"user"}
	case "dataset":
		prefixes = []string{"dsz"}
	case "ingest":
		prefixes = []string{"ingestz"}
	case "pipe":
		prefixes = []string{"pipez"}
	case "tf":
		prefixes = []string{"tfz"}
	}
	for _, p := range prefixes {
		if strings.HasPrefix(fullCamel, p) && len(fullCamel) > len(p) {
			rest := fullCamel[len(p):]
			return strings.ToLower(rest[0:1]) + rest[1:]
		}
	}
	return fullCamel
}

type groupInfo struct {
	id          string
	className   string
	samplesName string
	apis        []*apispecz.Api
}

func Write(ctx context.Context, apis []*apispecz.Api) string {
	return WriteV2(ctx, apis)
}

func WriteV2(ctx context.Context, apis []*apispecz.Api) string {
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

	writeln(&b, "function _wrapCallable(instance) {")
	writeln(&b, "  const fn = () => instance;")
	writeln(&b, "  Object.setPrototypeOf(fn, instance);")
	writeln(&b, "  return fn;")
	writeln(&b, "}")
	writeln(&b, "")

	// 1. Emit group samples and group api classes
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.apis) == 0 {
			continue
		}

		// Group samples class
		writeln(&b, "class %s {", gi.samplesName)
		for idx, api := range gi.apis {
			if idx > 0 {
				writeln(&b, "")
			}
			var decl strings.Builder
			cleanName := cleanFuncNameJs(gi.id, funcName(api.Spec.CamelId))
			writeApiSampleDeclWithName(&decl, api, cleanName)
			writeln(&b, "%s", indent(decl.String(), "  "))
		}
		writeln(&b, "}")
		writeln(&b, "")

		// Group apis class
		writeln(&b, "class %s {", gi.className)
		writeln(&b, "  /**")
		writeln(&b, "   * Constructs a %s client instance.", gi.id)
		writeln(&b, "   * @param {Services} services - The services manager instance.")
		writeln(&b, "   */")
		writeln(&b, "  constructor(services) {")
		writeln(&b, "    /**")
		writeln(&b, "     * @private")
		writeln(&b, "     * @type {Services}")
		writeln(&b, "     */")
		writeln(&b, "    this._services = services;")
		writeln(&b, "    this.samples = _wrapCallable(new %s());", gi.samplesName)
		writeln(&b, "  }")
		writeln(&b, "")
		for idx, api := range gi.apis {
			if idx > 0 {
				writeln(&b, "")
			}
			var decl strings.Builder
			cleanName := cleanFuncNameJs(gi.id, funcName(api.Spec.CamelId))
			writeApiDeclWithName(&decl, api, cleanName)
			writeln(&b, "%s", indent(decl.String(), "  "))
		}
		writeln(&b, "}")
		writeln(&b, "")
	}

	// 2. Global ApiSamples class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "class ApiSamples {")
	writeln(&b, "  constructor() {")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.apis) > 0 {
			writeln(&b, "    this.%s = _wrapCallable(new %s());", gi.id, gi.samplesName)
		}
	}
	writeln(&b, "  }")
	writeln(&b, "")
	for idx, api := range apis {
		if idx > 0 {
			writeln(&b, "")
		}
		var decl strings.Builder
		writeApiSampleDecl(&decl, api)
		writeln(&b, "%s", indent(decl.String(), "  "))
	}
	writeln(&b, "}")
	writeln(&b, "")

	// 3. Global Apis class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "class Apis {")
	writeln(&b, "")
	writeln(&b, "  /**")
	writeln(&b, "   * Constructs an Apis client instance.")
	writeln(&b, "   * @param {Services} services - The services manager instance.")
	writeln(&b, "   */")
	writeln(&b, "  constructor(services) {")
	writeln(&b, "    /**")
	writeln(&b, "     * @private")
	writeln(&b, "     * @type {Services}")
	writeln(&b, "     */")
	writeln(&b, "    this._services = services;")
	writeln(&b, "    this.samples = _wrapCallable(new ApiSamples());")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.apis) > 0 {
			writeln(&b, "    this.%s = _wrapCallable(new %s(services));", gi.id, gi.className)
		}
	}
	writeln(&b, "  }")
	writeln(&b, "")

	for idx, api := range apis {
		if idx > 0 {
			writeln(&b, "")
		}
		var decl strings.Builder
		writeApiDecl(&decl, api)
		writeln(&b, "%s", indent(decl.String(), "  "))
	}
	writeln(&b, "}")
	writeln(&b, "")
	writeln(&b, "export { Apis, ApiSamples, DatasetApis, DatasetApiSamples, IngestApis, IngestApiSamples, PipeApis, PipeApiSamples, TfApis, TfApiSamples, UserApis, UserApiSamples };")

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

	jsBytes, _ := json.Marshal(out)

	writeln(b, "/**")
	writeln(b, " * Sample request for %s", methodName)
	writeln(b, " * @returns {%sReq}", api.Spec.CamelId)
	writeln(b, " */")
	writeln(b, "%s() {", methodName)
	writeln(b, "  return %s;", string(jsBytes))
	writeln(b, "}")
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

	writeln(b, "/**")
	writeln(b, " * %s", schemamold.DescName(api.Spec.Desc))
	writeln(b, " * ")
	writeln(b, " * %s", schemamold.DescSummary(api.Spec.Desc))
	writeln(b, " * ")
	if hasReq {
		paramDesc := ""
		if api.Req.Payload.Head != nil && api.Req.Payload.Head.GoTyp != "" {
			paramDesc = fmt.Sprintf(" - [Go: %s]", api.Req.Payload.Head.GoTyp)
		}
		writeln(b, " * @param {%sReq} req%s", apiId, paramDesc)
	}
	writeln(b, " * @param {ServiceOptions} [opts]")
	returnDesc := ""
	if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.GoTyp != "" {
		returnDesc = fmt.Sprintf(" - [Go: %s]", api.Resp.Payload.Head.GoTyp)
	}
	writeln(b, " * @returns {Promise<import(\"../invoker/invoker.js\").Resp<%sResp>>}%s", apiId, returnDesc)
	writeln(b, " */")

	if hasReq {
		writeln(b, "async %s(req, opts) {", methodName)
	} else {
		writeln(b, "async %s(opts) {", methodName)
	}

	jsPath := strings.TrimPrefix(api.Spec.Path, "/")
	if hasParams {
		jsPath = pathParamRe.ReplaceAllString(jsPath, "${encodeURIComponent(String(req.params.$1))}")
	}

	if api.Spec.Desc != nil && len(api.Spec.Desc.Labels) > 0 {
		var labelKeys []string
		for k := range api.Spec.Desc.Labels {
			labelKeys = append(labelKeys, k)
		}
		sort.Strings(labelKeys)

		writeln(b, "  opts = opts || {};")
		writeln(b, "  opts.labels = {")
		for _, k := range labelKeys {
			writeln(b, "    %q: %q,", k, api.Spec.Desc.Labels[k])
		}
		writeln(b, "    ...(opts.labels || {}),")
		writeln(b, "  };")
	}

	writeln(b, "  return this._services.invoker().invokeResult({")
	writeln(b, "    method: %q,", api.Spec.Method)

	servName := servNameOf(api)
	if servName == "" {
		servName = "decsuite"
	}
	writeln(b, "    url: `${this._services.config().servUrls?.[%q] || \"\"}/%s`,", servName, jsPath)

	if hasQuery {
		writeln(b, "    query: req.query,")
	}
	if hasReqHeaders {
		writeln(b, "    headers: req.headers,")
	}
	if hasPayload {
		writeln(b, "    json: req.payload,")
	}

	writeln(b, "    opts: opts,")

	if api.Spec.Desc != nil && api.Spec.Desc.Labels != nil && api.Spec.Desc.Labels["sinkable"] == "true" {
		writeln(b, "    sinkable: true,")
	}

	writeln(b, "  });")
	writeln(b, "}")
}
