package schemagen

import (
	"bytes"
	"fmt"
	"go/ast"
	"go/doc"
	"go/format"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
)

// GenerateTree walks root recursively and runs GenerateDir on all packages containing Api, Func, or TableData structs.
func GenerateTree(root string) ([]string, error) {
	var generated []string

	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			base := d.Name()
			if path != root && (strings.HasPrefix(base, ".") || base == "vendor" || base == "node_modules" || base == "target" || base == "dist" || base == "build" || strings.HasPrefix(base, "cmd") || base == "internal" || base == "stzfiles" || base == "schemagen" || base == "apisgen") {
				return filepath.SkipDir
			}
			if hasSchemaStructs(path) {
				out, err := GenerateDir(path)
				if err != nil {
					if strings.Contains(err.Error(), "no 'type Api struct'") {
						return nil
					}
					return fmt.Errorf("failed to generate schemas in %s: %w", path, err)
				}
				for _, f := range strings.Split(out, "\n") {
					f = strings.TrimSpace(f)
					if f != "" {
						generated = append(generated, f)
					}
				}
			}
		}
		return nil
	})

	return generated, err
}

func hasSchemaStructs(dir string) bool {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return false
	}
	for _, e := range entries {
		name := e.Name()
		if e.IsDir() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") || strings.HasSuffix(name, ".donotedit.go") || strings.HasSuffix(name, ".gen.go") {
			continue
		}
		data, err := os.ReadFile(filepath.Join(dir, name))
		if err != nil {
			continue
		}
		str := string(data)
		if strings.Contains(str, "type Api struct") || strings.Contains(str, "type Func struct") || strings.Contains(str, "TableData") {
			return true
		}
	}
	return false
}

// GenerateDir parses Go source files in the specified directory, identifies the Api, Func,
// or TableData structs, and writes out .donotedit.go files.
func GenerateDir(dir string) (string, error) {
	fset := token.NewFileSet()
	pkgs, err := parser.ParseDir(fset, dir, func(fi fs.FileInfo) bool {
		name := fi.Name()
		return !strings.HasSuffix(name, "_test.go") && !strings.HasSuffix(name, ".gen.go") && !strings.HasSuffix(name, ".donotedit.go")
	}, parser.ParseComments)
	if err != nil {
		return "", fmt.Errorf("error parsing directory %s: %w", dir, err)
	}

	if len(pkgs) == 0 {
		return "", fmt.Errorf("no Go package found in %s", dir)
	}

	var astPkg *ast.Package
	var pkgName string
	for name, p := range pkgs {
		astPkg = p
		pkgName = name
		break
	}

	docPkg := doc.New(astPkg, "./", doc.AllDecls)
	typeInfo := collectTypeInfo(astPkg, docPkg, dir)

	apiStruct, okApi := typeInfo.structs["Api"]
	funcStruct, okFunc := typeInfo.structs["Func"]

	if okApi {
		code, err := generateApiDataRefs(pkgName, apiStruct, typeInfo)
		if err != nil {
			return "", fmt.Errorf("error generating ApiDataRefs: %w", err)
		}
		formatted, err := format.Source(code)
		if err != nil {
			return "", fmt.Errorf("error formatting generated source: %w\nSource:\n%s", err, string(code))
		}
		outFile := filepath.Join(dir, pkgName+".donotedit.go")
		if err := os.WriteFile(outFile, formatted, 0644); err != nil {
			return "", fmt.Errorf("failed to write %s: %w", outFile, err)
		}
		return outFile, nil
	}

	if okFunc {
		code, err := generateFuncDataRefs(pkgName, funcStruct, typeInfo)
		if err != nil {
			return "", fmt.Errorf("error generating SdkFuncDataRefs: %w", err)
		}
		formatted, err := format.Source(code)
		if err != nil {
			return "", fmt.Errorf("error formatting generated source: %w\nSource:\n%s", err, string(code))
		}
		outFile := filepath.Join(dir, pkgName+".donotedit.go")
		if err := os.WriteFile(outFile, formatted, 0644); err != nil {
			return "", fmt.Errorf("failed to write %s: %w", outFile, err)
		}
		return outFile, nil
	}

	outFiles, err := generateTableDataFiles(dir, pkgName, astPkg, typeInfo)
	if err != nil {
		return "", err
	}
	if len(outFiles) == 0 {
		return "", fmt.Errorf("no 'type Api struct', 'type Func struct', or table structs found in package %s", pkgName)
	}
	return strings.Join(outFiles, "\n"), nil
}

// ParseAndGenerate parses the package in dir and generates the formatted Go source code.
func ParseAndGenerate(dir string) ([]byte, string, error) {
	fset := token.NewFileSet()
	pkgs, err := parser.ParseDir(fset, dir, func(fi fs.FileInfo) bool {
		name := fi.Name()
		return !strings.HasSuffix(name, "_test.go") && !strings.HasSuffix(name, ".gen.go") && !strings.HasSuffix(name, ".donotedit.go")
	}, parser.ParseComments)
	if err != nil {
		return nil, "", fmt.Errorf("error parsing directory %s: %w", dir, err)
	}

	if len(pkgs) == 0 {
		return nil, "", fmt.Errorf("no Go package found in %s", dir)
	}

	var astPkg *ast.Package
	var pkgName string
	for name, p := range pkgs {
		astPkg = p
		pkgName = name
		break
	}

	docPkg := doc.New(astPkg, "./", doc.AllDecls)
	typeInfo := collectTypeInfo(astPkg, docPkg, dir)

	apiStruct, okApi := typeInfo.structs["Api"]
	funcStruct, okFunc := typeInfo.structs["Func"]

	var code []byte
	if okApi {
		c, err := generateApiDataRefs(pkgName, apiStruct, typeInfo)
		if err != nil {
			return nil, "", fmt.Errorf("error generating ApiDataRefs: %w", err)
		}
		code = c
	} else if okFunc {
		c, err := generateFuncDataRefs(pkgName, funcStruct, typeInfo)
		if err != nil {
			return nil, "", fmt.Errorf("error generating SdkFuncDataRefs: %w", err)
		}
		code = c
	} else {
		outFiles, err := generateTableDataFiles(dir, pkgName, astPkg, typeInfo)
		if err != nil {
			return nil, "", err
		}
		if len(outFiles) == 0 {
			return nil, "", fmt.Errorf("no 'type Api struct', 'type Func struct', or table structs found in package %s", pkgName)
		}
		content, err := os.ReadFile(outFiles[0])
		if err != nil {
			return nil, "", err
		}
		return content, pkgName, nil
	}

	formatted, err := format.Source(code)
	if err != nil {
		return nil, "", fmt.Errorf("error formatting generated source: %w\nSource:\n%s", err, string(code))
	}

	return formatted, pkgName, nil
}

type typeInfo struct {
	dir             string
	structs         map[string]*ast.StructType
	typeDocs        map[string]string
	rawTypeDocs     map[string]string
	fieldDocs       map[string]map[string]string // structName -> fieldName -> doc
	fieldTypes      map[string]map[string]string // structName -> fieldName -> typeString
	imports         map[string]string            // alias -> importPath
	hasApiRoute     bool
	hasApiSpec      bool
	hasSdkFuncRoute bool
	hasSdkFuncSpec  bool
	hasDashRoute    bool
	hasDashSpec     bool
	hasInferRoute   bool
	hasInferSpec    bool
	embeddedFuncTyp string
	apiMethodName   string
	pkgDoc          string
}

func collectTypeInfo(pkg *ast.Package, docPkg *doc.Package, dir string) *typeInfo {
	info := &typeInfo{
		dir:         dir,
		structs:     make(map[string]*ast.StructType),
		typeDocs:    make(map[string]string),
		rawTypeDocs: make(map[string]string),
		fieldDocs:   make(map[string]map[string]string),
		fieldTypes:  make(map[string]map[string]string),
		imports:     make(map[string]string),
		pkgDoc:      docPkg.Doc,
	}

	for _, file := range pkg.Files {
		for _, imp := range file.Imports {
			path := strings.Trim(imp.Path.Value, `"`)
			alias := ""
			if imp.Name != nil {
				alias = imp.Name.Name
			} else {
				alias = filepath.Base(path)
			}
			info.imports[alias] = path
		}

		for _, decl := range file.Decls {
			if fd, ok := decl.(*ast.FuncDecl); ok && fd.Recv != nil && len(fd.Recv.List) > 0 {
				recvType, _ := resolveTypeName(fd.Recv.List[0].Type)
				if recvType == "Api" {
					if fd.Name.Name == "ApiRoute" {
						info.hasApiRoute = true
					}
					if fd.Name.Name == "ApiSpec" {
						info.hasApiSpec = true
					}
				}
				if recvType == "Func" {
					if fd.Name.Name == "SdkFuncRoute" {
						info.hasSdkFuncRoute = true
					}
					if fd.Name.Name == "SdkFuncSpec" {
						info.hasSdkFuncSpec = true
					}
					if fd.Name.Name == "DashRoute" {
						info.hasDashRoute = true
					}
					if fd.Name.Name == "DashSpec" {
						info.hasDashSpec = true
					}
					if fd.Name.Name == "InferRoute" {
						info.hasInferRoute = true
					}
					if fd.Name.Name == "InferSpec" {
						info.hasInferSpec = true
					}
				}
				if strings.HasSuffix(recvType, "Id") && recvType != "Api" && recvType != "Func" {
					info.apiMethodName = fd.Name.Name
				}
			}
		}
	}

	for _, t := range docPkg.Types {
		info.rawTypeDocs[t.Name] = t.Doc
		info.typeDocs[t.Name] = cleanDoc(t.Doc)
		info.fieldDocs[t.Name] = make(map[string]string)
		info.fieldTypes[t.Name] = make(map[string]string)

		if t.Decl != nil {
			for _, spec := range t.Decl.Specs {
				ts, ok := spec.(*ast.TypeSpec)
				if !ok {
					continue
				}
				st, ok := ts.Type.(*ast.StructType)
				if !ok {
					continue
				}
				info.structs[ts.Name.Name] = st

				if st.Fields != nil {
					for _, f := range st.Fields.List {
						docStr := ""
						if f.Doc != nil {
							docStr = cleanDoc(f.Doc.Text())
						} else if f.Comment != nil {
							docStr = cleanDoc(f.Comment.Text())
						}
						typeStr := exprToString(f.Type)
						if len(f.Names) == 0 && ts.Name.Name == "Func" {
							typeName, _ := resolveTypeName(f.Type)
							if strings.HasSuffix(typeName, "UnimplementedDashFunc") {
								info.embeddedFuncTyp = "dash"
							} else if strings.HasSuffix(typeName, "UnimplementedInferFunc") {
								info.embeddedFuncTyp = "infer"
							} else if strings.HasSuffix(typeName, "UnimplementedFunc") {
								info.embeddedFuncTyp = "legacy"
							}
						}
						for _, ident := range f.Names {
							info.fieldDocs[ts.Name.Name][ident.Name] = docStr
							info.fieldTypes[ts.Name.Name][ident.Name] = typeStr
						}
					}
				}
			}
		}
	}

	return info
}

func generateApiDataRefs(pkgName string, apiStruct *ast.StructType, info *typeInfo) ([]byte, error) {
	var bodyBuf bytes.Buffer
	neededImports := make(map[string]string)

	reqField := findFieldInStruct(apiStruct, "Req")
	respField := findFieldInStruct(apiStruct, "Resp")

	if info.hasApiRoute && !info.hasApiSpec {
		apiDoc := info.rawTypeDocs["Api"]
		if apiDoc == "" {
			apiDoc = info.pkgDoc
		}
		title, summary := splitDocTitleAndSummary(apiDoc)
		if title == "" {
			title = pkgName
		}
		if summary == "" {
			summary = title
		}

		bodyBuf.WriteString("func (d *Api) ApiSpec() apiz.ApiSpec {\n")
		bodyBuf.WriteString("\tspec := d.ApiRoute()\n")
		if info.apiMethodName != "" {
			inferredId := camelz.P(info.apiMethodName).QL()
			bodyBuf.WriteString("\tif spec.Id == \"\" {\n")
			bodyBuf.WriteString(fmt.Sprintf("\t\tspec.Id = %q\n", inferredId))
			bodyBuf.WriteString("\t}\n")
		}
		bodyBuf.WriteString("\torigDesc := spec.Desc\n")
		bodyBuf.WriteString("\tspec.Desc = func() *schemaz.Desc {\n")
		bodyBuf.WriteString("\t\tvar desc *schemaz.Desc\n")
		bodyBuf.WriteString("\t\tif origDesc != nil {\n")
		bodyBuf.WriteString("\t\t\tdesc = origDesc()\n")
		bodyBuf.WriteString("\t\t}\n")
		bodyBuf.WriteString("\t\tif desc == nil {\n")
		bodyBuf.WriteString("\t\t\tdesc = &schemaz.Desc{}\n")
		bodyBuf.WriteString("\t\t}\n")
		bodyBuf.WriteString("\t\tif desc.Name == \"\" {\n")
		bodyBuf.WriteString(fmt.Sprintf("\t\t\tdesc.Name = %q\n", title))
		bodyBuf.WriteString("\t\t}\n")
		bodyBuf.WriteString("\t\tif desc.Summary == \"\" {\n")
		bodyBuf.WriteString(fmt.Sprintf("\t\t\tdesc.Summary = %q\n", summary))
		bodyBuf.WriteString("\t\t}\n")
		bodyBuf.WriteString("\t\treturn desc\n")
		bodyBuf.WriteString("\t}\n")
		bodyBuf.WriteString("\treturn spec\n")
		bodyBuf.WriteString("}\n\n")
	}

	bodyBuf.WriteString("func (d *Api) ApiDataRefs() *apiz.DataRefs {\n")

	// Determine Req slots
	var paramsStruct, queryStruct, reqHeadersStruct, reqPayloadStruct *ast.StructType
	var paramsTypeName, queryTypeName, reqHeadersTypeName, reqPayloadTypeName string
	var reqIsPtr bool
	var paramsIsPtr, queryIsPtr, reqHeadersIsPtr, reqPayloadIsPtr bool
	var reqPayloadFieldName string

	if reqField != nil {
		reqTypeName, isPtr := resolveTypeName(reqField.Type)
		reqIsPtr = isPtr
		if reqSt, ok := info.structs[reqTypeName]; ok {
			if f := findFieldInStruct(reqSt, "Params"); f != nil {
				paramsTypeName, paramsIsPtr = resolveTypeName(f.Type)
				paramsStruct = info.structs[paramsTypeName]
			}
			if f := findFieldInStruct(reqSt, "Query"); f != nil {
				queryTypeName, queryIsPtr = resolveTypeName(f.Type)
				queryStruct = info.structs[queryTypeName]
			}
			if f := findFieldInStruct(reqSt, "Headers"); f != nil {
				reqHeadersTypeName, reqHeadersIsPtr = resolveTypeName(f.Type)
				reqHeadersStruct = info.structs[reqHeadersTypeName]
			}
			if f := findFieldInStruct(reqSt, "Payload"); f != nil {
				reqPayloadFieldName = "Payload"
				reqPayloadTypeName, reqPayloadIsPtr = resolveTypeName(f.Type)
				reqPayloadStruct = info.structs[reqPayloadTypeName]
			} else if f := findFieldInStruct(reqSt, "Body"); f != nil {
				reqPayloadFieldName = "Body"
				reqPayloadTypeName, reqPayloadIsPtr = resolveTypeName(f.Type)
				reqPayloadStruct = info.structs[reqPayloadTypeName]
			}
		}
	}

	// Determine Resp slots
	var respHeadersStruct, respPayloadStruct *ast.StructType
	var respHeadersTypeName, respPayloadTypeName string
	var respIsPtr bool
	var respHeadersIsPtr, respPayloadIsPtr bool
	var respPayloadFieldName string

	if respField != nil {
		respTypeName, isPtr := resolveTypeName(respField.Type)
		respIsPtr = isPtr
		if respSt, ok := info.structs[respTypeName]; ok {
			if f := findFieldInStruct(respSt, "Headers"); f != nil {
				respHeadersTypeName, respHeadersIsPtr = resolveTypeName(f.Type)
				respHeadersStruct = info.structs[respHeadersTypeName]
			}
			if f := findFieldInStruct(respSt, "Payload"); f != nil {
				respPayloadFieldName = "Payload"
				respPayloadTypeName, respPayloadIsPtr = resolveTypeName(f.Type)
				respPayloadStruct = info.structs[respPayloadTypeName]
			} else if f := findFieldInStruct(respSt, "Body"); f != nil {
				respPayloadFieldName = "Body"
				respPayloadTypeName, respPayloadIsPtr = resolveTypeName(f.Type)
				respPayloadStruct = info.structs[respPayloadTypeName]
			}
		}
	}

	if reqPayloadTypeName != "" && reqPayloadStruct == nil {
		if strings.Contains(reqPayloadTypeName, ".") {
			pkgAlias := strings.Split(reqPayloadTypeName, ".")[0]
			if impPath, ok := info.imports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
		}
		bodyBuf.WriteString("\tif d.Req == nil {\n\t\td.Req = &Req{}\n\t}\n")
		if reqPayloadIsPtr {
			bodyBuf.WriteString("\tif d.Req." + reqPayloadFieldName + " == nil {\n\t\td.Req." + reqPayloadFieldName + " = new(" + reqPayloadTypeName + ")\n\t}\n")
		}
	}
	bodyBuf.WriteString("\treturn &apiz.DataRefs{\n")

	// 1. PathParams
	if paramsStruct != nil {
		writeUrlValueSlot(&bodyBuf, "PathParams", "Params", paramsTypeName, paramsStruct, reqIsPtr, paramsIsPtr, info, neededImports)
	} else {
		bodyBuf.WriteString("\t\tPathParams: nil,\n")
	}

	// 2. QueryParams
	if queryStruct != nil {
		writeUrlValueSlot(&bodyBuf, "QueryParams", "Query", queryTypeName, queryStruct, reqIsPtr, queryIsPtr, info, neededImports)
	} else {
		bodyBuf.WriteString("\t\tQueryParams: nil,\n")
	}

	// 3. ReqHeaders
	if reqHeadersStruct != nil {
		writeUrlValueSlot(&bodyBuf, "ReqHeaders", "Headers", reqHeadersTypeName, reqHeadersStruct, reqIsPtr, reqHeadersIsPtr, info, neededImports)
	} else {
		bodyBuf.WriteString("\t\tReqHeaders: nil,\n")
	}

	// 4. ReqBody
	if reqPayloadStruct != nil {
		writePayloadSlot(&bodyBuf, "ReqBody", "d.Req."+reqPayloadFieldName, reqPayloadFieldName, reqPayloadTypeName, reqPayloadStruct, reqIsPtr, reqPayloadIsPtr, info, neededImports)
	} else if reqPayloadTypeName != "" {
		bodyBuf.WriteString("\t\tReqBody: d.Req." + reqPayloadFieldName + ".Schema(),\n")
	} else {
		bodyBuf.WriteString("\t\tReqBody: nil,\n")
	}

	// 5. RespHeaders
	if respHeadersStruct != nil {
		writeUrlValueSlot(&bodyBuf, "RespHeaders", "Headers", respHeadersTypeName, respHeadersStruct, respIsPtr, respHeadersIsPtr, info, neededImports)
	} else {
		bodyBuf.WriteString("\t\tRespHeaders: nil,\n")
	}

	// 6. RespBody
	if respPayloadStruct != nil {
		writePayloadSlot(&bodyBuf, "RespBody", "d.Resp."+respPayloadFieldName, respPayloadFieldName, respPayloadTypeName, respPayloadStruct, respIsPtr, respPayloadIsPtr, info, neededImports)
	} else {
		bodyBuf.WriteString("\t\tRespBody: nil,\n")
	}

	bodyBuf.WriteString("\t}\n")
	bodyBuf.WriteString("}\n")

	var b bytes.Buffer
	b.WriteString("// Code generated by schemagen. DO NOT EDIT.\n\n")
	b.WriteString(fmt.Sprintf("package %s\n\n", pkgName))
	b.WriteString("import (\n")
	b.WriteString("\t\"github.com/infinity6-ai/gox/routez/apiz\"\n")
	b.WriteString("\t\"github.com/infinity6-ai/gox/schemaz/schemaz\"\n")
	for _, impPath := range neededImports {
		b.WriteString(fmt.Sprintf("\t%q\n", impPath))
	}
	b.WriteString(")\n\n")
	b.Write(bodyBuf.Bytes())

	return b.Bytes(), nil
}

func generateFuncDataRefs(pkgName string, funcStruct *ast.StructType, info *typeInfo) ([]byte, error) {
	var bodyBuf bytes.Buffer
	neededImports := make(map[string]string)

	docStr := info.rawTypeDocs["Func"]
	lines := strings.Split(strings.TrimSpace(docStr), "\n")
	var title, summary string
	if len(lines) > 0 {
		title = strings.TrimSpace(lines[0])
		if len(lines) > 1 {
			summary = strings.TrimSpace(strings.Join(lines[1:], " "))
		}
	}

	reqField := findFieldInStruct(funcStruct, "Req")
	respField := findFieldInStruct(funcStruct, "Resp")

	var inputStruct, partStruct *ast.StructType
	var inputTypeName, partTypeName string
	var reqIsPtr bool
	var inputIsPtr, partIsPtr bool

	if reqField != nil {
		reqTypeName, isPtr := resolveTypeName(reqField.Type)
		reqIsPtr = isPtr
		if reqSt, ok := info.structs[reqTypeName]; ok {
			if f := findFieldInStruct(reqSt, "Input"); f != nil {
				inputTypeName, inputIsPtr = resolveTypeName(f.Type)
				inputStruct = info.structs[inputTypeName]
			}
			if f := findFieldInStruct(reqSt, "Partitions"); f != nil {
				partTypeName, partIsPtr = resolveTypeName(f.Type)
				partStruct = info.structs[partTypeName]
			}
		}
	}

	var outputStruct, rawStruct, showStruct *ast.StructType
	var outputTypeName, rawTypeName, showTypeName string
	var respIsPtr, outputIsPtr, rawIsPtr, showIsPtr bool

	if respField != nil {
		respTypeName, isPtr := resolveTypeName(respField.Type)
		respIsPtr = isPtr
		if respSt, ok := info.structs[respTypeName]; ok {
			if f := findFieldInStruct(respSt, "Output"); f != nil {
				outputTypeName, outputIsPtr = resolveTypeName(f.Type)
				outputStruct = info.structs[outputTypeName]
			}
			if f := findFieldInStruct(respSt, "Raw"); f != nil {
				rawTypeName, rawIsPtr = resolveTypeName(f.Type)
				rawStruct = info.structs[rawTypeName]
			}
			if f := findFieldInStruct(respSt, "Show"); f != nil {
				showTypeName, showIsPtr = resolveTypeName(f.Type)
				showStruct = info.structs[showTypeName]
			}
		}
	}

	normalizedDir := filepath.ToSlash(info.dir)
	isLegacy := info.embeddedFuncTyp == "legacy" || info.hasSdkFuncRoute || info.hasSdkFuncSpec
	isDash := !isLegacy && (info.embeddedFuncTyp == "dash" || info.hasDashRoute || info.hasDashSpec || strings.Contains(normalizedDir, "/dash/") || strings.HasSuffix(normalizedDir, "/dash"))
	isInfer := !isLegacy && (info.embeddedFuncTyp == "infer" || info.hasInferRoute || info.hasInferSpec || strings.Contains(normalizedDir, "/infer/") || strings.HasSuffix(normalizedDir, "/infer"))

	if isDash {
		if info.hasDashRoute && !info.hasDashSpec {
			neededImports["dashfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
			bodyBuf.WriteString("func (d *Func) DashSpec() dashfuncz.DashSpec {\n")
			bodyBuf.WriteString("\tspec := d.DashRoute()\n")
			if info.apiMethodName != "" {
				baseName := strings.TrimSuffix(info.apiMethodName, "V1")
				inferredId := camelz.P(baseName).QL()
				bodyBuf.WriteString("\tif spec.Id == \"\" {\n")
				bodyBuf.WriteString(fmt.Sprintf("\t\tspec.Id = %q\n", inferredId))
				bodyBuf.WriteString("\t}\n")
			}
			bodyBuf.WriteString("\tif spec.Version == \"\" {\n")
			bodyBuf.WriteString("\t\tspec.Version = \"v1\"\n")
			bodyBuf.WriteString("\t}\n")
			bodyBuf.WriteString("\treturn spec\n")
			bodyBuf.WriteString("}\n\n")
		}

		neededImports["dashfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
		bodyBuf.WriteString("func (d *Func) DashDataRefs() *dashfuncz.DashDataRefs {\n")
		bodyBuf.WriteString("\treturn &dashfuncz.DashDataRefs{\n")

		// 1. Input
		if inputStruct != nil {
			writePayloadSlot(&bodyBuf, "Input", "d.Req.Input", "Input", inputTypeName, inputStruct, reqIsPtr, inputIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tInput: nil,\n")
		}

		// 2. Partitions
		if partStruct != nil {
			writePayloadSlot(&bodyBuf, "Partitions", "d.Req.Partitions", "Partitions", partTypeName, partStruct, reqIsPtr, partIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tPartitions: nil,\n")
		}

		// 3. Output
		if outputStruct != nil {
			writePayloadSlot(&bodyBuf, "Output", "d.Resp.Output", "Output", outputTypeName, outputStruct, respIsPtr, outputIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tOutput: nil,\n")
		}

		bodyBuf.WriteString("\t}\n")
		bodyBuf.WriteString("}\n")
	} else if isInfer {
		if info.hasInferRoute && !info.hasInferSpec {
			neededImports["inferfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
			bodyBuf.WriteString("func (d *Func) InferSpec() inferfuncz.InferSpec {\n")
			bodyBuf.WriteString("\tspec := d.InferRoute()\n")
			if info.apiMethodName != "" {
				baseName := strings.TrimSuffix(info.apiMethodName, "V1")
				inferredId := camelz.P(baseName).QL()
				bodyBuf.WriteString("\tif spec.ModelId == \"\" {\n")
				bodyBuf.WriteString(fmt.Sprintf("\t\tspec.ModelId = %q\n", inferredId))
				bodyBuf.WriteString("\t}\n")
			}
			bodyBuf.WriteString("\tif spec.Version == \"\" {\n")
			bodyBuf.WriteString("\t\tspec.Version = \"v1\"\n")
			bodyBuf.WriteString("\t}\n")
			bodyBuf.WriteString("\treturn spec\n")
			bodyBuf.WriteString("}\n\n")
		}

		neededImports["inferfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
		bodyBuf.WriteString("func (d *Func) InferDataRefs() *inferfuncz.InferDataRefs {\n")
		bodyBuf.WriteString("\treturn &inferfuncz.InferDataRefs{\n")

		// 1. Input
		if inputStruct != nil {
			writePayloadSlot(&bodyBuf, "Input", "d.Req.Input", "Input", inputTypeName, inputStruct, reqIsPtr, inputIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tInput: nil,\n")
		}

		// 2. Partitions
		if partStruct != nil {
			writePayloadSlot(&bodyBuf, "Partitions", "d.Req.Partitions", "Partitions", partTypeName, partStruct, reqIsPtr, partIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tPartitions: nil,\n")
		}

		// 3. Raw
		if rawStruct != nil {
			writePayloadSlot(&bodyBuf, "Raw", "d.Resp.Raw", "Raw", rawTypeName, rawStruct, respIsPtr, rawIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tRaw: nil,\n")
		}

		// 4. Show
		if showStruct != nil {
			writePayloadSlot(&bodyBuf, "Show", "d.Resp.Show", "Show", showTypeName, showStruct, respIsPtr, showIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tShow: nil,\n")
		}

		// 5. Output
		if outputStruct != nil {
			writePayloadSlot(&bodyBuf, "Output", "d.Resp.Output", "Output", outputTypeName, outputStruct, respIsPtr, outputIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tOutput: nil,\n")
		}

		bodyBuf.WriteString("\t}\n")
		bodyBuf.WriteString("}\n")
	} else {
		if info.hasSdkFuncRoute {
			neededImports["sdkfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
			bodyBuf.WriteString("func (d *Func) SdkFuncSpec() sdkfuncz.Spec {\n")
			bodyBuf.WriteString("\tspec := d.SdkFuncRoute()\n")
			if info.apiMethodName != "" {
				baseName := strings.TrimSuffix(info.apiMethodName, "V1")
				inferredId := camelz.P(baseName).QL()
				bodyBuf.WriteString("\tif spec.Id == \"\" {\n")
				bodyBuf.WriteString(fmt.Sprintf("\t\tspec.Id = %q\n", inferredId))
				bodyBuf.WriteString("\t}\n")
			}
			bodyBuf.WriteString("\tif spec.Version == \"\" {\n")
			bodyBuf.WriteString("\t\tspec.Version = \"v1\"\n")
			bodyBuf.WriteString("\t}\n")
			bodyBuf.WriteString("\torigDesc := spec.Desc\n")
			bodyBuf.WriteString("\tspec.Desc = func() *schemaz.Desc {\n")
			bodyBuf.WriteString("\t\tvar desc *schemaz.Desc\n")
			bodyBuf.WriteString("\t\tif origDesc != nil {\n")
			bodyBuf.WriteString("\t\t\tdesc = origDesc()\n")
			bodyBuf.WriteString("\t\t}\n")
			bodyBuf.WriteString("\t\tif desc == nil {\n")
			bodyBuf.WriteString("\t\t\tdesc = &schemaz.Desc{}\n")
			bodyBuf.WriteString("\t\t}\n")
			bodyBuf.WriteString("\t\tif desc.Name == \"\" {\n")
			bodyBuf.WriteString(fmt.Sprintf("\t\t\tdesc.Name = %q\n", title))
			bodyBuf.WriteString("\t\t}\n")
			bodyBuf.WriteString("\t\tif desc.Summary == \"\" {\n")
			bodyBuf.WriteString(fmt.Sprintf("\t\t\tdesc.Summary = %q\n", summary))
			bodyBuf.WriteString("\t\t}\n")
			bodyBuf.WriteString("\t\treturn desc\n")
			bodyBuf.WriteString("\t}\n")
			bodyBuf.WriteString("\treturn spec\n")
			bodyBuf.WriteString("}\n\n")
		}

		bodyBuf.WriteString("func (d *Func) SdkFuncDataRefs() *sdkfuncz.DataRefs {\n")
		neededImports["sdkfuncz"] = "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"

		bodyBuf.WriteString("\treturn &sdkfuncz.DataRefs{\n")

		// 1. Input
		if inputStruct != nil {
			writePayloadSlot(&bodyBuf, "Input", "d.Req.Input", "Input", inputTypeName, inputStruct, reqIsPtr, inputIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tInput: nil,\n")
		}

		// 2. Partitions
		if partStruct != nil {
			writePayloadSlot(&bodyBuf, "Partitions", "d.Req.Partitions", "Partitions", partTypeName, partStruct, reqIsPtr, partIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tPartitions: nil,\n")
		}

		// 3. Output
		if outputStruct != nil {
			writePayloadSlot(&bodyBuf, "Output", "d.Resp.Output", "Output", outputTypeName, outputStruct, respIsPtr, outputIsPtr, info, neededImports)
		} else {
			bodyBuf.WriteString("\t\tOutput: nil,\n")
		}

		bodyBuf.WriteString("\t}\n")
		bodyBuf.WriteString("}\n")
	}

	var b bytes.Buffer
	b.WriteString("// Code generated by schemagen. DO NOT EDIT.\n\n")
	b.WriteString(fmt.Sprintf("package %s\n\n", pkgName))
	b.WriteString("import (\n")
	b.WriteString("\t\"github.com/infinity6-ai/gox/schemaz/schemaz\"\n")
	for _, impPath := range neededImports {
		b.WriteString(fmt.Sprintf("\t%q\n", impPath))
	}
	b.WriteString(")\n\n")
	b.Write(bodyBuf.Bytes())

	return b.Bytes(), nil
}

func writeUrlValueSlot(b *bytes.Buffer, slotName, slotField, typeName string, st *ast.StructType, parentIsPtr, slotIsPtr bool, info *typeInfo, neededImports map[string]string) {
	b.WriteString(fmt.Sprintf("\t\t%s: &schemaz.Schema{\n", slotName))
	b.WriteString("\t\t\tObject: func(read bool) map[string]*schemaz.Schema {\n")

	parentPrefix := "d.Req"
	parentType := "Req"
	if slotName == "RespHeaders" {
		parentPrefix = "d.Resp"
		parentType = "Resp"
	}

	if parentIsPtr {
		b.WriteString(fmt.Sprintf("\t\t\t\tif read && %s == nil {\n\t\t\t\t\treturn nil\n\t\t\t\t}\n", parentPrefix))
		b.WriteString(fmt.Sprintf("\t\t\t\tif %s == nil {\n\t\t\t\t\t%s = &%s{}\n\t\t\t\t}\n", parentPrefix, parentPrefix, parentType))
	}
	if slotIsPtr {
		b.WriteString(fmt.Sprintf("\t\t\t\tif read && %s.%s == nil {\n\t\t\t\t\treturn nil\n\t\t\t\t}\n", parentPrefix, slotField))
		b.WriteString(fmt.Sprintf("\t\t\t\tif %s.%s == nil {\n\t\t\t\t\t%s.%s = &%s{}\n\t\t\t\t}\n", parentPrefix, slotField, parentPrefix, slotField, typeName))
	}

	b.WriteString("\t\t\t\treturn map[string]*schemaz.Schema{\n")
	if st.Fields != nil {
		for _, f := range st.Fields.List {
			jsonTag := extractJsonName(f.Tag)
			if jsonTag == "-" || jsonTag == "" {
				continue
			}
			for _, ident := range f.Names {
				docStr := info.fieldDocs[typeName][ident.Name]
				urlParser := resolveUrlParser(f.Type, fmt.Sprintf("&%s.%s.%s", parentPrefix, slotField, ident.Name), slotName, neededImports, info.imports)
				b.WriteString(fmt.Sprintf("\t\t\t\t\t%q: {\n", jsonTag))
				if docStr != "" {
					b.WriteString(fmt.Sprintf("\t\t\t\t\t\tDesc: &schemaz.Desc{Summary: %q},\n", docStr))
				}
				b.WriteString(fmt.Sprintf("\t\t\t\t\t\tUrlValue: %s,\n", urlParser))
				b.WriteString("\t\t\t\t\t},\n")
			}
		}
	}
	b.WriteString("\t\t\t\t}\n")
	b.WriteString("\t\t\t},\n")
	b.WriteString("\t\t},\n")
}

func writePayloadSlot(b *bytes.Buffer, slotName, accessor, slotField, typeName string, st *ast.StructType, parentIsPtr, slotIsPtr bool, info *typeInfo, neededImports map[string]string) {
	b.WriteString(fmt.Sprintf("\t\t%s: &schemaz.Schema{\n", slotName))
	docSummary := info.typeDocs[typeName]
	if docSummary != "" {
		b.WriteString(fmt.Sprintf("\t\t\tDesc: &schemaz.Desc{Summary: %q},\n", docSummary))
	}
	b.WriteString("\t\t\tObject: func(read bool) map[string]*schemaz.Schema {\n")

	parentPrefix := "d.Resp"
	parentType := "Resp"
	if strings.HasPrefix(accessor, "d.Req") {
		parentPrefix = "d.Req"
		parentType = "Req"
	}

	if parentIsPtr {
		b.WriteString(fmt.Sprintf("\t\t\t\tif read && %s == nil {\n\t\t\t\t\treturn nil\n\t\t\t\t}\n", parentPrefix))
		b.WriteString(fmt.Sprintf("\t\t\t\tif %s == nil {\n\t\t\t\t\t%s = &%s{}\n\t\t\t\t}\n", parentPrefix, parentPrefix, parentType))
	}
	if slotIsPtr {
		b.WriteString(fmt.Sprintf("\t\t\t\tif read && %s == nil {\n\t\t\t\t\treturn nil\n\t\t\t\t}\n", accessor))
		b.WriteString(fmt.Sprintf("\t\t\t\tif %s == nil {\n\t\t\t\t\t%s = &%s{}\n\t\t\t\t}\n", accessor, accessor, typeName))
	}

	b.WriteString("\t\t\t\treturn map[string]*schemaz.Schema{\n")
	if st.Fields != nil {
		for _, f := range st.Fields.List {
			jsonTag := extractJsonName(f.Tag)
			if jsonTag == "-" || jsonTag == "" {
				continue
			}
			for _, ident := range f.Names {
				fieldDoc := info.fieldDocs[typeName][ident.Name]
				fieldAccessor := fmt.Sprintf("%s.%s", accessor, ident.Name)
				writeFieldSchema(b, "\t\t\t\t\t", jsonTag, fieldDoc, f.Type, fieldAccessor, info, neededImports)
			}
		}
	}
	b.WriteString("\t\t\t\t}\n")
	b.WriteString("\t\t\t},\n")
	b.WriteString("\t\t},\n")
}

func writeFieldSchema(b *bytes.Buffer, indent, jsonTag, docStr string, expr ast.Expr, accessor string, info *typeInfo, neededImports map[string]string) {
	fieldTypeStr, isPtr := resolveTypeName(expr)
	if isPtr && strings.Contains(fieldTypeStr, ".") && !strings.Contains(fieldTypeStr, "time.Time") && !strings.Contains(fieldTypeStr, "fsz.FileStat") {
		pkgAlias := strings.Split(fieldTypeStr, ".")[0]
		if impPath, ok := info.imports[pkgAlias]; ok {
			neededImports[pkgAlias] = impPath
		}
		rawType := strings.TrimPrefix(fieldTypeStr, "*")
		b.WriteString(fmt.Sprintf("%s%q: func() *schemaz.Schema {\n", indent, jsonTag))
		b.WriteString(fmt.Sprintf("%s\tif %s == nil {\n%s\t\t%s = new(%s)\n%s\t}\n", indent, accessor, indent, accessor, rawType, indent))
		b.WriteString(fmt.Sprintf("%s\treturn %s.Schema()\n", indent, accessor))
		b.WriteString(fmt.Sprintf("%s}(),\n", indent))
		return
	}

	b.WriteString(fmt.Sprintf("%s%q: {\n", indent, jsonTag))
	if docStr != "" {
		b.WriteString(fmt.Sprintf("%s\tDesc: &schemaz.Desc{Summary: %q},\n", indent, docStr))
	}

	// Check if slice/array
	if arrType, ok := expr.(*ast.ArrayType); ok {
		elemTypeStr, isPtr := resolveTypeName(arrType.Elt)
		sliceType := fmt.Sprintf("[]*%s", elemTypeStr)
		elemType := fmt.Sprintf("*%s", elemTypeStr)
		if !isPtr {
			sliceType = fmt.Sprintf("[]%s", elemTypeStr)
			elemType = elemTypeStr
		}

		if elemStruct, ok := info.structs[elemTypeStr]; ok {
			elemDoc := info.typeDocs[elemTypeStr]
			b.WriteString(fmt.Sprintf("%s\tArray: schemaz.NewArray(schemaz.ArrayOptions[%s, %s]{\n", indent, sliceType, elemType))
			b.WriteString(fmt.Sprintf("%s\t\tSlice: func() *%s {\n%s\t\t\tif %s == nil {\n%s\t\t\t\t%s = %s{}\n%s\t\t\t}\n%s\t\t\treturn &%s\n%s\t\t},\n", indent, sliceType, indent, accessor, indent, accessor, sliceType, indent, indent, accessor, indent))
			if isPtr {
				b.WriteString(fmt.Sprintf("%s\t\tNewElement: func(idx int) %s { return &%s{} },\n", indent, elemType, elemTypeStr))
				b.WriteString(fmt.Sprintf("%s\t\tGet: func(idx int, element *%s) *schemaz.Schema {\n", indent, elemType))
			} else {
				b.WriteString(fmt.Sprintf("%s\t\tNewElement: func(idx int) %s { return %s{} },\n", indent, elemType, elemTypeStr))
				b.WriteString(fmt.Sprintf("%s\t\tGet: func(idx int, element *%s) *schemaz.Schema {\n", indent, elemType))
			}
			b.WriteString(fmt.Sprintf("%s\t\t\treturn &schemaz.Schema{\n", indent))
			if elemDoc != "" {
				b.WriteString(fmt.Sprintf("%s\t\t\t\tDesc: &schemaz.Desc{Summary: %q},\n", indent, elemDoc))
			}
			b.WriteString(fmt.Sprintf("%s\t\t\t\tObject: func(_ bool) map[string]*schemaz.Schema {\n", indent))
			b.WriteString(fmt.Sprintf("%s\t\t\t\t\treturn map[string]*schemaz.Schema{\n", indent))

			for _, ef := range elemStruct.Fields.List {
				eTag := extractJsonName(ef.Tag)
				if eTag == "-" || eTag == "" {
					continue
				}
				for _, eIdent := range ef.Names {
					eDoc := info.fieldDocs[elemTypeStr][eIdent.Name]
					var eAccessor string
					if isPtr {
						eAccessor = fmt.Sprintf("(*element).%s", eIdent.Name)
					} else {
						eAccessor = fmt.Sprintf("element.%s", eIdent.Name)
					}
					writeFieldSchema(b, indent+"\t\t\t\t\t\t", eTag, eDoc, ef.Type, eAccessor, info, neededImports)
				}
			}
			b.WriteString(fmt.Sprintf("%s\t\t\t\t\t}\n", indent))
			b.WriteString(fmt.Sprintf("%s\t\t\t\t},\n", indent))
			b.WriteString(fmt.Sprintf("%s\t\t\t}\n", indent))
			b.WriteString(fmt.Sprintf("%s\t\t},\n", indent))
			b.WriteString(fmt.Sprintf("%s\t}),\n", indent))
			b.WriteString(fmt.Sprintf("%s},\n", indent))
			return
		} else if strings.Contains(elemTypeStr, ".") {
			if elemTypeStr == "solution.Solution" {
				b.WriteString(fmt.Sprintf("%s\tField: func() any { return &%s },\n", indent, accessor))
				b.WriteString(fmt.Sprintf("%s},\n", indent))
				return
			}
			pkgAlias := strings.Split(elemTypeStr, ".")[0]
			if impPath, ok := info.imports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			b.WriteString(fmt.Sprintf("%s\tArray: schemaz.NewArray(schemaz.ArrayOptions[%s, %s]{\n", indent, sliceType, elemType))
			b.WriteString(fmt.Sprintf("%s\t\tSlice: func() *%s {\n%s\t\t\tif %s == nil {\n%s\t\t\t\t%s = %s{}\n%s\t\t\t}\n%s\t\t\treturn &%s\n%s\t\t},\n", indent, sliceType, indent, accessor, indent, accessor, sliceType, indent, indent, accessor, indent))
			if isPtr {
				rawType := strings.TrimPrefix(elemType, "*")
				b.WriteString(fmt.Sprintf("%s\t\tNewElement: func(idx int) %s { return &%s{} },\n", indent, elemType, rawType))
				b.WriteString(fmt.Sprintf("%s\t\tGet: func(idx int, element *%s) *schemaz.Schema {\n", indent, elemType))
				b.WriteString(fmt.Sprintf("%s\t\t\treturn (*element).Schema()\n", indent))
			} else {
				b.WriteString(fmt.Sprintf("%s\t\tNewElement: func(idx int) %s { return %s{} },\n", indent, elemType, elemTypeStr))
				b.WriteString(fmt.Sprintf("%s\t\tGet: func(idx int, element *%s) *schemaz.Schema {\n", indent, elemType))
				b.WriteString(fmt.Sprintf("%s\t\t\treturn element.Schema()\n", indent))
			}
			b.WriteString(fmt.Sprintf("%s\t\t},\n", indent))
			b.WriteString(fmt.Sprintf("%s\t}),\n", indent))
			b.WriteString(fmt.Sprintf("%s},\n", indent))
			return
		}
	}

	fieldTypeStr, isPtr = resolveTypeName(expr)
	if fieldStruct, ok := info.structs[fieldTypeStr]; ok {
		b.WriteString(fmt.Sprintf("%s\tObject: func(read bool) map[string]*schemaz.Schema {\n", indent))
		if isPtr {
			b.WriteString(fmt.Sprintf("%s\t\tif read && %s == nil {\n%s\t\t\treturn nil\n%s\t\t}\n", indent, accessor, indent, indent))
			b.WriteString(fmt.Sprintf("%s\t\tif %s == nil {\n%s\t\t\t%s = &%s{}\n%s\t\t}\n", indent, accessor, indent, accessor, fieldTypeStr, indent))
		}
		b.WriteString(fmt.Sprintf("%s\t\treturn map[string]*schemaz.Schema{\n", indent))
		for _, ef := range fieldStruct.Fields.List {
			eTag := extractJsonName(ef.Tag)
			if eTag == "-" || eTag == "" {
				continue
			}
			for _, eIdent := range ef.Names {
				eDoc := info.fieldDocs[fieldTypeStr][eIdent.Name]
				eAccessor := fmt.Sprintf("%s.%s", accessor, eIdent.Name)
				writeFieldSchema(b, indent+"\t\t\t", eTag, eDoc, ef.Type, eAccessor, info, neededImports)
			}
		}
		b.WriteString(fmt.Sprintf("%s\t\t}\n", indent))
		b.WriteString(fmt.Sprintf("%s\t},\n", indent))
		b.WriteString(fmt.Sprintf("%s},\n", indent))
		return
	}

	// Normal Field binding
	b.WriteString(fmt.Sprintf("%s\tField: func() any { return &%s },\n", indent, accessor))
	b.WriteString(fmt.Sprintf("%s},\n", indent))
}

func resolveUrlParser(expr ast.Expr, ptrAccessor, slotName string, neededImports map[string]string, availableImports map[string]string) string {
	typeName, _ := resolveTypeName(expr)
	if strings.Contains(typeName, ".") {
		parts := strings.Split(typeName, ".")
		pkgAlias := parts[0]
		if pkgAlias == "lakedsz" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf("schemaz.ParseStrGet(%s, lakedsz.MustParse)", ptrAccessor)
		}
		if pkgAlias == "laketbnamez" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf("schemaz.ParseStrGet(%s, laketbnamez.MustParse)", ptrAccessor)
		}
		if pkgAlias == "storeid" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf(`schemaz.ParseStrGet(%s, func(v string) storeid.StoreId {
							if v == "" {
								return storeid.StoreId{}
							}
							return storeid.MustParse(v)
						})`, ptrAccessor)
		}
		if pkgAlias == "solution" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf("schemaz.ParseStrGet(%s, solution.MustParse)", ptrAccessor)
		}
		if pkgAlias == "fszsignmethod" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf("schemaz.ParseStrGet(%s, fszsignmethod.MustParseOptional)", ptrAccessor)
		}
		if pkgAlias == "laketbpathz" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			if slotName == "PathParams" {
				neededImports["strings"] = "strings"
				return fmt.Sprintf(`func() *schemaz.Parser[string] {
								return &schemaz.Parser[string]{
									Parse: func(v string) {
										*%s = laketbpathz.MustParse("i6tb://" + v)
									},
									Format: func() (string, any) {
										var v string
										if (*%s).Optional().IsPresent() {
											v = strings.TrimPrefix((*%s).Get(), "i6tb://")
										}
										return v, v
									},
								}
							}`, ptrAccessor, ptrAccessor, ptrAccessor)
			}
			return fmt.Sprintf("schemaz.ParseStrGet(%s, laketbpathz.MustParse)", ptrAccessor)
		}
		if pkgAlias == "solutiondomain" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf("solutiondomain.ParseStr(%s)", ptrAccessor)
		}
	}
	switch typeName {
	case "int", "int8", "int16", "int32", "int64":
		return fmt.Sprintf("schemaz.ParseStrNumber(%s)", ptrAccessor)
	case "uint", "uint8", "uint16", "uint32", "uint64":
		return fmt.Sprintf("schemaz.ParseUint(%s)", ptrAccessor)
	case "bool":
		return fmt.Sprintf("schemaz.ParseStrBool(%s)", ptrAccessor)
	case "float32", "float64":
		return fmt.Sprintf("schemaz.ParseFloat(%s)", ptrAccessor)
	default:
		return fmt.Sprintf("schemaz.ParseStr(%s)", ptrAccessor)
	}
}

func resolveTypeName(expr ast.Expr) (string, bool) {
	switch t := expr.(type) {
	case *ast.Ident:
		return t.Name, false
	case *ast.StarExpr:
		name, _ := resolveTypeName(t.X)
		return name, true
	case *ast.SelectorExpr:
		pkgName, _ := resolveTypeName(t.X)
		return fmt.Sprintf("%s.%s", pkgName, t.Sel.Name), false
	default:
		return exprToString(expr), false
	}
}

func exprToString(expr ast.Expr) string {
	switch t := expr.(type) {
	case *ast.Ident:
		return t.Name
	case *ast.StarExpr:
		return "*" + exprToString(t.X)
	case *ast.SelectorExpr:
		return exprToString(t.X) + "." + t.Sel.Name
	case *ast.ArrayType:
		return "[]" + exprToString(t.Elt)
	default:
		return ""
	}
}

func findFieldInStruct(st *ast.StructType, names ...string) *ast.Field {
	if st == nil || st.Fields == nil {
		return nil
	}
	for _, f := range st.Fields.List {
		for _, ident := range f.Names {
			for _, n := range names {
				if strings.EqualFold(ident.Name, n) {
					return f
				}
			}
		}
	}
	return nil
}

func extractJsonName(tagLit *ast.BasicLit) string {
	if tagLit == nil {
		return ""
	}
	tagVal := strings.Trim(tagLit.Value, "`")
	stTag := reflect.StructTag(tagVal)
	jsonTag := stTag.Get("json")
	if jsonTag == "" {
		return ""
	}
	parts := strings.Split(jsonTag, ",")
	return parts[0]
}

func cleanDoc(text string) string {
	lines := strings.Split(strings.TrimSpace(text), "\n")
	var cleaned []string
	for _, l := range lines {
		trimmed := strings.TrimSpace(l)
		if trimmed != "" {
			cleaned = append(cleaned, trimmed)
		}
	}
	return strings.Join(cleaned, " ")
}

func splitDocTitleAndSummary(rawDoc string) (string, string) {
	trimmed := strings.TrimSpace(rawDoc)
	if trimmed == "" {
		return "", ""
	}
	lines := strings.Split(trimmed, "\n")
	var cleanLines []string
	for _, l := range lines {
		t := strings.TrimSpace(l)
		if t != "" {
			cleanLines = append(cleanLines, t)
		}
	}
	if len(cleanLines) == 0 {
		return "", ""
	}
	if len(cleanLines) == 1 {
		line := cleanLines[0]
		if idx := strings.Index(line, ". "); idx > 0 {
			return strings.TrimSuffix(line[:idx], "."), strings.TrimSpace(line[idx+2:])
		}
		return line, line
	}
	title := strings.TrimSuffix(cleanLines[0], ".")
	summary := strings.Join(cleanLines[1:], " ")
	return title, summary
}

func generateTableDataFiles(dir, pkgName string, astPkg *ast.Package, info *typeInfo) ([]string, error) {
	var outFiles []string
	var filePaths []string
	for fp := range astPkg.Files {
		filePaths = append(filePaths, fp)
	}
	sort.Strings(filePaths)

	for _, fp := range filePaths {
		file := astPkg.Files[fp]
		baseName := filepath.Base(fp)
		if strings.HasSuffix(baseName, "_test.go") || strings.HasSuffix(baseName, ".donotedit.go") || strings.HasSuffix(baseName, ".gen.go") {
			continue
		}

		var structNames []string
		for _, decl := range file.Decls {
			gen, ok := decl.(*ast.GenDecl)
			if !ok || gen.Tok != token.TYPE {
				continue
			}
			for _, spec := range gen.Specs {
				ts, ok := spec.(*ast.TypeSpec)
				if !ok {
					continue
				}
				if _, ok := ts.Type.(*ast.StructType); ok {
					structNames = append(structNames, ts.Name.Name)
				}
			}
		}

		if len(structNames) == 0 {
			continue
		}

		code, err := generateTableFileSchema(pkgName, structNames, info)
		if err != nil {
			return nil, fmt.Errorf("error generating schemas for %s: %w", baseName, err)
		}
		if len(code) == 0 {
			continue
		}

		formatted, err := format.Source(code)
		if err != nil {
			return nil, fmt.Errorf("error formatting generated source for %s: %w\nSource:\n%s", baseName, err, string(code))
		}

		stem := strings.TrimSuffix(baseName, ".go")
		outPath := filepath.Join(dir, stem+".donotedit.go")
		if err := os.WriteFile(outPath, formatted, 0644); err != nil {
			return nil, fmt.Errorf("failed to write %s: %w", outPath, err)
		}
		outFiles = append(outFiles, outPath)
	}
	return outFiles, nil
}

func generateTableFileSchema(pkgName string, structNames []string, info *typeInfo) ([]byte, error) {
	var b bytes.Buffer
	neededImports := make(map[string]string)
	neededImports["schemaz"] = "github.com/infinity6-ai/gox/schemaz/schemaz"

	var methodsBuf bytes.Buffer

	hasValidStruct := false
	for _, sName := range structNames {
		st, ok := info.structs[sName]
		if !ok || st.Fields == nil {
			continue
		}

		hasJsonFields := false
		for _, f := range st.Fields.List {
			tag := extractJsonName(f.Tag)
			if tag != "" && tag != "-" {
				hasJsonFields = true
				break
			}
		}
		if !hasJsonFields {
			continue
		}
		hasValidStruct = true

		docSummary := info.typeDocs[sName]

		methodsBuf.WriteString(fmt.Sprintf("func (s *%s) Schema() *schemaz.Schema {\n", sName))
		methodsBuf.WriteString(fmt.Sprintf("\tif s == nil {\n\t\ts = &%s{}\n\t}\n", sName))
		methodsBuf.WriteString("\treturn &schemaz.Schema{\n")
		if docSummary != "" {
			methodsBuf.WriteString(fmt.Sprintf("\t\tDesc: &schemaz.Desc{Summary: %q},\n", docSummary))
		}
		methodsBuf.WriteString("\t\tObject: func(read bool) map[string]*schemaz.Schema {\n")
		methodsBuf.WriteString("\t\t\treturn map[string]*schemaz.Schema{\n")

		for _, f := range st.Fields.List {
			jsonTag := extractJsonName(f.Tag)
			if jsonTag == "" || jsonTag == "-" || len(f.Names) == 0 {
				continue
			}
			for _, ident := range f.Names {
				fieldDoc := info.fieldDocs[sName][ident.Name]
				fieldAccessor := fmt.Sprintf("s.%s", ident.Name)
				writeFieldSchema(&methodsBuf, "\t\t\t\t", jsonTag, fieldDoc, f.Type, fieldAccessor, info, neededImports)
			}
		}

		methodsBuf.WriteString("\t\t\t}\n")
		methodsBuf.WriteString("\t\t},\n")
		methodsBuf.WriteString("\t}\n")
		methodsBuf.WriteString("}\n\n")
	}

	if !hasValidStruct {
		return nil, nil
	}

	b.WriteString("// Code generated by schemagen. DO NOT EDIT.\n\n")
	b.WriteString(fmt.Sprintf("package %s\n\n", pkgName))
	b.WriteString("import (\n")
	var importLines []string
	for alias, path := range neededImports {
		if path == "github.com/infinity6-ai/gox/schemaz/schemaz" || alias == filepath.Base(path) || alias == "schemaz" {
			importLines = append(importLines, fmt.Sprintf("\t%q\n", path))
		} else {
			importLines = append(importLines, fmt.Sprintf("\t%s %q\n", alias, path))
		}
	}
	sort.Strings(importLines)
	for _, l := range importLines {
		b.WriteString(l)
	}
	b.WriteString(")\n\n")

	b.Write(methodsBuf.Bytes())
	return b.Bytes(), nil
}
