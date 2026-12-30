package forgejssdkfunc

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgedash"
	"github.com/infinity6-ai/i6sdk/forgez/forgeinfer"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

func funcGroup(id string) string {
	grp, ok := sdkspecz.FindDashFuncGroup(id)
	if !ok {
		grp, ok = sdkspecz.FindInferFuncGroup(id)
	}
	if !ok || grp == "" {
		return "relevance"
	}
	return grp
}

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
		hasParams := fn.Req.Params.Head != nil
		hasReq := hasInput || hasPartitions || hasParams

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
			if hasParams {
				reqTypedef.Properties.Add(typeastz.Tuple{Typ: fn.Req.Params.Head.Typ, GoTyp: fn.Req.Params.Head.GoTyp, Name: "params"})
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

		if fn.Spec.Typ == forgesdkfunc.TypClientInfer {
			enriched, selected := forgeinfer.BuildSelectedTypedefs(fn)
			tdfs.Add(&enriched, &selected)
		}
	}
	return tdfs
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
	return cleanFuncMethodNameJs(funcGroup(fn.Spec.Id), funcName(fn.Spec.CamelId, fn.Spec.Version))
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
	if fn.Req.Params.Head != nil {
		out["params"] = forgesample.SampleFromType(fn.Req.Params.Head.Typ, tdfs, visited)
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
	hasParams := fn.Req.Params.Head != nil
	hasReq := hasInput || hasPartitions || hasParams

	isInfer := fn.Spec.Typ == forgesdkfunc.TypClientInfer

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
		preSelectTyp := funcId + "Pre_select"
		if fn.Resp.PreSelect.Head != nil && fn.Resp.PreSelect.Head.Typ != "" {
			preSelectTyp = fn.Resp.PreSelect.Head.Typ
		}
		postSelectTyp := funcId + "Post_select"
		if fn.Resp.PostSelect.Head != nil && fn.Resp.PostSelect.Head.Typ != "" {
			postSelectTyp = fn.Resp.PostSelect.Head.Typ
		}
		selectedTyp := funcId + "Selected"
		outputTyp := funcId + "Output"
		if fn.Resp.Output.Head != nil && fn.Resp.Output.Head.Typ != "" {
			outputTyp = fn.Resp.Output.Head.Typ
		}
		if hasReq {
			writeln(&b, " * @param {(req: %sReq, results: %s) => Promise<%s | %s> | %s | %s} [selectResults]", funcId, preSelectTyp, postSelectTyp, selectedTyp, postSelectTyp, selectedTyp)
		} else {
			writeln(&b, " * @param {(results: %s) => Promise<%s | %s> | %s | %s} [selectResults]", preSelectTyp, postSelectTyp, selectedTyp, postSelectTyp, selectedTyp)
		}
		writeln(&b, " * @param {ServiceOptions} [opts]")
		writeln(&b, " * @returns {Promise<%s>}", outputTyp)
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

	switch fn.Spec.Typ {
	case forgesdkfunc.TypClientInfer:
		forgeinfer.WriteCallBodyJs(&b, fn, "services", "opts", "  ")
	case forgesdkfunc.TypClientQuery:
		forgedash.WriteCallBodyJs(&b, fn, "services", "opts", "  ")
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
	writeln(&b, "    this.samples = new %s();", samplesName)
	writeln(&b, "  }")

	for _, fn := range sortedFuncs {
		mName := MethodName(fn)
		funcId := fn.Spec.CamelId

		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasParams := fn.Req.Params.Head != nil
		hasReq := hasInput || hasPartitions || hasParams

		isInfer := fn.Spec.Typ == forgesdkfunc.TypClientInfer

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
			preSelectTyp := funcId + "Pre_select"
			if fn.Resp.PreSelect.Head != nil && fn.Resp.PreSelect.Head.Typ != "" {
				preSelectTyp = fn.Resp.PreSelect.Head.Typ
			}
			postSelectTyp := funcId + "Post_select"
			if fn.Resp.PostSelect.Head != nil && fn.Resp.PostSelect.Head.Typ != "" {
				postSelectTyp = fn.Resp.PostSelect.Head.Typ
			}
			selectedTyp := funcId + "Selected"
			outputTyp := funcId + "Output"
			if fn.Resp.Output.Head != nil && fn.Resp.Output.Head.Typ != "" {
				outputTyp = fn.Resp.Output.Head.Typ
			}
			if hasReq {
				writeln(&b, "   * @param {(req: %sReq, results: %s) => Promise<%s | %s> | %s | %s} [selectResults]", funcId, preSelectTyp, postSelectTyp, selectedTyp, postSelectTyp, selectedTyp)
			} else {
				writeln(&b, "   * @param {(results: %s) => Promise<%s | %s> | %s | %s} [selectResults]", preSelectTyp, postSelectTyp, selectedTyp, postSelectTyp, selectedTyp)
			}
			writeln(&b, "   * @param {ServiceOptions} [opts]")
			writeln(&b, "   * @returns {Promise<%s>}", outputTyp)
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
	writeln(&b, "export default %s;", className)

	return b.String()
}

// WriteRootAggregator generates the JavaScript code for the root sdkfuncs aggregator (sdkfuncs/index.js).
func WriteRootAggregator(ctx context.Context, funcs []*forgesdkfunc.SdkFunc) string {
	if len(funcs) == 0 {
		return ""
	}

	groupsMap := make(map[string][]*forgesdkfunc.SdkFunc)
	for _, fn := range funcs {
		if fn.Spec.Version == "" {
			panic(fmt.Sprintf("forgejs: func %s has empty version", fn.Spec.Id))
		}
		grp := funcGroup(fn.Spec.Id)
		if grp == "" {
			panic(fmt.Sprintf("forgejs: func %s has empty group", fn.Spec.Id))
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

	// 1. ProductSamples class
	writeln(&b, "export class ProductSamples {")
	writeln(&b, "  constructor() {")
	for _, grpId := range groupIds {
		samplesName := GroupSamplesName(grpId)
		writeln(&b, "    this.%s = new %s();", grpId, samplesName)
	}
	writeln(&b, "  }")
	writeln(&b, "}")
	writeln(&b, "")

	// 2. Product class
	writeln(&b, "export class Product {")
	writeln(&b, "  /**")
	writeln(&b, "   * Constructs a Product domain workflows container.")
	writeln(&b, "   * @param {any} services - The services manager instance.")
	writeln(&b, "   */")
	writeln(&b, "  constructor(services) {")
	writeln(&b, "    this._services = services;")
	for _, grpId := range groupIds {
		className := GroupClassName(grpId)
		writeln(&b, "    this.%s = new %s(services);", grpId, className)
	}
	writeln(&b, "    this.samples = new ProductSamples();")
	writeln(&b, "  }")
	writeln(&b, "}")
	writeln(&b, "")

	writeln(&b, "export {")
	for _, grpId := range groupIds {
		className := GroupClassName(grpId)
		samplesName := GroupSamplesName(grpId)
		writeln(&b, "  %s, %s,", className, samplesName)
	}
	writeln(&b, "};")
	writeln(&b, "export default Product;")

	return b.String()
}
