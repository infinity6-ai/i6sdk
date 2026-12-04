package apisgen

import (
	"bytes"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

// GoRef is one method the Go SDK exposes for an API or SDK function.
type GoRef struct {
	// Kind is "api" or "func".
	Kind string
	// Group is the group accessor (for example "User" for sdk.Apis().User()).
	// It is empty for a method declared directly on SdkApis or SdkFuncs.
	Group string
	// Method is the method name as called (for example "AuthMe").
	Method string
	// FullMethod is the method name before the group prefix is cleaned (for example "UserAuthMe").
	FullMethod string
	// Pkg is the package alias used in sdkspecz (for example "userapiauthme").
	Pkg string
	// PkgPath is the import path of Pkg.
	PkgPath string
	// Type is the request type name in Pkg (for example "Api" or "Func").
	Type string
	// SpecId is the API or SDK function id declared in Pkg (for example "user-auth-me").
	// GoRefs leaves it empty; GoRefsWithSpecIds fills it.
	SpecId string
}

// GoRefs reads apis.go and sdkfuncs.go in dir (the sdkspecz package) and returns every API and SDK function method of the Go SDK.
// It reads the same group structs GenerateDir reads, plus methods declared directly on SdkApis and SdkFuncs.
func GoRefs(dir string) ([]GoRef, error) {
	var refs []GoRef
	for _, f := range []struct{ file, kind, suffix, root, typ string }{
		{"apis.go", "api", "Apis", "SdkApis", "Api"},
		{"sdkfuncs.go", "func", "Funcs", "SdkFuncs", "Func"},
	} {
		path := filepath.Join(dir, f.file)
		if _, err := os.Stat(path); err != nil {
			return nil, fmt.Errorf("%s not found in %s: %w", f.file, dir, err)
		}
		fileRefs, err := goRefsFile(path, f.kind, f.suffix, f.root, f.typ)
		if err != nil {
			return nil, err
		}
		refs = append(refs, fileRefs...)
	}
	return refs, nil
}

func goRefsFile(path, kind, suffix, root, typ string) ([]GoRef, error) {
	node, err := parser.ParseFile(token.NewFileSet(), path, nil, parser.ParseComments)
	if err != nil {
		return nil, fmt.Errorf("failed to parse %s: %w", path, err)
	}

	importMap := make(map[string]string)
	for _, imp := range node.Imports {
		p := strings.Trim(imp.Path.Value, `"`)
		alias := filepath.Base(p)
		if imp.Name != nil {
			alias = imp.Name.Name
		}
		importMap[alias] = p
	}

	var refs []GoRef
	for _, decl := range node.Decls {
		switch d := decl.(type) {
		case *ast.GenDecl:
			if d.Tok != token.TYPE {
				continue
			}
			for _, spec := range d.Specs {
				ts, ok := spec.(*ast.TypeSpec)
				if !ok || !strings.HasSuffix(ts.Name.Name, suffix) {
					continue
				}
				st, ok := ts.Type.(*ast.StructType)
				if !ok || st.Fields == nil {
					continue
				}
				group := strings.TrimSuffix(ts.Name.Name, suffix)
				if ts.Name.Name == root {
					group = ""
				}
				for _, field := range st.Fields.List {
					if len(field.Names) != 0 {
						continue
					}
					se, ok := field.Type.(*ast.SelectorExpr)
					if !ok {
						continue
					}
					pkg, ok := se.X.(*ast.Ident)
					if !ok || !strings.HasSuffix(se.Sel.Name, "Id") {
						continue
					}
					full := strings.TrimSuffix(se.Sel.Name, "Id")
					refs = append(refs, GoRef{
						Kind:       kind,
						Group:      group,
						Method:     cleanMethodName(group, full),
						FullMethod: full,
						Pkg:        pkg.Name,
						PkgPath:    importMap[pkg.Name],
						Type:       typ,
					})
				}
			}
		case *ast.FuncDecl:
			// A method on the root struct taking (ctx, *pkg.Type), such as SdkApis.RoutezSampleFraction.
			if d.Recv == nil || len(d.Recv.List) != 1 || d.Type.Params == nil {
				continue
			}
			star, ok := d.Recv.List[0].Type.(*ast.StarExpr)
			if !ok {
				continue
			}
			recv, ok := star.X.(*ast.Ident)
			if !ok || recv.Name != root {
				continue
			}
			params := d.Type.Params.List
			if len(params) != 2 {
				continue
			}
			pstar, ok := params[1].Type.(*ast.StarExpr)
			if !ok {
				continue
			}
			se, ok := pstar.X.(*ast.SelectorExpr)
			if !ok {
				continue
			}
			pkg, ok := se.X.(*ast.Ident)
			if !ok {
				continue
			}
			refs = append(refs, GoRef{
				Kind:       kind,
				Method:     d.Name.Name,
				FullMethod: d.Name.Name,
				Pkg:        pkg.Name,
				PkgPath:    importMap[pkg.Name],
				Type:       se.Sel.Name,
			})
		}
	}
	return refs, nil
}

// GoRefsWithSpecIds returns GoRefs(dir) with SpecId filled from the source of each package.
// Package dirs are found with `go list`, run in dir. A package whose spec id can't be found is an error;
// every such package is listed.
func GoRefsWithSpecIds(dir string) ([]GoRef, error) {
	refs, err := GoRefs(dir)
	if err != nil {
		return nil, err
	}
	var paths []string
	seen := map[string]bool{}
	for _, r := range refs {
		if !seen[r.PkgPath] {
			seen[r.PkgPath] = true
			paths = append(paths, r.PkgPath)
		}
	}
	dirs, err := PkgDirs(dir, paths)
	if err != nil {
		return nil, err
	}
	var gaps []string
	for i, r := range refs {
		pkgDir, ok := dirs[r.PkgPath]
		if !ok {
			gaps = append(gaps, fmt.Sprintf("%s: package dir not found", r.PkgPath))
			continue
		}
		id, err := SpecId(pkgDir)
		if err != nil {
			gaps = append(gaps, fmt.Sprintf("%s: %v", r.PkgPath, err))
			continue
		}
		refs[i].SpecId = id
	}
	if len(gaps) > 0 {
		return nil, fmt.Errorf("go refs without spec id:\n  %s", strings.Join(gaps, "\n  "))
	}
	return refs, nil
}

// PkgDirs maps each import path to its source dir, using `go list` run in dir.
func PkgDirs(dir string, pkgPaths []string) (map[string]string, error) {
	if len(pkgPaths) == 0 {
		return map[string]string{}, nil
	}
	args := append([]string{"list", "-f", "{{.ImportPath}} {{.Dir}}"}, pkgPaths...)
	cmd := exec.Command("go", args...)
	cmd.Dir = dir
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	out, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("go list failed: %w: %s", err, stderr.String())
	}
	dirs := map[string]string{}
	for _, line := range strings.Split(strings.TrimSpace(string(out)), "\n") {
		path, pkgDir, ok := strings.Cut(line, " ")
		if ok {
			dirs[path] = pkgDir
		}
	}
	return dirs, nil
}

// SpecId returns the id an API or SDK function package declares, read from its non-test .go files.
// It accepts `spec.Id = "x"` (generated ApiSpec/SdkFuncSpec) and `Id: "x"` in a struct literal.
// The package must declare exactly one distinct id.
func SpecId(pkgDir string) (string, error) {
	files, err := filepath.Glob(filepath.Join(pkgDir, "*.go"))
	if err != nil {
		return "", err
	}
	ids := map[string]bool{}
	fset := token.NewFileSet()
	for _, f := range files {
		if strings.HasSuffix(f, "_test.go") {
			continue
		}
		node, err := parser.ParseFile(fset, f, nil, 0)
		if err != nil {
			return "", fmt.Errorf("failed to parse %s: %w", f, err)
		}
		ast.Inspect(node, func(n ast.Node) bool {
			switch x := n.(type) {
			case *ast.AssignStmt:
				if len(x.Lhs) == 1 && len(x.Rhs) == 1 {
					if se, ok := x.Lhs[0].(*ast.SelectorExpr); ok && se.Sel.Name == "Id" {
						if v, ok := stringLit(x.Rhs[0]); ok {
							ids[v] = true
						}
					}
				}
			case *ast.KeyValueExpr:
				if k, ok := x.Key.(*ast.Ident); ok && k.Name == "Id" {
					if v, ok := stringLit(x.Value); ok {
						ids[v] = true
					}
				}
			}
			return true
		})
	}
	switch len(ids) {
	case 0:
		return "", fmt.Errorf("no spec id in %s", pkgDir)
	case 1:
		for id := range ids {
			return id, nil
		}
	}
	var list []string
	for id := range ids {
		list = append(list, id)
	}
	sort.Strings(list)
	return "", fmt.Errorf("more than one spec id in %s: %s", pkgDir, strings.Join(list, ", "))
}

func stringLit(e ast.Expr) (string, bool) {
	bl, ok := e.(*ast.BasicLit)
	if !ok || bl.Kind != token.STRING {
		return "", false
	}
	v, err := strconv.Unquote(bl.Value)
	if err != nil || v == "" {
		return "", false
	}
	return v, true
}
