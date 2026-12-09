package forgepysdkfunc

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"unicode"

	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/commonz/validation/checker"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgepy/forgepyschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// NewSdk returns an SDK function parser that maps schema types to Python types.
func NewSdk() *moldsdkfunc.Parser {
	return moldsdkfunc.New(forgepyschema.NewSdk())
}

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
			tdfs.Add(&enriched)
			tdfs.Add(&selected)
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

func funcName(funcId string, version string) string {
	name := strings.TrimPrefix(funcId, "sdkFunc")
	res := toSnakeCase(name)
	if version != "" {
		res += "_" + toSnakeCase(version)
	}
	return res
}

func cleanFuncMethodName(group, fullSnake string) string {
	grpPrefix := group + "_"
	if strings.HasPrefix(fullSnake, grpPrefix) && len(fullSnake) > len(grpPrefix) {
		fullSnake = fullSnake[len(grpPrefix):]
		if group != "relevance" {
			fullSnake = strings.TrimSuffix(fullSnake, "_v1")
		}
	}
	return fullSnake
}

// MethodName returns the method name of fn on its group in the Python SDK.
func MethodName(fn *moldsdkfunc.SdkFunc) string {
	return cleanFuncMethodName(sdkspecz.FuncGroup(fn.Spec.Id), funcName(fn.Spec.CamelId, fn.Spec.Version))
}

func hasInputParams(fn *moldsdkfunc.SdkFunc) bool {
	if fn.Req.Input.Head == nil {
		return false
	}
	for _, td := range fn.Typedefs.All() {
		if td.Head.Name != fn.Req.Input.Head.Typ || td.Properties == nil {
			continue
		}
		for _, prop := range td.Properties.All() {
			if prop.Name == "params" {
				return true
			}
		}
	}
	return false
}

type funcGroupInfo struct {
	id          string
	className   string
	samplesName string
	funcs       []*moldsdkfunc.SdkFunc
}

// Write returns the generated Python SDK function client: one samples class and one client class per group,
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
		writeln(&b, "class %s:", gi.samplesName)
		writeln(&b, "    \"\"\"Sample request dictionaries for %s SDK functions.\"\"\"", gi.id)
		writeln(&b, "")
		writeln(&b, "    def __call__(self) -> %q:", gi.samplesName)
		writeln(&b, "        return self")
		for _, fn := range gi.funcs {
			writeln(&b, "")
			var decl strings.Builder
			fullName := funcName(fn.Spec.CamelId, fn.Spec.Version)
			cleanName := cleanFuncMethodName(gi.id, fullName)
			writeFuncSampleDeclWithName(&decl, fn, cleanName)
			writeln(&b, "%s", indent(decl.String(), "    "))
		}
		writeln(&b, "")
		writeln(&b, "")

		// Group funcs class
		writeln(&b, "class %s:", gi.className)
		writeln(&b, "    \"\"\"SDK workflow functions for %s services.\"\"\"", gi.id)
		writeln(&b, "")
		writeln(&b, "    def __init__(self, services: Any) -> None:")
		writeln(&b, "        self._services = services")
		writeln(&b, "        self.samples = %s()", gi.samplesName)
		writeln(&b, "")
		writeln(&b, "    def __call__(self) -> %q:", gi.className)
		writeln(&b, "        return self")
		for _, fn := range gi.funcs {
			writeln(&b, "")
			var decl strings.Builder
			fullName := funcName(fn.Spec.CamelId, fn.Spec.Version)
			cleanName := cleanFuncMethodName(gi.id, fullName)
			writeFuncDeclWithName(&decl, fn, cleanName)
			writeln(&b, "%s", indent(decl.String(), "    "))
		}
		writeln(&b, "")
		writeln(&b, "")
	}

	// 2. Global FuncSamples class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "class FuncSamples:")
	writeln(&b, "    \"\"\"Sample request dictionaries for i6 SDK functions.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self) -> None:")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.funcs) > 0 {
			writeln(&b, "        self.%s = %s()", gi.id, gi.samplesName)
		}
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"FuncSamples\":")
	writeln(&b, "        return self")

	for _, fn := range sdkFuncs {
		writeln(&b, "")
		var decl strings.Builder
		writeFuncSampleDecl(&decl, fn)
		writeln(&b, "%s", indent(decl.String(), "    "))
	}

	// 3. Global SdkFuncs class (aggregates groups and has flat backward-compatible methods)
	writeln(&b, "")
	writeln(&b, "")
	writeln(&b, "class SdkFuncs:")
	writeln(&b, "    \"\"\"Auto-generated SDK workflow functions.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self, services: Any) -> None:")
	writeln(&b, "        self._services = services")
	writeln(&b, "        self.samples = FuncSamples()")
	for _, grpId := range groupIds {
		gi := groupsMap[grpId]
		if len(gi.funcs) > 0 {
			writeln(&b, "        self.%s = %s(services)", gi.id, gi.className)
		}
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"SdkFuncs\":")
	writeln(&b, "        return self")

	for _, fn := range sdkFuncs {
		writeln(&b, "")
		var decl strings.Builder
		writeFuncDecl(&decl, fn)
		writeln(&b, "%s", indent(decl.String(), "    "))
	}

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

	pyLiteral := forgesample.ToPythonLiteral(out)

	writeln(b, "def %s(self) -> Dict[str, Any]:", methodName)
	writeln(b, "    \"\"\"Sample request for %s.\"\"\"", methodName)
	writeln(b, "    return %s", pyLiteral)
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

	isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer

	if isInfer {
		writeln(&decl, "def %s(", methodName)
		writeln(&decl, "    self,")
		writeln(&decl, "    req: %sReq,", funcId)
		writeln(&decl, "    select_results: Optional[Callable[[%sReq, %sOutput], %sSelected]] = None,", funcId, funcId, funcId)
		writeln(&decl, "    opts: Optional[ServiceOptions] = None,")
		writeln(&decl, ") -> %sSelected:", funcId)
	} else if fn.Spec.Typ == sdkfuncz.TypClientQuery {
		writeln(&decl, "def %s(", methodName)
		writeln(&decl, "    self,")
		if hasReq {
			writeln(&decl, "    req: %sReq,", funcId)
		}
		writeln(&decl, "    opts: Optional[ServiceOptions] = None,")
		writeln(&decl, ") -> %sOutput:", funcId)
	} else if hasReq {
		writeln(&decl, "def %s(", methodName)
		writeln(&decl, "    self,")
		writeln(&decl, "    req: %sReq,", funcId)
		writeln(&decl, ") -> Any:")
	} else {
		writeln(&decl, "def %s(self) -> Any:", methodName)
	}

	// Docstring
	var docLines []string
	if fn.Spec.Desc != nil {
		if name := schemamold.DescName(fn.Spec.Desc); name != "" {
			docLines = append(docLines, name)
		}
		if summary := schemamold.DescSummary(fn.Spec.Desc); summary != "" {
			docLines = append(docLines, summary)
		}
	}
	if hasReq {
		docLines = append(docLines, fmt.Sprintf(":param req: %sReq request parameters.", funcId))
	}
	if isInfer {
		docLines = append(docLines, ":param select_results: Optional custom scoring/filtering callback.")
		docLines = append(docLines, ":param opts: Optional per-request execution overrides.")
		docLines = append(docLines, fmt.Sprintf(":return: %sSelected with recommendation results.", funcId))
	} else if fn.Spec.Typ == sdkfuncz.TypClientQuery {
		docLines = append(docLines, ":param opts: Optional per-request execution overrides.")
		docLines = append(docLines, fmt.Sprintf(":return: %sOutput query result.", funcId))
	}
	if len(docLines) > 0 {
		writeln(&decl, "    \"\"\"%s\"\"\"", strings.Join(docLines, "\n\n    "))
	}

	modelName := strings.TrimPrefix(fn.Spec.Id, "product-")

	switch fn.Spec.Typ {
	case sdkfuncz.TypClientInfer:
		if fn.Spec.Id == "infer-metadata" {
			writeln(&decl, "    infer = self._services.infer()")
			writeln(&decl, "    req_input = req.get(\"input\") or {}")
			writeln(&decl, "    partitions = dict(req.get(\"partitions\") or {})")
			writeln(&decl, "    return infer.metadata(req_input.get(\"model_name\"), partitions.get(\"version\", \"v1\"))")
		} else {
			eventApi := "none"
			if fn.Spec.EventApi != "" {
				eventApi = toSnakeCase(camelz.P(fn.Spec.EventApi).P())
			}
			writeln(&decl, "    infer = self._services.infer()")
			writeln(&decl, "    req_input = req.get(\"input\") or {}")
			writeln(&decl, "    partitions = dict(req.get(\"partitions\") or {})")
			if fn.Spec.Version != "" {
				writeln(&decl, "    partitions[\"version\"] = %q", fn.Spec.Version)
			}
			modelLiteral := fmt.Sprintf("%q", modelName)
			if fn.Spec.Id == "infer-run" {
				modelLiteral = fmt.Sprintf("req_input.get(\"model_name\", %q)", modelName)
			}
			writeln(&decl, "    results = infer.run({")
			writeln(&decl, "        \"dataset\": req_input.get(\"dataset\"),")
			writeln(&decl, "        \"model_name\": %s,", modelLiteral)
			writeln(&decl, "        \"params\": req_input.get(\"params\", req_input),")
			writeln(&decl, "        \"partitions\": partitions,")
			writeln(&decl, "        \"session_id\": req_input.get(\"session_id\"),")
			writeln(&decl, "        \"user_id\": req_input.get(\"user_id\"),")
			writeln(&decl, "        \"event_api\": %q,", eventApi)
			writeln(&decl, "        \"service_options\": opts,")
			writeln(&decl, "    })")
			if fn.Spec.Id == "infer-run" {
				writeln(&decl, "    return results")
			} else {
				writeln(&decl, "    return infer.select_results({")
				writeln(&decl, "        \"dataset\": req_input.get(\"dataset\"),")
				writeln(&decl, "        \"model_name\": %s,", modelLiteral)
				writeln(&decl, "        \"partitions\": partitions,")
				writeln(&decl, "        \"req\": req,")
				writeln(&decl, "        \"results\": results,")
				writeln(&decl, "        \"rec_id\": results.get(\"rec_id\") if isinstance(results, dict) else getattr(results, \"rec_id\", None),")
				writeln(&decl, "        \"session_id\": req_input.get(\"session_id\"),")
				writeln(&decl, "        \"user_id\": req_input.get(\"user_id\"),")
				writeln(&decl, "        \"event_api\": %q,", eventApi)
				writeln(&decl, "        \"select_results\": select_results,")
				writeln(&decl, "        \"service_options\": opts,")
				writeln(&decl, "    })")
			}
		}
	case sdkfuncz.TypClientQuery:
		writeln(&decl, "    dash = self._services.dash()")
		writeln(&decl, "    req_input = req.get(\"input\") or {}")
		writeln(&decl, "    partitions = dict(req.get(\"partitions\") or {})")
		if fn.Spec.Version != "" {
			writeln(&decl, "    partitions[\"version\"] = %q", fn.Spec.Version)
		}
		dashLiteral := fmt.Sprintf("%q", fn.Spec.Id)
		if fn.Spec.Id == "dash-query" {
			dashLiteral = fmt.Sprintf("req_input.get(\"dash_name\", %q)", fn.Spec.Id)
		}
		writeln(&decl, "    query_opts: Dict[str, Any] = {")
		writeln(&decl, "        \"dataset\": req_input.get(\"dataset\"),")
		writeln(&decl, "        \"dash_name\": %s,", dashLiteral)
		if fn.Spec.Table != "" {
			writeln(&decl, "        \"table\": %q,", fn.Spec.Table)
		}
		writeln(&decl, "        \"partitions\": partitions,")
		writeln(&decl, "        \"service_options\": opts,")
		writeln(&decl, "    }")
		if hasInputParams(fn) || fn.Spec.Id == "dash-query" {
			writeln(&decl, "    query_opts[\"params\"] = req_input.get(\"params\", req_input)")
		}
		writeln(&decl, "    return dash.query(query_opts)")
	case sdkfuncz.TypClientIngest:
		writeln(&decl, "    ingest = self._services.ingest()")
		writeln(&decl, "    req_input = req.get(\"input\") or {}")
		writeln(&decl, "    partitions = dict(req.get(\"partitions\") or {})")
		writeln(&decl, "    return ingest.upload({")
		writeln(&decl, "        \"dataset\": req_input.get(\"dataset\"),")
		writeln(&decl, "        \"table\": req_input.get(\"table\"),")
		writeln(&decl, "        \"file\": req_input.get(\"file\"),")
		writeln(&decl, "        \"records\": req_input.get(\"records\"),")
		writeln(&decl, "        \"partitions\": partitions,")
		writeln(&decl, "    })")
	case sdkfuncz.TypClientTokens:
		writeln(&decl, "    tokens = self._services.tokens()")
		writeln(&decl, "    req_input = req.get(\"input\") or {}")
		if fn.Spec.Id == "tokens-access" {
			writeln(&decl, "    tok = tokens.get_valid_access_token(skew_seconds=req_input.get(\"skew_seconds\", 0.0))")
			writeln(&decl, "    return {\"access_token\": tok}")
		} else {
			writeln(&decl, "    tok = tokens.get_valid_dataset_access_token(req_input.get(\"dataset\"))")
			writeln(&decl, "    return {\"ingest_token\": tok, \"dataset\": req_input.get(\"dataset\")}")
		}
	case sdkfuncz.TypClientAuth:
		writeln(&decl, "    auth = self._services.auth()")
		writeln(&decl, "    req_input = req.get(\"input\") or {}")
		switch fn.Spec.Id {
		case "auth-sign-in":
			writeln(&decl, "    tok = auth.sign_in(req_input.get(\"email\"), req_input.get(\"password\"))")
			writeln(&decl, "    return tok.to_dict() if hasattr(tok, \"to_dict\") else {\"user_access_token\": getattr(tok, \"user_access_token\", \"\")}")
		case "auth-sign-out":
			writeln(&decl, "    ok = auth.sign_out()")
			writeln(&decl, "    return {\"ok\": ok}")
		case "auth-sign-up":
			writeln(&decl, "    res = auth.sign_up(req_input.get(\"email\"), req_input.get(\"password\"))")
			writeln(&decl, "    return res if isinstance(res, dict) else {\"status\": getattr(res, \"status\", \"ok\")}")
		case "auth-me":
			writeln(&decl, "    me = auth.me()")
			writeln(&decl, "    return me.to_dict() if hasattr(me, \"to_dict\") else (me or {})")
		default:
			writeln(&decl, "    return {}")
		}
	default:
		writeln(&decl, "    return {}")
	}

	b.WriteString(decl.String())
}
