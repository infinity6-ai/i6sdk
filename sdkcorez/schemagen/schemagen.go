package schemagen

import (
	"fmt"
	"go/ast"
	"go/doc"
	"go/format"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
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
