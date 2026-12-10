package forgejssdkfunc

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// NewSdk returns an SDK function parser that maps schema types to JS types.
func NewSdk() *moldsdkfunc.Parser {
	return moldsdkfunc.New(forgejsschema.NewSdk())
}

func writeln(sb *strings.Builder, msg string, args ...any) {
	_, err := fmt.Fprintf(sb, msg, args...)
	errorz.Check(err)
	_, err = sb.WriteRune('\n')
	errorz.Check(err)
}

// ExtractTypedefs returns the request (<id>Req) and response (<id>Resp) typedefs of every function,
// plus the enriched and selected typedefs of client inference functions.
func ExtractTypedefs(sdkFuncs []*moldsdkfunc.SdkFunc) typeastz.Typedefs {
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

func buildSelectedTypedefs(fn *moldsdkfunc.SdkFunc) (typeastz.Typedef, typeastz.Typedef) {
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
func MethodName(fn *moldsdkfunc.SdkFunc) string {
	return cleanFuncMethodNameJs(sdkspecz.FuncGroup(fn.Spec.Id), funcName(fn.Spec.CamelId, fn.Spec.Version))
}

type funcGroupInfo struct {
	id          string
	className   string
	samplesName string
	funcs       []*moldsdkfunc.SdkFunc
}

// Write returns the generated JS SDK function client: one samples class and one client class per group,
// plus the aggregating classes.
func Write(ctx context.Context, sdkFuncs []*moldsdkfunc.SdkFunc) string {
	if len(sdkFuncs) == 0 {
		return ""
	}

	groupsMap := make(map[string]*funcGroupInfo)
	for _, fn := range sdkFuncs {
		grpId := sdkspecz.FuncGroup(fn.Spec.Id)
		checker.True(grpId != "", "sdkfunc %q has no registered group in sdkspecz; please add it to an SdkFunc group in sdkspecz/sdkfuncs.go", fn.Spec.Id)
		gi, ok := groupsMap[grpId]
		if !ok {
			gi = &funcGroupInfo{
				id:          grpId,
				className:   strings.Title(grpId) + "Funcs",
				samplesName: strings.Title(grpId) + "FuncSamples",
			}
			groupsMap[grpId] = gi
		}
		gi.funcs = append(gi.funcs, fn)
	}

	var groupIds []string
	for grpId := range groupsMap {
		groupIds = append(groupIds, grpId)
	}
	sort.Strings(groupIds)

	var b strings.Builder

	// 1. Emit group samples and group func classes
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.funcs) == 0 {
			continue
		}

		// Group samples class
		writeln(&b, "class %s {", gi.samplesName)
		for idx, fn := range gi.funcs {
			if idx > 0 {
				writeln(&b, "")
			}
			var decl strings.Builder
			fullName := funcName(fn.Spec.CamelId, fn.Spec.Version)
			cleanName := cleanFuncMethodNameJs(gi.id, fullName)
			writeFuncSampleDeclWithName(&decl, fn, cleanName)
			writeln(&b, "%s", indent(decl.String(), "  "))
		}
		writeln(&b, "}")
		writeln(&b, "")

		// Group funcs class
		writeln(&b, "class %s {", gi.className)
		writeln(&b, "  /**")
		writeln(&b, "   * Constructs a %s client instance.", gi.className)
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
		for idx, fn := range gi.funcs {
			if idx > 0 {
				writeln(&b, "")
			}
			var decl strings.Builder
			fullName := funcName(fn.Spec.CamelId, fn.Spec.Version)
			cleanName := cleanFuncMethodNameJs(gi.id, fullName)
			writeFuncDeclWithName(&decl, fn, cleanName)
			writeln(&b, "%s", indent(decl.String(), "  "))
		}
		writeln(&b, "}")
		writeln(&b, "")
	}

	// 2. Global FuncSamples class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "class FuncSamples {")
	writeln(&b, "  constructor() {")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.funcs) > 0 {
			writeln(&b, "    this.%s = _wrapCallable(new %s());", gi.id, gi.samplesName)
		}
	}
	writeln(&b, "  }")
	writeln(&b, "")
	for idx, fn := range sdkFuncs {
		if idx > 0 {
			writeln(&b, "")
		}
		var decl strings.Builder
		writeFuncSampleDecl(&decl, fn)
		writeln(&b, "%s", indent(decl.String(), "  "))
	}
	writeln(&b, "}")
	writeln(&b, "")

	// 3. Global SdkFuncs class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "class SdkFuncs {")
	writeln(&b, "")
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
		gi := groupsMap[grpId]
		if len(gi.funcs) > 0 {
			writeln(&b, "    this.%s = _wrapCallable(new %s(services));", gi.id, gi.className)
		}
	}
	writeln(&b, "  }")
	writeln(&b, "")

	for idx, fn := range sdkFuncs {
		if idx > 0 {
			writeln(&b, "")
		}
		var decl strings.Builder
		writeFuncDecl(&decl, fn)
		writeln(&b, "%s", indent(decl.String(), "  "))
	}
	writeln(&b, "}")
	writeln(&b, "")
	var exportClasses []string
	exportClasses = append(exportClasses, "SdkFuncs", "FuncSamples")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		exportClasses = append(exportClasses, gi.className, gi.samplesName)
	}
	writeln(&b, "export { %s };", strings.Join(exportClasses, ", "))

	return b.String()
}

func writeFuncSampleDecl(b *strings.Builder, fn *moldsdkfunc.SdkFunc) {
	writeFuncSampleDeclWithName(b, fn, funcName(fn.Spec.CamelId, fn.Spec.Version))
}

func sampleFuncJson(fn *moldsdkfunc.SdkFunc) string {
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

func writeFuncSampleDeclWithName(b *strings.Builder, fn *moldsdkfunc.SdkFunc, methodName string) {
	jsStr := sampleFuncJson(fn)

	writeln(b, "/**")
	writeln(b, " * Sample request for %s", methodName)
	writeln(b, " * @returns {%sReq}", fn.Spec.CamelId)
	writeln(b, " */")
	writeln(b, "%s() {", methodName)
	writeln(b, "  return %s;", jsStr)
	writeln(b, "}")
}

func writeFuncDecl(b *strings.Builder, fn *moldsdkfunc.SdkFunc) {
	writeFuncDeclWithName(b, fn, funcName(fn.Spec.CamelId, fn.Spec.Version))
}

func writeFuncDeclWithName(b *strings.Builder, fn *moldsdkfunc.SdkFunc, methodName string) {
	var decl strings.Builder
	funcId := fn.Spec.CamelId

	hasInput := fn.Req.Input.Head != nil
	hasPartitions := fn.Req.Partitions.Head != nil
	hasReq := hasInput || hasPartitions

	writeln(&decl, "/**")
	if fn.Spec.Desc != nil {
		writeln(&decl, " * %s", schemamold.DescName(fn.Spec.Desc))
		writeln(&decl, " * ")
		writeln(&decl, " * %s", schemamold.DescSummary(fn.Spec.Desc))
		writeln(&decl, " * ")
	}
	if hasReq {
		paramDesc := ""
		if fn.Req.Input.Head != nil && fn.Req.Input.Head.GoTyp != "" {
			paramDesc = fmt.Sprintf(" - [Go: %s]", fn.Req.Input.Head.GoTyp)
		}
		writeln(&decl, " * @param {%sReq} req%s", funcId, paramDesc)
	}
	isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer
	if isInfer {
		writeln(&decl, " * @param {(req: %sReq, results: %sOutput) => Promise<%sSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped", funcId, funcId, funcId)
		writeln(&decl, " * @param {ServiceOptions} [opts]")
		writeln(&decl, " * @returns {Promise<%sSelected>}", funcId)
	} else {
		returnDesc := ""
		if fn.Resp.Output.Head != nil && fn.Resp.Output.Head.GoTyp != "" {
			returnDesc = fmt.Sprintf(" - [Go: %s]", fn.Resp.Output.Head.GoTyp)
		}
		writeln(&decl, " * @param {ServiceOptions} [opts]")
		writeln(&decl, " * @returns {Promise<%sOutput>}%s", funcId, returnDesc)
	}
	writeln(&decl, " */")

	if isInfer {
		writeln(&decl, "async %s(req, selectResults, opts) {", methodName)
	} else if hasReq {
		writeln(&decl, "async %s(req, opts) {", methodName)
	} else {
		writeln(&decl, "async %s(opts) {", methodName)
	}

	modelName := strings.TrimPrefix(fn.Spec.Id, "product-")

	switch fn.Spec.Typ {
	case sdkfuncz.TypClientInfer:
		if fn.Spec.Id == "infer-metadata" {
			writeln(&decl, "  const infer = this._services.infer();")
			writeln(&decl, "  return await infer.metadata(req?.input?.model_name, req?.partitions?.version || \"v1\");")
		} else {
			eventApi := "none"
			if fn.Spec.EventApi != "" {
				eventApi = camelz.P(fn.Spec.EventApi).C()
			}
			writeln(&decl, "  const infer = this._services.infer();")
			writeln(&decl, "  const partitions = {")
			if fn.Spec.Version != "" {
				writeln(&decl, "    version: %q,", fn.Spec.Version)
			}
			writeln(&decl, "    ...(req?.partitions || {})")
			writeln(&decl, "  };")
			modelLiteral := fmt.Sprintf("%q", modelName)
			if fn.Spec.Id == "infer-run" {
				modelLiteral = fmt.Sprintf("req?.input?.model_name || %q", modelName)
			}
			writeln(&decl, "  const results = await infer.run({")
			writeln(&decl, "    dataset: req.input.dataset,")
			writeln(&decl, "    modelName: %s,", modelLiteral)
			writeln(&decl, "    params: req.input,")
			writeln(&decl, "    partitions: partitions,")
			writeln(&decl, "    sessionId: req.input?.session_id,")
			writeln(&decl, "    userId: req.input?.user_id,")
			writeln(&decl, "    eventApi: %q,", eventApi)
			writeln(&decl, "    serviceOptions: opts,")
			writeln(&decl, "  });")
			if fn.Spec.Id == "infer-run" {
				writeln(&decl, "  return results;")
			} else {
				writeln(&decl, "  return await infer.selectResults({")
				writeln(&decl, "    dataset: req.input.dataset,")
				writeln(&decl, "    modelName: %s,", modelLiteral)
				writeln(&decl, "    partitions: partitions,")
				writeln(&decl, "    req: req,")
				writeln(&decl, "    results: results,")
				writeln(&decl, "    recId: results.rec_id,")
				writeln(&decl, "    sessionId: req.input?.session_id,")
				writeln(&decl, "    userId: req.input?.user_id,")
				writeln(&decl, "    eventApi: %q,", eventApi)
				writeln(&decl, "    selectResults: selectResults,")
				writeln(&decl, "    serviceOptions: opts,")
				writeln(&decl, "  });")
			}
		}
	case sdkfuncz.TypClientQuery:
		dashLiteral := fmt.Sprintf("%q", fn.Spec.Id)
		if fn.Spec.Id == "dash-query" {
			dashLiteral = fmt.Sprintf("req?.input?.dash_name || %q", fn.Spec.Id)
		}
		writeln(&decl, "  const dash = this._services.dash();")
		writeln(&decl, "  return await dash.query({")
		writeln(&decl, "    dataset: req?.input?.dataset,")
		writeln(&decl, "    dashName: %s,", dashLiteral)
		if fn.Spec.Table != "" {
			writeln(&decl, "    table: %q,", fn.Spec.Table)
		}
		writeln(&decl, "    partitions: {")
		if fn.Spec.Version != "" {
			writeln(&decl, "      version: %q,", fn.Spec.Version)
		}
		writeln(&decl, "      ...(req?.partitions || {})")
		writeln(&decl, "    },")
		writeln(&decl, "    params: req?.input,")
		writeln(&decl, "    serviceOptions: opts,")
		writeln(&decl, "  });")
	case sdkfuncz.TypClientIngest:
		writeln(&decl, "  const ingest = this._services.ingest();")
		writeln(&decl, "  return await ingest.upload(req?.input || {});")
	case sdkfuncz.TypClientTokens:
		writeln(&decl, "  const tokens = this._services.tokens();")
		if fn.Spec.Id == "tokens-access" {
			writeln(&decl, "  const token = await tokens.getValidAccessToken();")
			writeln(&decl, "  return { access_token: token };")
		} else {
			writeln(&decl, "  const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || \"\");")
			writeln(&decl, "  return { ingest_token: token, dataset: req?.input?.dataset || \"\" };")
		}
	case sdkfuncz.TypClientAuth:
		writeln(&decl, "  const auth = this._services.auth();")
		switch fn.Spec.Id {
		case "auth-sign-in":
			writeln(&decl, "  return await auth.signIn(req?.input?.email || \"\", req?.input?.password || \"\");")
		case "auth-sign-out":
			writeln(&decl, "  return await auth.signOut();")
		case "auth-sign-up":
			writeln(&decl, "  return await auth.signUp(req?.input?.email || \"\", req?.input?.password || \"\");")
		case "auth-me":
			writeln(&decl, "  return await auth.me();")
		default:
			writeln(&decl, "  return {};")
		}
	default:
		writeln(&decl, "  return {};")
	}

	writeln(&decl, "}")
	b.WriteString(decl.String())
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

// FlatMethodName returns the flat method name of fn on the root SdkFuncs client (sdk.funcs.<name>).
func FlatMethodName(fn *moldsdkfunc.SdkFunc) string {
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

// WriteFuncFile generates the JavaScript code for a single SDK workflow module.
func WriteFuncFile(ctx context.Context, fn *moldsdkfunc.SdkFunc) string {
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
func WriteGroupPackage(ctx context.Context, groupName string, funcs []*moldsdkfunc.SdkFunc) string {
	var b strings.Builder
	writeln(&b, "// Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "")

	sortedFuncs := make([]*moldsdkfunc.SdkFunc, len(funcs))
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
func WriteRootAggregator(ctx context.Context, funcs []*moldsdkfunc.SdkFunc) string {
	if len(funcs) == 0 {
		return ""
	}

	groupsMap := make(map[string][]*moldsdkfunc.SdkFunc)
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
