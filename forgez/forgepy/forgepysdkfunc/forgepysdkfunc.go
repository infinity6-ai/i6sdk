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

func groupClassName(group string) string {
	return strings.Title(group) + "Funcs"
}

func groupSamplesName(group string) string {
	return strings.Title(group) + "FuncSamples"
}

func funcSampleLiteral(fn *moldsdkfunc.SdkFunc) string {
	tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
	visited := make(map[string]bool)

	out := make(map[string]any)
	if fn.Req.Input.Head != nil {
		out["input"] = forgesample.SampleFromType(fn.Req.Input.Head.Typ, tdfs, visited)
	}
	if fn.Req.Partitions.Head != nil {
		out["partitions"] = forgesample.SampleFromType(fn.Req.Partitions.Head.Typ, tdfs, visited)
	}

	return forgesample.ToPythonLiteral(out)
}

func writeFuncDocstring(b *strings.Builder, fn *moldsdkfunc.SdkFunc, indentStr string) {
	funcId := fn.Spec.CamelId
	hasInput := fn.Req.Input.Head != nil
	hasPartitions := fn.Req.Partitions.Head != nil
	hasReq := hasInput || hasPartitions
	isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer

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
		writeln(b, "%s\"\"\"%s\"\"\"", indentStr, strings.Join(docLines, "\n\n"+indentStr))
	}
}

func writeFuncCallBody(b *strings.Builder, fn *moldsdkfunc.SdkFunc, servicesVar, optsVar, indentStr string) {
	modelName := strings.TrimPrefix(fn.Spec.Id, "product-")

	switch fn.Spec.Typ {
	case sdkfuncz.TypClientInfer:
		if fn.Spec.Id == "infer-metadata" {
			writeln(b, "%sinfer = %s.infer()", indentStr, servicesVar)
			writeln(b, "%sreq = req or {}", indentStr)
			writeln(b, "%sreq_input = req.get(\"input\") or {}", indentStr)
			writeln(b, "%spartitions = dict(req.get(\"partitions\") or {})", indentStr)
			writeln(b, "%sreturn infer.metadata(req_input.get(\"model_name\"), partitions.get(\"version\", \"v1\"))", indentStr)
		} else {
			eventApi := "none"
			if fn.Spec.EventApi != "" {
				eventApi = toSnakeCase(camelz.P(fn.Spec.EventApi).P())
			}
			writeln(b, "%sinfer = %s.infer()", indentStr, servicesVar)
			writeln(b, "%sreq = req or {}", indentStr)
			writeln(b, "%sreq_input = req.get(\"input\") or {}", indentStr)
			writeln(b, "%spartitions = dict(req.get(\"partitions\") or {})", indentStr)
			if fn.Spec.Version != "" {
				writeln(b, "%spartitions[\"version\"] = %q", indentStr, fn.Spec.Version)
			}
			modelLiteral := fmt.Sprintf("%q", modelName)
			if fn.Spec.Id == "infer-run" {
				modelLiteral = fmt.Sprintf("req_input.get(\"model_name\", %q)", modelName)
			}
			writeln(b, "%sresults = infer.run({", indentStr)
			writeln(b, "%s    \"dataset\": req_input.get(\"dataset\"),", indentStr)
			writeln(b, "%s    \"model_name\": %s,", indentStr, modelLiteral)
			writeln(b, "%s    \"params\": req_input.get(\"params\", req_input),", indentStr)
			writeln(b, "%s    \"partitions\": partitions,", indentStr)
			writeln(b, "%s    \"session_id\": req_input.get(\"session_id\"),", indentStr)
			writeln(b, "%s    \"user_id\": req_input.get(\"user_id\"),", indentStr)
			writeln(b, "%s    \"event_api\": %q,", indentStr, eventApi)
			writeln(b, "%s    \"service_options\": %s,", indentStr, optsVar)
			writeln(b, "%s})", indentStr)
			if fn.Spec.Id == "infer-run" {
				writeln(b, "%sreturn results", indentStr)
			} else {
				writeln(b, "%sreturn infer.select_results({", indentStr)
				writeln(b, "%s    \"dataset\": req_input.get(\"dataset\"),", indentStr)
				writeln(b, "%s    \"model_name\": %s,", indentStr, modelLiteral)
				writeln(b, "%s    \"partitions\": partitions,", indentStr)
				writeln(b, "%s    \"req\": req,", indentStr)
				writeln(b, "%s    \"results\": results,", indentStr)
				writeln(b, "%s    \"rec_id\": results.get(\"rec_id\") if isinstance(results, dict) else getattr(results, \"rec_id\", None),", indentStr)
				writeln(b, "%s    \"session_id\": req_input.get(\"session_id\"),", indentStr)
				writeln(b, "%s    \"user_id\": req_input.get(\"user_id\"),", indentStr)
				writeln(b, "%s    \"event_api\": %q,", indentStr, eventApi)
				writeln(b, "%s    \"select_results\": select_results,", indentStr)
				writeln(b, "%s    \"service_options\": %s,", indentStr, optsVar)
				writeln(b, "%s})", indentStr)
			}
		}
	case sdkfuncz.TypClientQuery:
		writeln(b, "%sdash = %s.dash()", indentStr, servicesVar)
		writeln(b, "%sreq = req or {}", indentStr)
		writeln(b, "%sreq_input = req.get(\"input\") or {}", indentStr)
		writeln(b, "%spartitions = dict(req.get(\"partitions\") or {})", indentStr)
		if fn.Spec.Version != "" {
			writeln(b, "%spartitions[\"version\"] = %q", indentStr, fn.Spec.Version)
		}
		dashLiteral := fmt.Sprintf("%q", fn.Spec.Id)
		if fn.Spec.Id == "dash-query" {
			dashLiteral = fmt.Sprintf("req_input.get(\"dash_name\", %q)", fn.Spec.Id)
		}
		writeln(b, "%squery_opts: Dict[str, Any] = {", indentStr)
		writeln(b, "%s    \"dataset\": req_input.get(\"dataset\"),", indentStr)
		writeln(b, "%s    \"dash_name\": %s,", indentStr, dashLiteral)
		if fn.Spec.Table != "" {
			writeln(b, "%s    \"table\": %q,", indentStr, fn.Spec.Table)
		}
		writeln(b, "%s    \"partitions\": partitions,", indentStr)
		writeln(b, "%s    \"service_options\": %s,", indentStr, optsVar)
		writeln(b, "%s}", indentStr)
		if hasInputParams(fn) || fn.Spec.Id == "dash-query" {
			writeln(b, "%squery_opts[\"params\"] = req_input.get(\"params\", req_input)", indentStr)
		}
		writeln(b, "%sreturn dash.query(query_opts)", indentStr)
	case sdkfuncz.TypClientIngest:
		writeln(b, "%singest = %s.ingest()", indentStr, servicesVar)
		writeln(b, "%sreq = req or {}", indentStr)
		writeln(b, "%sreq_input = req.get(\"input\") or {}", indentStr)
		writeln(b, "%spartitions = dict(req.get(\"partitions\") or {})", indentStr)
		writeln(b, "%sreturn ingest.upload({", indentStr)
		writeln(b, "%s    \"dataset\": req_input.get(\"dataset\"),", indentStr)
		writeln(b, "%s    \"table\": req_input.get(\"table\"),", indentStr)
		writeln(b, "%s    \"file\": req_input.get(\"file\"),", indentStr)
		writeln(b, "%s    \"records\": req_input.get(\"records\"),", indentStr)
		writeln(b, "%s    \"partitions\": partitions,", indentStr)
		writeln(b, "%s})", indentStr)
	case sdkfuncz.TypClientTokens:
		writeln(b, "%stokens = %s.tokens()", indentStr, servicesVar)
		writeln(b, "%sreq = req or {}", indentStr)
		writeln(b, "%sreq_input = req.get(\"input\") or {}", indentStr)
		if fn.Spec.Id == "tokens-access" {
			writeln(b, "%stok = tokens.get_valid_access_token(skew_seconds=req_input.get(\"skew_seconds\", 0.0))", indentStr)
			writeln(b, "%sreturn {\"access_token\": tok}", indentStr)
		} else {
			writeln(b, "%stok = tokens.get_valid_dataset_access_token(req_input.get(\"dataset\"))", indentStr)
			writeln(b, "%sreturn {\"ingest_token\": tok, \"dataset\": req_input.get(\"dataset\")}", indentStr)
		}
	case sdkfuncz.TypClientAuth:
		writeln(b, "%sauth = %s.auth()", indentStr, servicesVar)
		writeln(b, "%sreq = req or {}", indentStr)
		writeln(b, "%sreq_input = req.get(\"input\") or {}", indentStr)
		switch fn.Spec.Id {
		case "auth-sign-in":
			writeln(b, "%stok = auth.sign_in(req_input.get(\"email\"), req_input.get(\"password\"))", indentStr)
			writeln(b, "%sreturn tok.to_dict() if hasattr(tok, \"to_dict\") else {\"user_access_token\": getattr(tok, \"user_access_token\", \"\")}", indentStr)
		case "auth-sign-out":
			writeln(b, "%sok = auth.sign_out()", indentStr)
			writeln(b, "%sreturn {\"ok\": ok}", indentStr)
		case "auth-sign-up":
			writeln(b, "%sres = auth.sign_up(req_input.get(\"email\"), req_input.get(\"password\"))", indentStr)
			writeln(b, "%sreturn res if isinstance(res, dict) else {\"status\": getattr(res, \"status\", \"ok\")}", indentStr)
		case "auth-me":
			writeln(b, "%sme = auth.me()", indentStr)
			writeln(b, "%sreturn me.to_dict() if hasattr(me, \"to_dict\") else (me or {})", indentStr)
		default:
			writeln(b, "%sreturn {}", indentStr)
		}
	default:
		writeln(b, "%sreturn {}", indentStr)
	}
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
				className:   groupClassName(grpId),
				samplesName: groupSamplesName(grpId),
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
	writeln(b, "def %s(self) -> Dict[str, Any]:", methodName)
	writeln(b, "    \"\"\"Sample request for %s.\"\"\"", methodName)
	writeln(b, "    return %s", funcSampleLiteral(fn))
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

	writeFuncDocstring(&decl, fn, "    ")
	writeFuncCallBody(&decl, fn, "self._services", "opts", "    ")
	b.WriteString(decl.String())
}

// WriteFuncFile generates the Python code for a single SDK function (sdkfuncs/<group>/<method>.py).
func WriteFuncFile(ctx context.Context, fn *moldsdkfunc.SdkFunc) string {
	cleanName := MethodName(fn)
	funcId := fn.Spec.CamelId
	hasInput := fn.Req.Input.Head != nil
	hasPartitions := fn.Req.Partitions.Head != nil
	hasReq := hasInput || hasPartitions
	isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer

	var b strings.Builder
	writeln(&b, "# Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "\"\"\"Generated workflow module for %s.\"\"\"", cleanName)
	writeln(&b, "")
	writeln(&b, "from __future__ import annotations")
	writeln(&b, "")
	writeln(&b, "from typing import Any, Callable, Dict, List, Optional, Union")
	writeln(&b, "")
	writeln(&b, "from ....invoker import ServiceOptions")
	writeln(&b, "from ...types import *")
	writeln(&b, "")
	writeln(&b, "")

	if isInfer {
		writeln(&b, "def call(")
		writeln(&b, "    services: Any,")
		writeln(&b, "    req: Optional[Union[%sReq, Dict[str, Any]]] = None,", funcId)
		writeln(&b, "    select_results: Optional[Callable[[%sReq, %sOutput], %sSelected]] = None,", funcId, funcId, funcId)
		writeln(&b, "    opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		writeln(&b, ") -> %sSelected:", funcId)
	} else if fn.Spec.Typ == sdkfuncz.TypClientQuery {
		writeln(&b, "def call(")
		writeln(&b, "    services: Any,")
		if hasReq {
			writeln(&b, "    req: Optional[Union[%sReq, Dict[str, Any]]] = None,", funcId)
		}
		writeln(&b, "    opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		writeln(&b, ") -> %sOutput:", funcId)
	} else if hasReq {
		writeln(&b, "def call(")
		writeln(&b, "    services: Any,")
		writeln(&b, "    req: Optional[Union[%sReq, Dict[str, Any]]] = None,", funcId)
		writeln(&b, "    opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		writeln(&b, ") -> Any:")
	} else {
		writeln(&b, "def call(")
		writeln(&b, "    services: Any,")
		writeln(&b, "    opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,")
		writeln(&b, ") -> Any:")
	}

	writeFuncDocstring(&b, fn, "    ")
	writeFuncCallBody(&b, fn, "services", "opts", "    ")
	writeln(&b, "")
	writeln(&b, "")
	writeln(&b, "def sample() -> Dict[str, Any]:")
	writeln(&b, "    \"\"\"Sample request for %s.\"\"\"", cleanName)
	writeln(&b, "    return %s", funcSampleLiteral(fn))

	return b.String()
}

// WriteGroupPackage generates the Python code for an SDK function group package (sdkfuncs/<group>/__init__.py).
func WriteGroupPackage(ctx context.Context, groupName string, funcs []*moldsdkfunc.SdkFunc) string {
	var b strings.Builder
	writeln(&b, "# Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "\"\"\"Generated SDK workflow functions for %s services.\"\"\"", groupName)
	writeln(&b, "")
	writeln(&b, "from __future__ import annotations")
	writeln(&b, "")
	writeln(&b, "from typing import Any, Callable, Dict, List, Optional, Union")
	writeln(&b, "")
	writeln(&b, "from ....invoker import ServiceOptions")
	writeln(&b, "from ...types import *")
	writeln(&b, "")

	sortedFuncs := make([]*moldsdkfunc.SdkFunc, len(funcs))
	copy(sortedFuncs, funcs)
	sort.Slice(sortedFuncs, func(i, j int) bool {
		return MethodName(sortedFuncs[i]) < MethodName(sortedFuncs[j])
	})

	for _, fn := range sortedFuncs {
		writeln(&b, "from . import %s", MethodName(fn))
	}
	writeln(&b, "")
	writeln(&b, "")

	className := groupClassName(groupName)
	samplesName := groupSamplesName(groupName)

	// 1. Group samples class
	writeln(&b, "class %s:", samplesName)
	writeln(&b, "    \"\"\"Sample request dictionaries for %s SDK functions.\"\"\"", groupName)
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> %q:", samplesName)
	writeln(&b, "        return self")
	for _, fn := range sortedFuncs {
		mName := MethodName(fn)
		writeln(&b, "")
		writeln(&b, "    def %s(self) -> Dict[str, Any]:", mName)
		writeln(&b, "        \"\"\"Sample request for %s.\"\"\"", mName)
		writeln(&b, "        return %s.sample()", mName)
	}
	writeln(&b, "")
	writeln(&b, "")

	// 2. Group funcs class
	writeln(&b, "class %s:", className)
	writeln(&b, "    \"\"\"SDK workflow functions for %s services.\"\"\"", groupName)
	writeln(&b, "")
	writeln(&b, "    def __init__(self, services: Any) -> None:")
	writeln(&b, "        self._services = services")
	writeln(&b, "        self.samples = %s()", samplesName)
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> %q:", className)
	writeln(&b, "        return self")

	for _, fn := range sortedFuncs {
		mName := MethodName(fn)
		funcId := fn.Spec.CamelId
		isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer
		isQuery := fn.Spec.Typ == sdkfuncz.TypClientQuery
		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasReq := hasInput || hasPartitions

		writeln(&b, "")
		if isInfer {
			writeln(&b, "    def %s(", mName)
			writeln(&b, "        self,")
			writeln(&b, "        req: %sReq,", funcId)
			writeln(&b, "        select_results: Optional[Callable[[%sReq, %sOutput], %sSelected]] = None,", funcId, funcId, funcId)
			writeln(&b, "        opts: Optional[ServiceOptions] = None,")
			writeln(&b, "    ) -> %sSelected:", funcId)
			writeFuncDocstring(&b, fn, "        ")
			writeln(&b, "        return %s.call(self._services, req=req, select_results=select_results, opts=opts)", mName)
		} else if isQuery {
			writeln(&b, "    def %s(", mName)
			writeln(&b, "        self,")
			if hasReq {
				writeln(&b, "        req: %sReq,", funcId)
			}
			writeln(&b, "        opts: Optional[ServiceOptions] = None,")
			writeln(&b, "    ) -> %sOutput:", funcId)
			writeFuncDocstring(&b, fn, "        ")
			if hasReq {
				writeln(&b, "        return %s.call(self._services, req=req, opts=opts)", mName)
			} else {
				writeln(&b, "        return %s.call(self._services, opts=opts)", mName)
			}
		} else if hasReq {
			writeln(&b, "    def %s(", mName)
			writeln(&b, "        self,")
			writeln(&b, "        req: %sReq,", funcId)
			writeln(&b, "    ) -> Any:")
			writeFuncDocstring(&b, fn, "        ")
			writeln(&b, "        return %s.call(self._services, req=req)", mName)
		} else {
			writeln(&b, "    def %s(self) -> Any:", mName)
			writeFuncDocstring(&b, fn, "        ")
			writeln(&b, "        return %s.call(self._services)", mName)
		}
	}
	writeln(&b, "")
	writeln(&b, "")
	writeln(&b, "__all__ = [%q, %q]", className, samplesName)

	return b.String()
}

// WriteRootAggregator generates the thin aggregating sdkfuncs/__init__.py.
func WriteRootAggregator(ctx context.Context, funcs []*moldsdkfunc.SdkFunc) string {
	groupsMap := make(map[string][]*moldsdkfunc.SdkFunc)
	for _, fn := range funcs {
		grpId := sdkspecz.FuncGroup(fn.Spec.Id)
		if grpId == "" {
			grpId = "relevance"
		}
		groupsMap[grpId] = append(groupsMap[grpId], fn)
	}

	var groupIds []string
	for grpId := range groupsMap {
		groupIds = append(groupIds, grpId)
	}
	sort.Strings(groupIds)

	var b strings.Builder
	writeln(&b, "# Code generated by mold/forgez. DO NOT EDIT.")
	writeln(&b, "\"\"\"Generated SDK workflow functions for i6 services.\"\"\"")
	writeln(&b, "")
	writeln(&b, "from __future__ import annotations")
	writeln(&b, "")
	writeln(&b, "from typing import Any, Callable, Dict, List, Optional, Union")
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

	// 1. FuncSamples class
	writeln(&b, "class FuncSamples:")
	writeln(&b, "    \"\"\"Sample request dictionaries for i6 SDK functions.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self) -> None:")
	for _, grpId := range groupIds {
		samplesName := groupSamplesName(grpId)
		writeln(&b, "        self.%s = %s()", grpId, samplesName)
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"FuncSamples\":")
	writeln(&b, "        return self")

	for _, fn := range funcs {
		grpId := sdkspecz.FuncGroup(fn.Spec.Id)
		if grpId == "" {
			grpId = "relevance"
		}
		flatName := funcName(fn.Spec.CamelId, fn.Spec.Version)
		cleanName := MethodName(fn)

		writeln(&b, "")
		writeln(&b, "    def %s(self) -> Dict[str, Any]:", flatName)
		writeln(&b, "        \"\"\"Sample request for %s.\"\"\"", flatName)
		writeln(&b, "        return self.%s.%s()", grpId, cleanName)
	}
	writeln(&b, "")
	writeln(&b, "")

	// 2. SdkFuncs class
	writeln(&b, "class SdkFuncs:")
	writeln(&b, "    \"\"\"Auto-generated SDK workflow functions.\"\"\"")
	writeln(&b, "")
	writeln(&b, "    def __init__(self, services: Any) -> None:")
	writeln(&b, "        self._services = services")
	writeln(&b, "        self.samples = FuncSamples()")
	for _, grpId := range groupIds {
		className := groupClassName(grpId)
		writeln(&b, "        self.%s = %s(services)", grpId, className)
	}
	writeln(&b, "")
	writeln(&b, "    def __call__(self) -> \"SdkFuncs\":")
	writeln(&b, "        return self")

	for _, fn := range funcs {
		grpId := sdkspecz.FuncGroup(fn.Spec.Id)
		if grpId == "" {
			grpId = "relevance"
		}
		flatName := funcName(fn.Spec.CamelId, fn.Spec.Version)
		cleanName := MethodName(fn)
		funcId := fn.Spec.CamelId
		isInfer := fn.Spec.Typ == sdkfuncz.TypClientInfer
		isQuery := fn.Spec.Typ == sdkfuncz.TypClientQuery
		hasInput := fn.Req.Input.Head != nil
		hasPartitions := fn.Req.Partitions.Head != nil
		hasReq := hasInput || hasPartitions

		writeln(&b, "")
		if isInfer {
			writeln(&b, "    def %s(", flatName)
			writeln(&b, "        self,")
			writeln(&b, "        req: %sReq,", funcId)
			writeln(&b, "        select_results: Optional[Callable[[%sReq, %sOutput], %sSelected]] = None,", funcId, funcId, funcId)
			writeln(&b, "        opts: Optional[ServiceOptions] = None,")
			writeln(&b, "    ) -> %sSelected:", funcId)
			writeFuncDocstring(&b, fn, "        ")
			writeln(&b, "        return self.%s.%s(req=req, select_results=select_results, opts=opts)", grpId, cleanName)
		} else if isQuery {
			writeln(&b, "    def %s(", flatName)
			writeln(&b, "        self,")
			if hasReq {
				writeln(&b, "        req: %sReq,", funcId)
			}
			writeln(&b, "        opts: Optional[ServiceOptions] = None,")
			writeln(&b, "    ) -> %sOutput:", funcId)
			writeFuncDocstring(&b, fn, "        ")
			if hasReq {
				writeln(&b, "        return self.%s.%s(req=req, opts=opts)", grpId, cleanName)
			} else {
				writeln(&b, "        return self.%s.%s(opts=opts)", grpId, cleanName)
			}
		} else if hasReq {
			writeln(&b, "    def %s(", flatName)
			writeln(&b, "        self,")
			writeln(&b, "        req: %sReq,", funcId)
			writeln(&b, "    ) -> Any:")
			writeFuncDocstring(&b, fn, "        ")
			writeln(&b, "        return self.%s.%s(req=req)", grpId, cleanName)
		} else {
			writeln(&b, "    def %s(self) -> Any:", flatName)
			writeFuncDocstring(&b, fn, "        ")
			writeln(&b, "        return self.%s.%s()", grpId, cleanName)
		}
	}

	return b.String()
}
