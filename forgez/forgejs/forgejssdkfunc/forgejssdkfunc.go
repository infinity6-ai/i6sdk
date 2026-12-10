package forgejssdkfunc

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// NewSdk returns an SDK function parser that maps schema types to JS types.
func NewSdk() *forgesdkfunc.Parser {
	return forgesdkfunc.New(forgejsschema.NewSdk())
}

func writeln(sb *strings.Builder, msg string, args ...any) {
	_, err := fmt.Fprintf(sb, msg, args...)
	errorz.Check(err)
	_, err = sb.WriteRune('\n')
	errorz.Check(err)
}

// ExtractTypedefs returns the request (<id>Req) and response (<id>Resp) typedefs of every function,
// plus the enriched and selected typedefs of client inference functions.
func ExtractTypedefs(sdkFuncs []*forgesdkfunc.SdkFunc) typeastz.Typedefs {
	tdfs := typeastz.Typedefs{}
	for _, fn := range sdkFuncs {
		funcId := fn.Spec.CamelId

		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasReq := hasInput || hasPartitions

		if hasReq {
			reqTypedef := typeastz.Typedef{
				Head:       &typeastz.Tuple{Typ: "object", Name: funcId + "Req", Summary: funcId + " Request"},
				Properties: &typeastz.Tuples{},
			}
			if hasInput {
				reqTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Req.Input.Head.Typ, GoTyp: fn.Req.Input.Head.GoTyp, Name: "input"})
			}
			if hasPartitions {
				reqTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Req.Partitions.Head.Typ, GoTyp: fn.Req.Partitions.Head.GoTyp, Name: "partitions"})
			}
			tdfs.Add(&reqTypedef)
		}

		hasOutput := fn.Resp.Output.Head != nil
		respTypedef := typeastz.Typedef{
			Head:       &typeastz.Tuple{Typ: "object", Name: funcId + "Resp", Summary: funcId + " Response"},
			Properties: &typeastz.Tuples{},
		}
		if hasOutput {
			respTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Resp.Output.Head.Typ, GoTyp: fn.Resp.Output.Head.GoTyp, Name: "output"})
		}
		tdfs.Add(&respTypedef)

		if fn.Spec.Typ == sdkfuncz.TypClientInfer {
			enriched, selected := buildSelectedTypedefs(fn)
			tdfs.Add(&enriched, &selected)
		}
	}
	return tdfs
}

func buildSelectedTypedefs(fn *forgesdkfunc.SdkFunc) (typeastz.Typedef, typeastz.Typedef) {
	funcId := fn.Spec.CamelId
	enrichedName := funcId + "OutputResultsElementSkusElementEnriched"
	enriched := typeastz.Typedef{
		Head: &typeastz.Tuple{Typ: "object", Name: enrichedName, Summary: "One recommended sku to show, as picked by selectResults"},
		Properties: typeastz.NewTuples([]typeastz.Tuple{
			{Typ: "string", Name: "sku_id", Summary: "Id of the sku. Required; the only field sent to i6 (in the recshow event)"},
			{Typ: "number", Name: "rating", Summary: "Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from"},
			{Typ: "*", Name: "enriched", Summary: "Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it"},
		}),
	}
	selected := typeastz.Typedef{
		Head: &typeastz.Tuple{Typ: "object", Name: funcId + "Selected", Summary: funcId + " Selected: the skus to show, as returned by selectResults"},
		Properties: typeastz.NewTuples([]typeastz.Tuple{
			{Typ: fmt.Sprintf("Array<%s>", enrichedName), Name: "results", Summary: "Skus to show, in the order selectResults returned them"},
		}),
	}
	return enriched, selected
}

func funcName(funcId string, version string) string {
	name := strings.TrimPrefix(funcId, "sdkFunc")
	res := strings.ToLower(name[0:1]) + name[1:]
	if version != "" {
		res += strings.ToUpper(version[0:1]) + version[1:]
	}
	return res
}

func cleanFuncMethodNameJs(group, fullCamel string) string {
	grpPrefix := strings.ToLower(group)
	if strings.HasPrefix(strings.ToLower(fullCamel), grpPrefix) && len(fullCamel) > len(grpPrefix) {
		rest := fullCamel[len(grpPrefix):]
		return strings.ToLower(rest[0:1]) + rest[1:]
	}
	return fullCamel
}

// MethodName returns the method name of fn on its group in the JS SDK (sdk.funcs.<group>.<name>).
func MethodName(fn *forgesdkfunc.SdkFunc) string {
	return cleanFuncMethodNameJs(sdkspecz.FuncGroup(fn.Spec.Id), funcName(fn.Spec.CamelId, fn.Spec.Version))
}

// FlatMethodName returns the flat method name of fn on the root SdkFuncs client (sdk.funcs.<name>).
func FlatMethodName(fn *forgesdkfunc.SdkFunc) string {
	return funcName(fn.Spec.CamelId, fn.Spec.Version)
}

// GroupClassName returns the class name for a given SdkFunc group.
func GroupClassName(groupName string) string {
	switch groupName {
	case "auth":
		return "AuthFuncs"
	case "dash":
		return "DashFuncs"
	case "infer":
		return "InferFuncs"
	case "ingest":
		return "IngestFuncs"
	case "relevance":
		return "RelevanceFuncs"
	case "tokens":
		return "TokensFuncs"
	default:
		return strings.Title(groupName) + "Funcs"
	}
}

// GroupSamplesName returns the samples class name for a given SdkFunc group.
func GroupSamplesName(groupName string) string {
	switch groupName {
	case "auth":
		return "AuthFuncSamples"
	case "dash":
		return "DashFuncSamples"
	case "infer":
		return "InferFuncSamples"
	case "ingest":
		return "IngestFuncSamples"
	case "relevance":
		return "RelevanceFuncSamples"
	case "tokens":
		return "TokensFuncSamples"
	default:
		return strings.Title(groupName) + "FuncSamples"
	}
}

func sampleFuncJson(fn *forgesdkfunc.SdkFunc) string {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if fn.Req.Input.Head != nil {
		out["input"] = forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)
	}
	if fn.Req.Partitions.Head != nil {
		out["partitions"] = forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)
	}

	jsBytes, _ := json.Marshal(out)
	return string(jsBytes)
}

// WriteFuncFile generates the JavaScript code for a single SDK workflow module.
func WriteFuncFile(ctx context.Context, fn *forgesdkfunc.SdkFunc) string {
	var b strings.Builder
	writeln(&b, "// Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "")

	methodName := MethodName(fn)
	funcId := fn.Spec.CamelId

	hasInput := fn.Req.Input.Head != nil
	hasPartitions := fn.Req.Partitions.Head != nil
	hasReq := hasInput || hasPartitions

	isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer

	writeln(&b, "/**")
	if fn.Spec.Desc != nil {
		writeln(&b, " * %s", schemamold.DescName(fn.Spec.Desc))
		writeln(&b, " * ")
		writeln(&b, " * %s", schemamold.DescSummary(fn.Spec.Desc))
		writeln(&b, " * ")
	}
	writeln(&b, " * @param {Services|*} services - The services container.")
	if hasReq {
		paramDesc := ""
		if fn.Req.Input.Head != nil && fn.Req.Input.Head.GoTyp != "" {
			paramDesc = fmt.Sprintf(" - [Go: %s]", fn.Req.Input.Head.GoTyp)
		}
		writeln(&b, " * @param {%sReq} [req]%s", funcId, paramDesc)
	}
	if isInfer {
		writeln(&b, " * @param {(req: %sReq, results: %sOutput) => Promise<%sSelected>} [selectResults]", funcId, funcId, funcId)
		writeln(&b, " * @param {ServiceOptions} [opts]")
		writeln(&b, " * @returns {Promise<%sSelected>}", funcId)
	} else {
		returnDesc := ""
		if fn.Resp.Output.Head != nil && fn.Resp.Output.Head.GoTyp != "" {
			returnDesc = fmt.Sprintf(" - [Go: %s]", fn.Resp.Output.Head.GoTyp)
		}
		writeln(&b, " * @param {ServiceOptions} [opts]")
		writeln(&b, " * @returns {Promise<%sOutput>}%s", funcId, returnDesc)
	}
	writeln(&b, " */")

	if isInfer {
		writeln(&b, "export async function call(services, req, selectResults, opts) {")
		writeln(&b, "  if (typeof selectResults === \"object\" && opts === undefined) {")
		writeln(&b, "    opts = selectResults;")
		writeln(&b, "    selectResults = undefined;")
		writeln(&b, "  }")
	} else if hasReq {
		writeln(&b, "export async function call(services, req, opts) {")
	} else {
		writeln(&b, "export async function call(services, opts) {")
	}

	modelName := strings.TrimPrefix(fn.Spec.Id, "product-")

	switch fn.Spec.Typ {
	case sdkfuncz.TypClientInfer:
		if fn.Spec.Id == "infer-metadata" {
			writeln(&b, "  const infer = services.infer();")
			writeln(&b, "  return await infer.metadata(req?.input?.model_name, req?.partitions?.version || \"v1\");")
		} else {
			eventApi := "none"
			if fn.Spec.EventApi != "" {
				eventApi = camelz.P(fn.Spec.EventApi).C()
			}
			writeln(&b, "  const infer = services.infer();")
			writeln(&b, "  const partitions = {")
			if fn.Spec.Version != "" {
				writeln(&b, "    version: %q,", fn.Spec.Version)
			}
			writeln(&b, "    ...(req?.partitions || {})")
			writeln(&b, "  };")
			modelLiteral := fmt.Sprintf("%q", modelName)
			if fn.Spec.Id == "infer-run" {
				modelLiteral = fmt.Sprintf("req?.input?.model_name || %q", modelName)
			}
			writeln(&b, "  const results = await infer.run({")
			writeln(&b, "    dataset: req.input.dataset,")
			writeln(&b, "    modelName: %s,", modelLiteral)
			writeln(&b, "    params: req.input,")
			writeln(&b, "    partitions: partitions,")
			writeln(&b, "    sessionId: req.input?.session_id,")
			writeln(&b, "    userId: req.input?.user_id,")
			writeln(&b, "    eventApi: %q,", eventApi)
			writeln(&b, "    serviceOptions: opts,")
			writeln(&b, "  });")
			if fn.Spec.Id == "infer-run" {
				writeln(&b, "  return results;")
			} else {
				writeln(&b, "  return await infer.selectResults({")
				writeln(&b, "    dataset: req.input.dataset,")
				writeln(&b, "    modelName: %s,", modelLiteral)
				writeln(&b, "    partitions: partitions,")
				writeln(&b, "    req: req,")
				writeln(&b, "    results: results,")
				writeln(&b, "    recId: results.rec_id,")
				writeln(&b, "    sessionId: req.input?.session_id,")
				writeln(&b, "    userId: req.input?.user_id,")
				writeln(&b, "    eventApi: %q,", eventApi)
				writeln(&b, "    selectResults: selectResults,")
				writeln(&b, "    serviceOptions: opts,")
				writeln(&b, "  });")
			}
		}
	case sdkfuncz.TypClientQuery:
		dashLiteral := fmt.Sprintf("%q", fn.Spec.Id)
		if fn.Spec.Id == "dash-query" {
			dashLiteral = fmt.Sprintf("req?.input?.dash_name || %q", fn.Spec.Id)
		}
		writeln(&b, "  const dash = services.dash();")
		writeln(&b, "  return await dash.query({")
		writeln(&b, "    dataset: req?.input?.dataset,")
		writeln(&b, "    dashName: %s,", dashLiteral)
		if fn.Spec.Table != "" {
			writeln(&b, "    table: %q,", fn.Spec.Table)
		}
		writeln(&b, "    partitions: {")
		if fn.Spec.Version != "" {
			writeln(&b, "      version: %q,", fn.Spec.Version)
		}
		writeln(&b, "      ...(req?.partitions || {})")
		writeln(&b, "    },")
		writeln(&b, "    params: req?.input,")
		writeln(&b, "    serviceOptions: opts,")
		writeln(&b, "  });")
	case sdkfuncz.TypClientIngest:
		writeln(&b, "  const ingest = services.ingest();")
		writeln(&b, "  return await ingest.upload(req?.input || {});")
	case sdkfuncz.TypClientTokens:
		writeln(&b, "  const tokens = services.tokens();")
		if fn.Spec.Id == "tokens-access" {
			writeln(&b, "  const token = await tokens.getValidAccessToken();")
			writeln(&b, "  return { access_token: token };")
		} else {
			writeln(&b, "  const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || \"\");")
			writeln(&b, "  return { ingest_token: token, dataset: req?.input?.dataset || \"\" };")
		}
	case sdkfuncz.TypClientAuth:
		writeln(&b, "  const auth = services.auth();")
		switch fn.Spec.Id {
		case "auth-sign-in":
			writeln(&b, "  return await auth.signIn(req?.input?.email || \"\", req?.input?.password || \"\");")
		case "auth-sign-out":
			writeln(&b, "  return await auth.signOut();")
		case "auth-sign-up":
			writeln(&b, "  return await auth.signUp(req?.input?.email || \"\", req?.input?.password || \"\");")
		case "auth-me":
			writeln(&b, "  return await auth.me();")
		default:
			writeln(&b, "  return {};")
		}
	default:
		writeln(&b, "  return {};")
	}

	writeln(&b, "}")
	writeln(&b, "")

	// Sample function
	jsStr := sampleFuncJson(fn)
	writeln(&b, "/**")
	writeln(&b, " * Sample request for %s.", methodName)
	writeln(&b, " * @returns {%sReq}", funcId)
	writeln(&b, " */")
	writeln(&b, "export function sample() {")
	writeln(&b, "  return %s;", jsStr)
	writeln(&b, "}")

	return b.String()
}

// WriteGroupPackage generates the JavaScript code for a group package (sdkfuncs/<group>/index.js).
func WriteGroupPackage(ctx context.Context, groupName string, funcs []*forgesdkfunc.SdkFunc) string {
	var b strings.Builder
	writeln(&b, "// Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "")

	sortedFuncs := make([]*forgesdkfunc.SdkFunc, len(funcs))
	copy(sortedFuncs, funcs)
	sort.Slice(sortedFuncs, func(i, j int) bool {
		return MethodName(sortedFuncs[i]) < MethodName(sortedFuncs[j])
	})

	for _, fn := range sortedFuncs {
		mName := MethodName(fn)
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
	for idx, fn := range sortedFuncs {
		if idx > 0 {
			writeln(&b, "")
		}
		mName := MethodName(fn)
		writeln(&b, "  /**")
		writeln(&b, "   * Sample request for %s", mName)
		writeln(&b, "   * @returns {%sReq}", fn.Spec.CamelId)
		writeln(&b, "   */")
		writeln(&b, "  %s() {", mName)
		writeln(&b, "    return %sModule.sample();", mName)
		writeln(&b, "  }")
	}
	writeln(&b, "}")
	writeln(&b, "")

	// 2. Group funcs class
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

	for _, fn := range sortedFuncs {
		mName := MethodName(fn)
		funcId := fn.Spec.CamelId

		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasReq := hasInput || hasPartitions

		isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer

		writeln(&b, "")
		writeln(&b, "  /**")
		if fn.Spec.Desc != nil {
			writeln(&b, "   * %s", schemamold.DescName(fn.Spec.Desc))
			writeln(&b, "   * ")
			writeln(&b, "   * %s", schemamold.DescSummary(fn.Spec.Desc))
			writeln(&b, "   * ")
		}
		if hasReq {
			paramDesc := ""
			if fn.Req.Input.Head != nil && fn.Req.Input.Head.GoTyp != "" {
				paramDesc = fmt.Sprintf(" - [Go: %s]", fn.Req.Input.Head.GoTyp)
			}
			writeln(&b, "   * @param {%sReq} [req]%s", funcId, paramDesc)
		}
		if isInfer {
			writeln(&b, "   * @param {(req: %sReq, results: %sOutput) => Promise<%sSelected>} [selectResults]", funcId, funcId, funcId)
			writeln(&b, "   * @param {ServiceOptions} [opts]")
			writeln(&b, "   * @returns {Promise<%sSelected>}", funcId)
		} else {
			returnDesc := ""
			if fn.Resp.Output.Head != nil && fn.Resp.Output.Head.GoTyp != "" {
				returnDesc = fmt.Sprintf(" - [Go: %s]", fn.Resp.Output.Head.GoTyp)
			}
			writeln(&b, "   * @param {ServiceOptions} [opts]")
			writeln(&b, "   * @returns {Promise<%sOutput>}%s", funcId, returnDesc)
		}
		writeln(&b, "   */")

		if isInfer {
			writeln(&b, "  async %s(req, selectResults, opts) {", mName)
			writeln(&b, "    return %sModule.call(this._services, req, selectResults, opts);", mName)
			writeln(&b, "  }")
		} else if hasReq {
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

// WriteRootAggregator generates the JavaScript code for the root SdkFuncs aggregator (sdkfuncs/index.js).
func WriteRootAggregator(ctx context.Context, funcs []*forgesdkfunc.SdkFunc) string {
	if len(funcs) == 0 {
		return ""
	}

	groupsMap := make(map[string][]*forgesdkfunc.SdkFunc)
	for _, fn := range funcs {
		grp := sdkspecz.FuncGroup(fn.Spec.Id)
		if grp == "" {
			grp = "relevance"
		}
		groupsMap[grp] = append(groupsMap[grp], fn)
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

	// 1. FuncSamples class
	writeln(&b, "export class FuncSamples {")
	writeln(&b, "  constructor() {")
	for _, grpId := range groupIds {
		samplesName := GroupSamplesName(grpId)
		writeln(&b, "    this.%s = _wrapCallable(new %s());", grpId, samplesName)
	}
	writeln(&b, "  }")

	// Flat sample methods on FuncSamples
	for _, fn := range funcs {
		grpId := sdkspecz.FuncGroup(fn.Spec.Id)
		if grpId == "" {
			grpId = "relevance"
		}
		flatName := FlatMethodName(fn)
		groupMethodName := MethodName(fn)

		writeln(&b, "")
		writeln(&b, "  /**")
		writeln(&b, "   * Sample request for %s", flatName)
		writeln(&b, "   * @returns {%sReq}", fn.Spec.CamelId)
		writeln(&b, "   */")
		writeln(&b, "  %s() {", flatName)
		writeln(&b, "    return this.%s.%s();", grpId, groupMethodName)
		writeln(&b, "  }")
	}
	writeln(&b, "}")
	writeln(&b, "")

	// 2. SdkFuncs class
	writeln(&b, "export class SdkFuncs {")
	writeln(&b, "  /**")
	writeln(&b, "   * Constructs an SdkFuncs instance.")
	writeln(&b, "   * @param {Services} services - The services manager instance.")
	writeln(&b, "   */")
	writeln(&b, "  constructor(services) {")
	writeln(&b, "    /**")
	writeln(&b, "     * @private")
	writeln(&b, "     * @type {Services}")
	writeln(&b, "     */")
	writeln(&b, "    this._services = services;")
	writeln(&b, "    this.samples = _wrapCallable(new FuncSamples());")
	for _, grpId := range groupIds {
		className := GroupClassName(grpId)
		writeln(&b, "    this.%s = _wrapCallable(new %s(services));", grpId, className)
	}
	writeln(&b, "  }")

	// Flat workflow methods on SdkFuncs
	for _, fn := range funcs {
		grpId := sdkspecz.FuncGroup(fn.Spec.Id)
		if grpId == "" {
			grpId = "relevance"
		}
		flatName := FlatMethodName(fn)
		groupMethodName := MethodName(fn)
		funcId := fn.Spec.CamelId

		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasReq := hasInput || hasPartitions

		isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer

		writeln(&b, "")
		writeln(&b, "  /**")
		if fn.Spec.Desc != nil {
			writeln(&b, "   * %s", schemamold.DescName(fn.Spec.Desc))
			writeln(&b, "   * ")
			writeln(&b, "   * %s", schemamold.DescSummary(fn.Spec.Desc))
			writeln(&b, "   * ")
		}
		if hasReq {
			paramDesc := ""
			if fn.Req.Input.Head != nil && fn.Req.Input.Head.GoTyp != "" {
				paramDesc = fmt.Sprintf(" - [Go: %s]", fn.Req.Input.Head.GoTyp)
			}
			writeln(&b, "   * @param {%sReq} [req]%s", funcId, paramDesc)
		}
		if isInfer {
			writeln(&b, "   * @param {(req: %sReq, results: %sOutput) => Promise<%sSelected>} [selectResults]", funcId, funcId, funcId)
			writeln(&b, "   * @param {ServiceOptions} [opts]")
			writeln(&b, "   * @returns {Promise<%sSelected>}", funcId)
		} else {
			returnDesc := ""
			if fn.Resp.Output.Head != nil && fn.Resp.Output.Head.GoTyp != "" {
				returnDesc = fmt.Sprintf(" - [Go: %s]", fn.Resp.Output.Head.GoTyp)
			}
			writeln(&b, "   * @param {ServiceOptions} [opts]")
			writeln(&b, "   * @returns {Promise<%sOutput>}%s", funcId, returnDesc)
		}
		writeln(&b, "   */")

		if isInfer {
			writeln(&b, "  async %s(req, selectResults, opts) {", flatName)
			writeln(&b, "    return this.%s.%s(req, selectResults, opts);", grpId, groupMethodName)
			writeln(&b, "  }")
		} else if hasReq {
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
	writeln(&b, "export default SdkFuncs;")

	return b.String()
}
