package forgesdk

import (
	"fmt"
	"go/ast"
	"go/doc"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"reflect"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
)

// FindRepoRoot traverses upwards until it finds a directory containing go.work or sdkgov2.
func FindRepoRoot(startDir ...string) (string, error) {
	dir := "."
	if len(startDir) > 0 && startDir[0] != "" {
		dir = startDir[0]
	}
	abs, err := filepath.Abs(dir)
	if err != nil {
		return "", err
	}
	curr := abs
	for {
		if _, err := os.Stat(filepath.Join(curr, "go.work")); err == nil {
			return curr, nil
		}
		if _, err := os.Stat(filepath.Join(curr, "sdkgov2")); err == nil {
			return curr, nil
		}
		parent := filepath.Dir(curr)
		if parent == curr {
			break
		}
		curr = parent
	}
	return abs, nil
}

// ParsedPackage holds AST and doc information for a parsed Go package.
type ParsedPackage struct {
	Name    string
	Doc     string
	DocPkg  *doc.Package
	FileSet *token.FileSet
}

// ParsePackageDir parses non-test Go source files in the specified directory using go/parser and go/doc.
func ParsePackageDir(dir string) (*ParsedPackage, error) {
	fset := token.NewFileSet()
	pkgs, err := parser.ParseDir(fset, dir, func(fi fs.FileInfo) bool {
		name := fi.Name()
		return !strings.HasSuffix(name, "_test.go") && !strings.HasSuffix(name, ".donotedit.go")
	}, parser.ParseComments)
	if err != nil {
		return nil, fmt.Errorf("failed to parse directory %q: %w", dir, err)
	}

	for pkgName, astPkg := range pkgs {
		docPkg := doc.New(astPkg, "./", doc.AllDecls)
		return &ParsedPackage{
			Name:    pkgName,
			Doc:     strings.TrimSpace(docPkg.Doc),
			DocPkg:  docPkg,
			FileSet: fset,
		}, nil
	}

	return nil, fmt.Errorf("no Go package found in %q", dir)
}

// ExtractStruct parses the specified struct definition from the package AST,
// extracting field types, JSON tags, doc comments, and required flags.
func (p *ParsedPackage) ExtractStruct(structName string) (*OptionsModel, error) {
	for _, t := range p.DocPkg.Types {
		if t.Name != structName {
			continue
		}

		if t.Decl == nil {
			continue
		}

		for _, spec := range t.Decl.Specs {
			typeSpec, ok := spec.(*ast.TypeSpec)
			if !ok || typeSpec.Name.Name != structName {
				continue
			}

			structType, ok := typeSpec.Type.(*ast.StructType)
			if !ok {
				continue
			}

			var fields []FieldModel
			for _, f := range structType.Fields.List {
				if len(f.Names) == 0 {
					continue // embedded field
				}
				name := f.Names[0].Name
				if !ast.IsExported(name) {
					continue
				}

				tagVal := ""
				jsonName := strings.ToLower(name)
				required := true

				if f.Tag != nil {
					rawTag := strings.Trim(f.Tag.Value, "`")
					tagVal = reflect.StructTag(rawTag).Get("json")
					if tagVal == "-" {
						continue // Explicitly ignored non-data field
					}
					if tagVal != "" {
						tagParts := strings.Split(tagVal, ",")
						jsonName = tagParts[0]
						if jsonName == "-" {
							continue
						}
						if len(tagParts) > 1 && tagParts[1] == "omitempty" {
							required = false
						}
					}
				}

				docText := strings.TrimSpace(f.Doc.Text())
				if docText == "" && f.Comment != nil {
					docText = strings.TrimSpace(f.Comment.Text())
				}

				fields = append(fields, FieldModel{
					Name:     name,
					JsonName: jsonName,
					Type:     exprToString(f.Type),
					Required: required,
					Doc:      docText,
				})
			}

			return &OptionsModel{
				Name:   structName,
				Doc:    strings.TrimSpace(t.Doc),
				Fields: fields,
			}, nil
		}
	}

	return nil, fmt.Errorf("struct %q not found in package %q", structName, p.Name)
}

// ExtractMethods finds all public methods attached to receiverType in the package AST.
func (p *ParsedPackage) ExtractMethods(receiverType string) ([]EngineMethodModel, error) {
	var methods []EngineMethodModel

	for _, t := range p.DocPkg.Types {
		if t.Name != receiverType {
			continue
		}

		for _, m := range t.Methods {
			if !ast.IsExported(m.Name) {
				continue
			}

			var params []FieldModel
			if m.Decl.Type.Params != nil {
				for _, param := range m.Decl.Type.Params.List {
					paramType := exprToString(param.Type)
					// Skip context.Context as it is handled natively per language
					if paramType == "context.Context" {
						continue
					}

					for _, name := range param.Names {
						params = append(params, FieldModel{
							Name:     name.Name,
							JsonName: camelz.P(name.Name).C(),
							Type:     paramType,
							Required: true,
						})
					}
				}
			}

			retType := "void"
			if m.Decl.Type.Results != nil {
				var retTypes []string
				for _, r := range m.Decl.Type.Results.List {
					typeName := exprToString(r.Type)
					// Skip error return type as it maps to language exceptions/rejections
					if typeName != "error" {
						retTypes = append(retTypes, typeName)
					}
				}
				if len(retTypes) > 0 {
					retType = retTypes[0]
				}
			}

			methods = append(methods, EngineMethodModel{
				Name:       m.Name,
				CamelName:  camelz.P(m.Name).C(),
				Doc:        strings.TrimSpace(m.Doc),
				Params:     params,
				ReturnType: retType,
			})
		}
	}

	return methods, nil
}

func exprToString(expr ast.Expr) string {
	switch e := expr.(type) {
	case *ast.Ident:
		return e.Name
	case *ast.StarExpr:
		return "*" + exprToString(e.X)
	case *ast.ArrayType:
		return "[]" + exprToString(e.Elt)
	case *ast.MapType:
		return fmt.Sprintf("map[%s]%s", exprToString(e.Key), exprToString(e.Value))
	case *ast.SelectorExpr:
		return fmt.Sprintf("%s.%s", exprToString(e.X), e.Sel.Name)
	case *ast.InterfaceType:
		return "any"
	case *ast.FuncType:
		return "func"
	case *ast.ChanType:
		return "chan"
	case *ast.Ellipsis:
		return "..." + exprToString(e.Elt)
	default:
		return fmt.Sprintf("%T", expr)
	}
}
