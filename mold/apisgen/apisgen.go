package apisgen

import (
	"bytes"
	"fmt"
	"go/ast"
	"go/format"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"unicode"
)

type apiEntry struct {
	pkgAlias   string
	methodName string
	cleanName  string
	apiType    string
}

type groupDef struct {
	structName   string
	accessorName string
	fieldName    string
	samplesName  string
	prefixes     []string
	entries      []apiEntry
}

func getGroupPrefixes(structName string) []string {
	switch structName {
	case "UserApis":
		return []string{"User"}
	case "DatasetApis":
		return []string{"Dsz", "Datasetz", "Dataset"}
	case "IngestApis":
		return []string{"Ingestz", "Ingest"}
	case "PipeApis":
		return []string{"Pipez", "Pipe"}
	case "TfApis":
		return []string{"Tfz", "Tf"}
	case "RelevanceFuncs":
		return []string{"ProductRelevance", "Relevance"}
	case "InferFuncs":
		return []string{"Infer", "ProductInfer"}
	case "DashFuncs":
		return []string{"Dash", "ProductDash"}
	case "IngestFuncs":
		return []string{"Ingest", "ProductIngest"}
	case "AuthFuncs":
		return []string{"Auth", "ProductAuth"}
	case "TokensFuncs":
		return []string{"Tokens", "ProductTokens", "Token"}
	default:
		base := strings.TrimSuffix(strings.TrimSuffix(structName, "Apis"), "Funcs")
		return []string{"Product" + base, base + "z", base}
	}
}

func cleanMethodName(prefixes []string, fullMethodName string) string {
	for _, p := range prefixes {
		if strings.HasPrefix(fullMethodName, p) && len(fullMethodName) > len(p) {
			rest := fullMethodName[len(p):]
			if unicode.IsUpper(rune(rest[0])) {
				return rest
			}
		}
	}
	return fullMethodName
}

func lowerFirst(s string) string {
	if s == "" {
		return ""
	}
	r := []rune(s)
	r[0] = unicode.ToLower(r[0])
	return string(r)
}

func GenerateDir(dir string) (string, error) {
	apisFile := filepath.Join(dir, "apis.go")
	if _, err := os.Stat(apisFile); err != nil {
		return "", fmt.Errorf("apis.go not found in %s: %w", dir, err)
	}

	fset := token.NewFileSet()
	node, err := parser.ParseFile(fset, apisFile, nil, parser.ParseComments)
	if err != nil {
		return "", fmt.Errorf("failed to parse %s: %w", apisFile, err)
	}

	importMap := make(map[string]string) // alias -> path
	for _, imp := range node.Imports {
		p := strings.Trim(imp.Path.Value, `"`)
		alias := ""
		if imp.Name != nil {
			alias = imp.Name.Name
		} else {
			alias = filepath.Base(p)
		}
		importMap[alias] = p
	}

	var groups []*groupDef
	var allEntries []apiEntry

	for _, decl := range node.Decls {
		gd, ok := decl.(*ast.GenDecl)
		if !ok || gd.Tok != token.TYPE {
			continue
		}
		for _, spec := range gd.Specs {
			ts, ok := spec.(*ast.TypeSpec)
			if !ok {
				continue
			}
			st, ok := ts.Type.(*ast.StructType)
			if !ok || st.Fields == nil {
				continue
			}

			// We are looking for group structs like UserApis, DatasetApis, etc.,
			// or legacy SdkApis with embedded stubs.
			structName := ts.Name.Name
			if !strings.HasSuffix(structName, "Apis") {
				continue
			}

			var entries []apiEntry
			for _, f := range st.Fields.List {
				// We expect embedded fields like `pkg.MethodNameId`
				if len(f.Names) == 0 {
					if se, ok := f.Type.(*ast.SelectorExpr); ok {
						pkgIdent, ok := se.X.(*ast.Ident)
						if !ok {
							continue
						}
						typeName := se.Sel.Name
						if strings.HasSuffix(typeName, "Id") {
							methodName := strings.TrimSuffix(typeName, "Id")
							entries = append(entries, apiEntry{
								pkgAlias:   pkgIdent.Name,
								methodName: methodName,
								apiType:    pkgIdent.Name + ".Api",
							})
						}
					}
				}
			}

			if len(entries) == 0 {
				continue
			}

			prefixes := getGroupPrefixes(structName)
			for i := range entries {
				entries[i].cleanName = cleanMethodName(prefixes, entries[i].methodName)
			}

			sort.Slice(entries, func(i, j int) bool {
				return entries[i].cleanName < entries[j].cleanName
			})

			if structName == "SdkApis" {
				// Legacy flat SdkApis
				allEntries = append(allEntries, entries...)
			} else {
				accessor := strings.TrimSuffix(structName, "Apis")
				group := &groupDef{
					structName:   structName,
					accessorName: accessor,
					fieldName:    lowerFirst(accessor),
					samplesName:  accessor + "Samples",
					prefixes:     prefixes,
					entries:      entries,
				}
				groups = append(groups, group)
				allEntries = append(allEntries, entries...)
			}
		}
	}

	sort.Slice(groups, func(i, j int) bool {
		return groups[i].structName < groups[j].structName
	})

	sort.Slice(allEntries, func(i, j int) bool {
		return allEntries[i].methodName < allEntries[j].methodName
	})

	neededImports := make(map[string]string)
	neededImports["context"] = "context"
	neededImports["apiz"] = "github.com/infinity6-ai/gox/routez/apiz"
	if path, ok := importMap["routezsamplefraction"]; ok {
		neededImports["routezsamplefraction"] = path
	}
	for _, e := range allEntries {
		if path, ok := importMap[e.pkgAlias]; ok {
			neededImports[e.pkgAlias] = path
		}
	}

	var buf bytes.Buffer
	buf.WriteString("// Code generated by apisgen. DO NOT EDIT.\n\n")
	buf.WriteString("package " + node.Name.Name + "\n\n")

	buf.WriteString("import (\n")
	var importKeys []string
	for k := range neededImports {
		importKeys = append(importKeys, k)
	}
	sort.Strings(importKeys)
	for _, k := range importKeys {
		p := neededImports[k]
		if k == filepath.Base(p) || k == "context" {
			buf.WriteString(fmt.Sprintf("\t%q\n", p))
		} else {
			buf.WriteString(fmt.Sprintf("\t%s %q\n", k, p))
		}
	}
	buf.WriteString(")\n\n")

	// 1. Generate methods on each group struct
	for _, g := range groups {
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("func (a *%s) %s(ctx context.Context, api *%s) (int, error) {\n", g.structName, e.cleanName, e.apiType))
			buf.WriteString("\treturn a.Invoker(ctx, api)\n")
			buf.WriteString("}\n\n")
		}

		// Samples struct for group
		buf.WriteString(fmt.Sprintf("type %s struct{}\n\n", g.samplesName))
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("func (s %s) %s() map[string]any {\n", g.samplesName, e.cleanName))
			buf.WriteString(fmt.Sprintf("\tres, _ := Sample(&%s{}).(map[string]any)\n", e.apiType))
			buf.WriteString("\treturn res\n")
			buf.WriteString("}\n\n")
		}

		// Samples() method for group
		buf.WriteString(fmt.Sprintf("func (a *%s) Samples() %s {\n", g.structName, g.samplesName))
		buf.WriteString("\treturn a.samples\n")
		buf.WriteString("}\n\n")

		// Apis() method for group
		buf.WriteString(fmt.Sprintf("func (a *%s) Apis() []apiz.Api {\n", g.structName))
		buf.WriteString("\treturn []apiz.Api{\n")
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("\t\t&%s{},\n", e.apiType))
		}
		buf.WriteString("\t}\n")
		buf.WriteString("}\n\n")
	}

	// 2. Generate SdkApis constructor and group accessors if groups exist
	if len(groups) > 0 {
		buf.WriteString("func NewApis(invoker InvokerFunc) *SdkApis {\n")
		buf.WriteString("\treturn &SdkApis{\n")
		for _, g := range groups {
			buf.WriteString(fmt.Sprintf("\t\t%s: &%s{Invoker: invoker, samples: %s{}},\n", g.fieldName, g.structName, g.samplesName))
		}
		buf.WriteString("\t\tInvoker: invoker,\n")
		buf.WriteString("\t\tsamples: ApiSamples{},\n")
		buf.WriteString("\t}\n")
		buf.WriteString("}\n\n")

		for _, g := range groups {
			buf.WriteString(fmt.Sprintf("func (a *SdkApis) %s() *%s {\n", g.accessorName, g.structName))
			buf.WriteString(fmt.Sprintf("\tif a.%s == nil {\n", g.fieldName))
			buf.WriteString(fmt.Sprintf("\t\ta.%s = &%s{Invoker: a.Invoker, samples: %s{}}\n", g.fieldName, g.structName, g.samplesName))
			buf.WriteString(fmt.Sprintf("\t} else if a.%s.Invoker == nil && a.Invoker != nil {\n", g.fieldName))
			buf.WriteString(fmt.Sprintf("\t\ta.%s.Invoker = a.Invoker\n", g.fieldName))
			buf.WriteString("\t}\n")
			buf.WriteString(fmt.Sprintf("\treturn a.%s\n", g.fieldName))
			buf.WriteString("}\n\n")
		}

		// SdkApis.Samples() method
		buf.WriteString("func (a *SdkApis) Samples() ApiSamples {\n")
		buf.WriteString("\treturn a.samples\n")
		buf.WriteString("}\n\n")

		// SdkApis.List() aggregating groups
		buf.WriteString("func (a *SdkApis) List() []apiz.Api {\n")
		buf.WriteString("\tvar list []apiz.Api\n")
		for _, g := range groups {
			buf.WriteString(fmt.Sprintf("\tif a.%s() != nil {\n", g.accessorName))
			buf.WriteString(fmt.Sprintf("\t\tlist = append(list, a.%s().Apis()...)\n", g.accessorName))
			buf.WriteString("\t}\n")
		}
		if _, ok := importMap["routezsamplefraction"]; ok {
			buf.WriteString("\tlist = append(list, routezsamplefraction.NewService().Api())\n")
		}
		buf.WriteString("\treturn list\n")
		buf.WriteString("}\n\n")
	}

	// 3. Backward-compatible flat methods on SdkApis
	for _, g := range groups {
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("func (a *SdkApis) %s(ctx context.Context, api *%s) (int, error) {\n", e.methodName, e.apiType))
			buf.WriteString(fmt.Sprintf("\treturn a.%s().%s(ctx, api)\n", g.accessorName, e.cleanName))
			buf.WriteString("}\n\n")
		}
	}
	// Also for legacy flat entries if SdkApis had stubs directly
	if len(groups) == 0 {
		for _, e := range allEntries {
			buf.WriteString(fmt.Sprintf("func (a *SdkApis) %s(ctx context.Context, api *%s) (int, error) {\n", e.methodName, e.apiType))
			buf.WriteString("\treturn a.Invoker(ctx, api)\n")
			buf.WriteString("}\n\n")
		}
	}

	// 4. ApiSamples struct
	buf.WriteString("type ApiSamples struct{}\n\n")
	for _, e := range allEntries {
		buf.WriteString(fmt.Sprintf("func (s ApiSamples) %s() map[string]any {\n", e.methodName))
		buf.WriteString(fmt.Sprintf("\tres, _ := Sample(&%s{}).(map[string]any)\n", e.apiType))
		buf.WriteString("\treturn res\n")
		buf.WriteString("}\n\n")
	}

	formatted, err := format.Source(buf.Bytes())
	if err != nil {
		return "", fmt.Errorf("failed to format generated apis: %w\nCode:\n%s", err, buf.String())
	}

	outFile := filepath.Join(dir, "apis.donotedit.go")
	if err := os.WriteFile(outFile, formatted, 0644); err != nil {
		return "", fmt.Errorf("failed to write %s: %w", outFile, err)
	}

	if genFile, err := generateSdkFuncs(dir); err != nil {
		return "", fmt.Errorf("failed to generate sdkfuncs: %w", err)
	} else if genFile != "" {
		fmt.Printf("Generated %s\n", filepath.Base(genFile))
	}

	return outFile, nil
}

func generateSdkFuncs(dir string) (string, error) {
	sdkfuncsFile := filepath.Join(dir, "sdkfuncs.go")
	if _, err := os.Stat(sdkfuncsFile); err != nil {
		return "", nil
	}

	fset := token.NewFileSet()
	node, err := parser.ParseFile(fset, sdkfuncsFile, nil, parser.ParseComments)
	if err != nil {
		return "", fmt.Errorf("failed to parse %s: %w", sdkfuncsFile, err)
	}

	importMap := make(map[string]string)
	for _, imp := range node.Imports {
		p := strings.Trim(imp.Path.Value, `"`)
		alias := ""
		if imp.Name != nil {
			alias = imp.Name.Name
		} else {
			alias = filepath.Base(p)
		}
		importMap[alias] = p
	}

	var groups []*groupDef
	var allEntries []apiEntry

	for _, decl := range node.Decls {
		gd, ok := decl.(*ast.GenDecl)
		if !ok || gd.Tok != token.TYPE {
			continue
		}
		for _, spec := range gd.Specs {
			ts, ok := spec.(*ast.TypeSpec)
			if !ok {
				continue
			}
			st, ok := ts.Type.(*ast.StructType)
			if !ok || st.Fields == nil {
				continue
			}

			structName := ts.Name.Name
			if !strings.HasSuffix(structName, "Funcs") {
				continue
			}

			var entries []apiEntry
			for _, f := range st.Fields.List {
				if len(f.Names) == 0 {
					if se, ok := f.Type.(*ast.SelectorExpr); ok {
						pkgIdent, ok := se.X.(*ast.Ident)
						if !ok {
							continue
						}
						typeName := se.Sel.Name
						if strings.HasSuffix(typeName, "Id") {
							methodName := strings.TrimSuffix(typeName, "Id")
							entries = append(entries, apiEntry{
								pkgAlias:   pkgIdent.Name,
								methodName: methodName,
								apiType:    pkgIdent.Name + ".Func",
							})
						}
					}
				}
			}

			if len(entries) == 0 {
				continue
			}

			prefixes := getGroupPrefixes(structName)
			for i := range entries {
				entries[i].cleanName = cleanMethodName(prefixes, entries[i].methodName)
			}

			sort.Slice(entries, func(i, j int) bool {
				return entries[i].cleanName < entries[j].cleanName
			})

			if structName == "SdkFuncs" {
				allEntries = append(allEntries, entries...)
			} else {
				accessor := strings.TrimSuffix(structName, "Funcs")
				group := &groupDef{
					structName:   structName,
					accessorName: accessor,
					fieldName:    lowerFirst(accessor),
					samplesName:  accessor + "FuncSamples",
					prefixes:     prefixes,
					entries:      entries,
				}
				groups = append(groups, group)
				allEntries = append(allEntries, entries...)
			}
		}
	}

	if len(allEntries) == 0 && len(groups) == 0 {
		return "", nil
	}

	sort.Slice(groups, func(i, j int) bool {
		return groups[i].structName < groups[j].structName
	})

	sort.Slice(allEntries, func(i, j int) bool {
		return allEntries[i].methodName < allEntries[j].methodName
	})

	neededImports := make(map[string]string)
	neededImports["context"] = "context"
	neededImports["sdkfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	for _, e := range allEntries {
		if path, ok := importMap[e.pkgAlias]; ok {
			neededImports[e.pkgAlias] = path
		}
	}

	var buf bytes.Buffer
	buf.WriteString("// Code generated by apisgen. DO NOT EDIT.\n\n")
	buf.WriteString("package " + node.Name.Name + "\n\n")

	buf.WriteString("import (\n")
	var importKeys []string
	for k := range neededImports {
		importKeys = append(importKeys, k)
	}
	sort.Strings(importKeys)
	for _, k := range importKeys {
		p := neededImports[k]
		if k == filepath.Base(p) || k == "context" {
			buf.WriteString(fmt.Sprintf("\t%q\n", p))
		} else {
			buf.WriteString(fmt.Sprintf("\t%s %q\n", k, p))
		}
	}
	buf.WriteString(")\n\n")

	// 1. Generate methods on each group struct
	for _, g := range groups {
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("func (a *%s) %s(ctx context.Context, fn *%s) (int, error) {\n", g.structName, e.cleanName, e.apiType))
			buf.WriteString("\treturn a.Invoker(ctx, fn)\n")
			buf.WriteString("}\n\n")
		}

		// Samples struct for group
		buf.WriteString(fmt.Sprintf("type %s struct{}\n\n", g.samplesName))
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("func (s %s) %s() map[string]any {\n", g.samplesName, e.cleanName))
			buf.WriteString(fmt.Sprintf("\tres, _ := Sample(&%s{}).(map[string]any)\n", e.apiType))
			buf.WriteString("\treturn res\n")
			buf.WriteString("}\n\n")
		}

		// Samples() method for group
		buf.WriteString(fmt.Sprintf("func (a *%s) Samples() %s {\n", g.structName, g.samplesName))
		buf.WriteString("\treturn a.samples\n")
		buf.WriteString("}\n\n")

		// Funcs() method for group
		buf.WriteString(fmt.Sprintf("func (a *%s) Funcs() []sdkfuncz.Func {\n", g.structName))
		buf.WriteString("\treturn []sdkfuncz.Func{\n")
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("\t\t&%s{},\n", e.apiType))
		}
		buf.WriteString("\t}\n")
		buf.WriteString("}\n\n")
	}

	// 2. Generate SdkFuncs constructor and group accessors if groups exist
	if len(groups) > 0 {
		buf.WriteString("func NewFuncs(invoker SdkFuncInvokerFunc) *SdkFuncs {\n")
		buf.WriteString("\treturn &SdkFuncs{\n")
		for _, g := range groups {
			buf.WriteString(fmt.Sprintf("\t\t%s: &%s{Invoker: invoker, samples: %s{}},\n", g.fieldName, g.structName, g.samplesName))
		}
		buf.WriteString("\t\tInvoker: invoker,\n")
		buf.WriteString("\t\tsamples: FuncSamples{},\n")
		buf.WriteString("\t}\n")
		buf.WriteString("}\n\n")

		for _, g := range groups {
			buf.WriteString(fmt.Sprintf("func (s *SdkFuncs) %s() *%s {\n", g.accessorName, g.structName))
			buf.WriteString(fmt.Sprintf("\tif s.%s == nil {\n", g.fieldName))
			buf.WriteString(fmt.Sprintf("\t\ts.%s = &%s{Invoker: s.Invoker, samples: %s{}}\n", g.fieldName, g.structName, g.samplesName))
			buf.WriteString(fmt.Sprintf("\t} else if s.%s.Invoker == nil && s.Invoker != nil {\n", g.fieldName))
			buf.WriteString(fmt.Sprintf("\t\ts.%s.Invoker = s.Invoker\n", g.fieldName))
			buf.WriteString("\t}\n")
			buf.WriteString(fmt.Sprintf("\treturn s.%s\n", g.fieldName))
			buf.WriteString("}\n\n")
		}

		// SdkFuncs.Samples() method
		buf.WriteString("func (s *SdkFuncs) Samples() FuncSamples {\n")
		buf.WriteString("\treturn s.samples\n")
		buf.WriteString("}\n\n")

		// SdkFuncs.List() aggregating groups
		buf.WriteString("func (s *SdkFuncs) List() []sdkfuncz.Func {\n")
		buf.WriteString("\tvar list []sdkfuncz.Func\n")
		for _, g := range groups {
			buf.WriteString(fmt.Sprintf("\tif s.%s() != nil {\n", g.accessorName))
			buf.WriteString(fmt.Sprintf("\t\tlist = append(list, s.%s().Funcs()...)\n", g.accessorName))
			buf.WriteString("\t}\n")
		}
		buf.WriteString("\treturn list\n")
		buf.WriteString("}\n\n")
	}

	// 3. Backward-compatible flat methods on SdkFuncs
	for _, g := range groups {
		for _, e := range g.entries {
			buf.WriteString(fmt.Sprintf("func (a *SdkFuncs) %s(ctx context.Context, fn *%s) (int, error) {\n", e.methodName, e.apiType))
			buf.WriteString(fmt.Sprintf("\treturn a.%s().%s(ctx, fn)\n", g.accessorName, e.cleanName))
			buf.WriteString("}\n\n")
		}
	}
	if len(groups) == 0 {
		for _, e := range allEntries {
			buf.WriteString(fmt.Sprintf("func (a *SdkFuncs) %s(ctx context.Context, fn *%s) (int, error) {\n", e.methodName, e.apiType))
			buf.WriteString("\treturn a.Invoker(ctx, fn)\n")
			buf.WriteString("}\n\n")
		}
	}

	// 4. FuncSamples struct
	buf.WriteString("type FuncSamples struct{}\n\n")
	for _, e := range allEntries {
		buf.WriteString(fmt.Sprintf("func (s FuncSamples) %s() map[string]any {\n", e.methodName))
		buf.WriteString(fmt.Sprintf("\tres, _ := Sample(&%s{}).(map[string]any)\n", e.apiType))
		buf.WriteString("\treturn res\n")
		buf.WriteString("}\n\n")
	}

	formatted, err := format.Source(buf.Bytes())
	if err != nil {
		return "", fmt.Errorf("failed to format generated sdkfuncs: %w\nCode:\n%s", err, buf.String())
	}

	outFile := filepath.Join(dir, "sdkfuncs.donotedit.go")
	if err := os.WriteFile(outFile, formatted, 0644); err != nil {
		return "", fmt.Errorf("failed to write %s: %w", outFile, err)
	}

	return outFile, nil
}
