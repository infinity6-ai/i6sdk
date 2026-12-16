package schemagen

import (
	"go/ast"
	"go/doc"
	"path/filepath"
	"reflect"
	"strings"
)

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
	hasInferRoute      bool
	hasInferSpec       bool
	hasInferRouteV2    bool
	hasInferSpecV2     bool
	hasInferDataRefsV2 bool
	embeddedFuncTyp    string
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
					if fd.Name.Name == "InferRouteV2" {
						info.hasInferRouteV2 = true
					}
					if fd.Name.Name == "InferSpecV2" {
						info.hasInferSpecV2 = true
					}
					if fd.Name.Name == "InferDataRefsV2" {
						info.hasInferDataRefsV2 = true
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
								info.embeddedFuncTyp = "sdkfunc"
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

func resolveTypeName(expr ast.Expr) (string, bool) {
	switch t := expr.(type) {
	case *ast.Ident:
		return t.Name, false
	case *ast.StarExpr:
		name, _ := resolveTypeName(t.X)
		return name, true
	case *ast.SelectorExpr:
		pkgName, _ := resolveTypeName(t.X)
		return strings.Join([]string{pkgName, t.Sel.Name}, "."), false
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
