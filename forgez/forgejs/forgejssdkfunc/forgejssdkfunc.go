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
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

func NewSdk() *moldsdkfunc.Parser {
	return moldsdkfunc.New(forgejsschema.NewSdk())
}

func writeln(sb *strings.Builder, msg string, args ...any) {
	_, err := fmt.Fprintf(sb, msg, args...)
	errorz.Check(err)
	_, err = sb.WriteRune('\n')
	errorz.Check(err)
}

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

func funcGroupOf(fn *moldsdkfunc.SdkFunc) string {
	grp := apicollectionz.FuncGroup(fn.Spec.Id)
	if grp != "" {
		return grp
	}
	clean := strings.TrimPrefix(fn.Spec.Id, "product-")
	parts := strings.Split(clean, "-")
	if len(parts) > 0 && parts[0] != "" {
		return parts[0]
	}
	return "unknown"
}

func cleanFuncMethodNameJs(group, fullCamel string) string {
	prefix := "product" + strings.Title(group)
	if strings.HasPrefix(fullCamel, prefix) && len(fullCamel) > len(prefix) {
		rest := fullCamel[len(prefix):]
		return strings.ToLower(rest[0:1]) + rest[1:]
	}
	return fullCamel
}

type funcGroupInfo struct {
	id          string
	className   string
	samplesName string
	funcs       []*moldsdkfunc.SdkFunc
}

func Write(ctx context.Context, sdkFuncs []*moldsdkfunc.SdkFunc) string {
	if len(sdkFuncs) == 0 {
		return ""
	}

	groupsMap := make(map[string]*funcGroupInfo)
	for _, fn := range sdkFuncs {
		grpId := funcGroupOf(fn)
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
	writeln(&b, "export { SdkFuncs, FuncSamples, RelevanceFuncs, RelevanceFuncSamples };")

	return b.String()
}

func writeFuncSampleDecl(b *strings.Builder, fn *moldsdkfunc.SdkFunc) {
	writeFuncSampleDeclWithName(b, fn, funcName(fn.Spec.CamelId, fn.Spec.Version))
}

func writeFuncSampleDeclWithName(b *strings.Builder, fn *moldsdkfunc.SdkFunc, methodName string) {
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

	writeln(b, "/**")
	writeln(b, " * Sample request for %s", methodName)
	writeln(b, " * @returns {%sReq}", fn.Spec.CamelId)
	writeln(b, " */")
	writeln(b, "%s() {", methodName)
	writeln(b, "  return %s;", string(jsBytes))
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

	modelName, ok := strings.CutPrefix(fn.Spec.Id, "product-")
	checker.True(ok, "id does not start with 'product-': %s", fn.Spec.Id)

	switch fn.Spec.Typ {
	case sdkfuncz.TypClientInfer:
		eventApi := "none"
		if fn.Spec.EventApi != "" {
			eventApi = camelz.P(fn.Spec.EventApi).P()
		}
		writeln(&decl, "  const infer = this._services.infer();")
		writeln(&decl, "  const partitions = {")
		if fn.Spec.Version != "" {
			writeln(&decl, "    version: %q,", fn.Spec.Version)
		}
		writeln(&decl, "    ...(req?.partitions || {})")
		writeln(&decl, "  };")
		writeln(&decl, "  const results = await infer.run({")
		writeln(&decl, "    dataset: req.input.dataset,")
		writeln(&decl, "    modelName: %q,", modelName)
		writeln(&decl, "    params: req.input,")
		writeln(&decl, "    partitions: partitions,")
		writeln(&decl, "    sessionId: req.input?.session_id,")
		writeln(&decl, "    userId: req.input?.user_id,")
		writeln(&decl, "    eventApi: %q,", eventApi)
		writeln(&decl, "    serviceOptions: opts,")
		writeln(&decl, "  });")
		writeln(&decl, "  return await infer.selectResults({")
		writeln(&decl, "    dataset: req.input.dataset,")
		writeln(&decl, "    modelName: %q,", modelName)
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
	case sdkfuncz.TypClientQuery:
		writeln(&decl, "  const dash = this._services.dash();")
		writeln(&decl, "  return await dash.query({")
		writeln(&decl, "    dataset: req?.input?.dataset,")
		writeln(&decl, "    dashName: %q,", fn.Spec.Id)
		if fn.Spec.Table != "" {
			writeln(&decl, "    table: %q,", fn.Spec.Table)
		}
		writeln(&decl, "    partitions: {")
		if fn.Spec.Version != "" {
			writeln(&decl, "      version: %q,", fn.Spec.Version)
		}
		writeln(&decl, "      ...(req?.partitions || {})")
		writeln(&decl, "    },")
		writeln(&decl, "    serviceOptions: opts,")
		writeln(&decl, "  });")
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
