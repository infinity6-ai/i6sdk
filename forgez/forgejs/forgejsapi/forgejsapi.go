package forgejsapi

import (
	"context"
	"encoding/json"
	"fmt"
	"regexp"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// NewSdk returns an API parser that maps schema types to JS types.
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

func cleanFuncNameJs(group, fullCamel string) string {
	grpPrefix := strings.ToLower(group)
	if strings.HasPrefix(strings.ToLower(fullCamel), grpPrefix) && len(fullCamel) > len(grpPrefix) {
		rest := fullCamel[len(grpPrefix):]
		return strings.ToLower(rest[0:1]) + rest[1:]
	}
	return fullCamel
}

// MethodName returns the method name of api on its group in the JS SDK (sdk.apis.<group>.<name>).
func MethodName(api *apispecz.Api) string {
	return cleanFuncNameJs(sdkspecz.ApiGroup(api.Spec.Id), funcName(api.Spec.CamelId))
}

type groupInfo struct {
	id          string
	className   string
	samplesName string
	apis        []*apispecz.Api
}

// Write returns the generated JS API client classes for apis. It is WriteV2.
func Write(ctx context.Context, apis []*apispecz.Api) string {
	return WriteV2(ctx, apis)
}

// WriteV2 returns the generated JS API client: one samples class and one client class per group,
// plus the aggregating ApiSamples and Apis classes.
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

func sampleApiJson(api *apispecz.Api) string {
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
	return string(jsBytes)
}

func writeApiSampleDeclWithName(b *strings.Builder, api *apispecz.Api, methodName string) {
	jsStr := sampleApiJson(api)

	writeln(b, "/**")
	writeln(b, " * Sample request for %s", methodName)
	writeln(b, " * @returns {%sReq}", api.Spec.CamelId)
	writeln(b, " */")
	writeln(b, "%s() {", methodName)
	writeln(b, "  return %s;", jsStr)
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

// FlatMethodName returns the flat method name of api on the root Apis client (sdk.apis.<name>).
func FlatMethodName(api *apispecz.Api) string {
	return funcName(api.Spec.CamelId)
}

// GroupClassName returns the class name for a given API group.
func GroupClassName(groupName string) string {
	switch groupName {
	case "dataset":
		return "DatasetApis"
	case "ingest":
		return "IngestApis"
	case "pipe":
		return "PipeApis"
	case "tf":
		return "TfApis"
	case "user":
		return "UserApis"
	case "dummy":
		return "DummyApis"
	default:
		return strings.Title(groupName) + "Apis"
	}
}

// GroupSamplesName returns the samples class name for a given API group.
func GroupSamplesName(groupName string) string {
	switch groupName {
	case "dataset":
		return "DatasetApiSamples"
	case "ingest":
		return "IngestApiSamples"
	case "pipe":
		return "PipeApiSamples"
	case "tf":
		return "TfApiSamples"
	case "user":
		return "UserApiSamples"
	case "dummy":
		return "DummyApiSamples"
	default:
		return strings.Title(groupName) + "ApiSamples"
	}
}

// WriteEndpointFile generates the JavaScript code for a single API endpoint module.
func WriteEndpointFile(ctx context.Context, api *apispecz.Api) string {
	var b strings.Builder
	writeln(&b, "// Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "")

	methodName := MethodName(api)
	apiId := api.Spec.CamelId

	hasParams := api.Req.Params.Head != nil
	hasQuery := api.Req.Query.Head != nil
	hasReqHeaders := api.Req.Headers.Head != nil
	hasPayload := api.Req.Payload.Head != nil
	hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

	writeln(&b, "/**")
	writeln(&b, " * %s", schemamold.DescName(api.Spec.Desc))
	writeln(&b, " * ")
	writeln(&b, " * %s", schemamold.DescSummary(api.Spec.Desc))
	writeln(&b, " * ")
	writeln(&b, " * @param {Services|*} services - The services container or invoker.")
	if hasReq {
		paramDesc := ""
		if api.Req.Payload.Head != nil && api.Req.Payload.Head.GoTyp != "" {
			paramDesc = fmt.Sprintf(" - [Go: %s]", api.Req.Payload.Head.GoTyp)
		}
		writeln(&b, " * @param {%sReq} [req]%s", apiId, paramDesc)
	}
	writeln(&b, " * @param {ServiceOptions} [opts]")
	returnDesc := ""
	if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.GoTyp != "" {
		returnDesc = fmt.Sprintf(" - [Go: %s]", api.Resp.Payload.Head.GoTyp)
	}
	writeln(&b, " * @returns {Promise<import(\"../../../invoker/invoker.js\").Resp<%sResp>>}%s", apiId, returnDesc)
	writeln(&b, " */")

	if hasReq {
		writeln(&b, "export async function call(services, req, opts) {")
	} else {
		writeln(&b, "export async function call(services, opts) {")
	}

	writeln(&b, "  const invoker = typeof services.invoker === \"function\" ? services.invoker() : services;")
	writeln(&b, "  const config = typeof services.config === \"function\" ? services.config() : (services._services ? services._services.config() : {});")
	if hasReq {
		writeln(&b, "  const request = req || {};")
	}

	jsPath := strings.TrimPrefix(api.Spec.Path, "/")
	if hasParams {
		jsPath = pathParamRe.ReplaceAllString(jsPath, "${encodeURIComponent(String((request.params || {}).$1))}")
	}

	if api.Spec.Desc != nil && len(api.Spec.Desc.Labels) > 0 {
		var labelKeys []string
		for k := range api.Spec.Desc.Labels {
			labelKeys = append(labelKeys, k)
		}
		sort.Strings(labelKeys)

		writeln(&b, "  opts = opts || {};")
		writeln(&b, "  opts.labels = {")
		for _, k := range labelKeys {
			writeln(&b, "    %q: %q,", k, api.Spec.Desc.Labels[k])
		}
		writeln(&b, "    ...(opts.labels || {}),")
		writeln(&b, "  };")
	}

	writeln(&b, "  return invoker.invokeResult({")
	writeln(&b, "    method: %q,", api.Spec.Method)

	servName := servNameOf(api)
	if servName == "" {
		servName = "decsuite"
	}
	writeln(&b, "    url: `${config.servUrls?.[%q] || \"\"}/%s`,", servName, jsPath)

	if hasQuery {
		writeln(&b, "    query: request.query,")
	}
	if hasReqHeaders {
		writeln(&b, "    headers: request.headers,")
	}
	if hasPayload {
		writeln(&b, "    json: request.payload,")
	}

	writeln(&b, "    opts: opts,")

	if api.Spec.Desc != nil && api.Spec.Desc.Labels != nil && api.Spec.Desc.Labels["sinkable"] == "true" {
		writeln(&b, "    sinkable: true,")
	}

	writeln(&b, "  });")
	writeln(&b, "}")
	writeln(&b, "")

	// Sample function
	jsStr := sampleApiJson(api)

	writeln(&b, "/**")
	writeln(&b, " * Sample request for %s.", methodName)
	writeln(&b, " * @returns {%sReq}", apiId)
	writeln(&b, " */")
	writeln(&b, "export function sample() {")
	writeln(&b, "  return %s;", jsStr)
	writeln(&b, "}")

	return b.String()
}

// WriteGroupPackage generates the JavaScript code for a group package (apis/<group>/index.js).
func WriteGroupPackage(ctx context.Context, groupName string, apis []*apispecz.Api) string {
	var b strings.Builder
	writeln(&b, "// Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "")

	sortedApis := make([]*apispecz.Api, len(apis))
	copy(sortedApis, apis)
	sort.Slice(sortedApis, func(i, j int) bool {
		return MethodName(sortedApis[i]) < MethodName(sortedApis[j])
	})

	for _, api := range sortedApis {
		mName := MethodName(api)
		writeln(&b, "import * as %sModule from \"./%s.js\";", mName, mName)
	}
	writeln(&b, "")

	writeln(&b, "function _wrapCallable(instance) {")
	writeln(&b, "  const fn = () => instance;")
	writeln(&b, "  Object.setPrototypeOf(fn, instance);")
	writeln(&b, "  return fn;")
	writeln(&b, "}")
	writeln(&b, "")

	className := GroupClassName(groupName)
	samplesName := GroupSamplesName(groupName)

	// 1. Group samples class
	writeln(&b, "export class %s {", samplesName)
	for idx, api := range sortedApis {
		if idx > 0 {
			writeln(&b, "")
		}
		mName := MethodName(api)
		writeln(&b, "  /**")
		writeln(&b, "   * Sample request for %s", mName)
		writeln(&b, "   * @returns {%sReq}", api.Spec.CamelId)
		writeln(&b, "   */")
		writeln(&b, "  %s() {", mName)
		writeln(&b, "    return %sModule.sample();", mName)
		writeln(&b, "  }")
	}
	writeln(&b, "}")
	writeln(&b, "")

	// 2. Group apis class
	writeln(&b, "export class %s {", className)
	writeln(&b, "  /**")
	writeln(&b, "   * Constructs a %s client instance.", groupName)
	writeln(&b, "   * @param {Services} services - The services manager instance.")
	writeln(&b, "   */")
	writeln(&b, "  constructor(services) {")
	writeln(&b, "    /**")
	writeln(&b, "     * @private")
	writeln(&b, "     * @type {Services}")
	writeln(&b, "     */")
	writeln(&b, "    this._services = services;")
	writeln(&b, "    this.samples = _wrapCallable(new %s());", samplesName)
	writeln(&b, "  }")

	for _, api := range sortedApis {
		mName := MethodName(api)
		apiId := api.Spec.CamelId
		hasParams := api.Req.Params.Head != nil
		hasQuery := api.Req.Query.Head != nil
		hasReqHeaders := api.Req.Headers.Head != nil
		hasPayload := api.Req.Payload.Head != nil
		hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

		writeln(&b, "")
		writeln(&b, "  /**")
		writeln(&b, "   * %s", schemamold.DescName(api.Spec.Desc))
		writeln(&b, "   * ")
		writeln(&b, "   * %s", schemamold.DescSummary(api.Spec.Desc))
		writeln(&b, "   * ")
		if hasReq {
			paramDesc := ""
			if api.Req.Payload.Head != nil && api.Req.Payload.Head.GoTyp != "" {
				paramDesc = fmt.Sprintf(" - [Go: %s]", api.Req.Payload.Head.GoTyp)
			}
			writeln(&b, "   * @param {%sReq} [req]%s", apiId, paramDesc)
		}
		writeln(&b, "   * @param {ServiceOptions} [opts]")
		returnDesc := ""
		if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.GoTyp != "" {
			returnDesc = fmt.Sprintf(" - [Go: %s]", api.Resp.Payload.Head.GoTyp)
		}
		writeln(&b, "   * @returns {Promise<import(\"../../invoker/invoker.js\").Resp<%sResp>>}%s", apiId, returnDesc)
		writeln(&b, "   */")

		if hasReq {
			writeln(&b, "  async %s(req, opts) {", mName)
			writeln(&b, "    return %sModule.call(this._services, req, opts);", mName)
			writeln(&b, "  }")
		} else {
			writeln(&b, "  async %s(opts) {", mName)
			writeln(&b, "    return %sModule.call(this._services, opts);", mName)
			writeln(&b, "  }")
		}
	}
	writeln(&b, "}")
	writeln(&b, "")
	writeln(&b, "export { _wrapCallable };")
	writeln(&b, "export default %s;", className)

	return b.String()
}

// WriteRootAggregator generates the JavaScript code for the root API aggregator (apis/index.js).
func WriteRootAggregator(ctx context.Context, apis []*apispecz.Api) string {
	if len(apis) == 0 {
		return ""
	}

	groupsMap := make(map[string][]*apispecz.Api)
	for _, api := range apis {
		grp := sdkspecz.ApiGroup(api.Spec.Id)
		if grp == "" {
			grp = "dummy"
		}
		groupsMap[grp] = append(groupsMap[grp], api)
	}

	var groupIds []string
	for grp := range groupsMap {
		groupIds = append(groupIds, grp)
	}
	sort.Strings(groupIds)

	var b strings.Builder
	writeln(&b, "// Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "")

	for _, grpId := range groupIds {
		className := GroupClassName(grpId)
		samplesName := GroupSamplesName(grpId)
		writeln(&b, "import { %s, %s } from \"./%s/index.js\";", className, samplesName, grpId)
	}
	writeln(&b, "")

	writeln(&b, "function _wrapCallable(instance) {")
	writeln(&b, "  const fn = () => instance;")
	writeln(&b, "  Object.setPrototypeOf(fn, instance);")
	writeln(&b, "  return fn;")
	writeln(&b, "}")
	writeln(&b, "")

	// 1. ApiSamples class
	writeln(&b, "export class ApiSamples {")
	writeln(&b, "  constructor() {")
	for _, grpId := range groupIds {
		samplesName := GroupSamplesName(grpId)
		writeln(&b, "    this.%s = _wrapCallable(new %s());", grpId, samplesName)
	}
	writeln(&b, "  }")

	// Flat sample methods on ApiSamples
	for _, api := range apis {
		grpId := sdkspecz.ApiGroup(api.Spec.Id)
		if grpId == "" {
			grpId = "dummy"
		}
		flatName := FlatMethodName(api)
		groupMethodName := MethodName(api)

		writeln(&b, "")
		writeln(&b, "  /**")
		writeln(&b, "   * Sample request for %s", flatName)
		writeln(&b, "   * @returns {%sReq}", api.Spec.CamelId)
		writeln(&b, "   */")
		writeln(&b, "  %s() {", flatName)
		writeln(&b, "    return this.%s.%s();", grpId, groupMethodName)
		writeln(&b, "  }")
	}
	writeln(&b, "}")
	writeln(&b, "")

	// 2. Apis class
	writeln(&b, "export class Apis {")
	writeln(&b, "  /**")
	writeln(&b, "   * Constructs the root Apis client instance.")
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
		className := GroupClassName(grpId)
		writeln(&b, "    this.%s = _wrapCallable(new %s(services));", grpId, className)
	}
	writeln(&b, "  }")

	// Flat API methods on Apis
	for _, api := range apis {
		grpId := sdkspecz.ApiGroup(api.Spec.Id)
		if grpId == "" {
			grpId = "dummy"
		}
		flatName := FlatMethodName(api)
		groupMethodName := MethodName(api)
		apiId := api.Spec.CamelId

		hasParams := api.Req.Params.Head != nil
		hasQuery := api.Req.Query.Head != nil
		hasReqHeaders := api.Req.Headers.Head != nil
		hasPayload := api.Req.Payload.Head != nil
		hasReq := hasParams || hasQuery || hasReqHeaders || hasPayload

		writeln(&b, "")
		writeln(&b, "  /**")
		writeln(&b, "   * %s", schemamold.DescName(api.Spec.Desc))
		writeln(&b, "   * ")
		writeln(&b, "   * %s", schemamold.DescSummary(api.Spec.Desc))
		writeln(&b, "   * ")
		if hasReq {
			paramDesc := ""
			if api.Req.Payload.Head != nil && api.Req.Payload.Head.GoTyp != "" {
				paramDesc = fmt.Sprintf(" - [Go: %s]", api.Req.Payload.Head.GoTyp)
			}
			writeln(&b, "   * @param {%sReq} [req]%s", apiId, paramDesc)
		}
		writeln(&b, "   * @param {ServiceOptions} [opts]")
		returnDesc := ""
		if api.Resp.Payload.Head != nil && api.Resp.Payload.Head.GoTyp != "" {
			returnDesc = fmt.Sprintf(" - [Go: %s]", api.Resp.Payload.Head.GoTyp)
		}
		writeln(&b, "   * @returns {Promise<import(\"../invoker/invoker.js\").Resp<%sResp>>}%s", apiId, returnDesc)
		writeln(&b, "   */")

		if hasReq {
			writeln(&b, "  async %s(req, opts) {", flatName)
			writeln(&b, "    return this.%s.%s(req, opts);", grpId, groupMethodName)
			writeln(&b, "  }")
		} else {
			writeln(&b, "  async %s(opts) {", flatName)
			writeln(&b, "    return this.%s.%s(opts);", grpId, groupMethodName)
			writeln(&b, "  }")
		}
	}
	writeln(&b, "}")
	writeln(&b, "")

	// Re-exports
	writeln(&b, "export {")
	for _, grpId := range groupIds {
		className := GroupClassName(grpId)
		samplesName := GroupSamplesName(grpId)
		writeln(&b, "  %s, %s,", className, samplesName)
	}
	writeln(&b, "  _wrapCallable,")
	writeln(&b, "};")
	writeln(&b, "export default Apis;")

	return b.String()
}
