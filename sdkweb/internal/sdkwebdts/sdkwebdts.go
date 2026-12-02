// Package sdkwebdts extracts the docs of the handwritten modules of the web
// SDK from the .d.ts files tsc writes into dist/types: the classes reached
// from I6Sdk, their methods with their JSDoc, and the types they use.
//
// It reads only what tsc writes in declaration files: classes, type
// aliases, interfaces, and the other statements, which are skipped whole.
package sdkwebdts

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

// Sdk is the documentation of the handwritten modules.
type Sdk struct {
	Modules  []Module           `json:"modules"`
	Typedefs map[string]Typedef `json:"typedefs"`
}

type Module struct {
	Id          string   `json:"id"`
	Name        string   `json:"name"`
	CallPath    string   `json:"callPath"`
	Summary     string   `json:"summary"`
	Description string   `json:"description"`
	Methods     []Method `json:"methods"`
}

type Method struct {
	Name        string  `json:"name"`
	CallPath    string  `json:"callPath"`
	Summary     string  `json:"summary"`
	Description string  `json:"description"`
	Params      []Field `json:"params"`
	ReturnType  string  `json:"returnType"`
	ReturnDoc   string  `json:"returnDoc"`
}

type Typedef struct {
	Name        string  `json:"name"`
	Summary     string  `json:"summary"`
	Description string  `json:"description"`
	Properties  []Field `json:"properties"`
}

// Field is a method param or a typedef property.
type Field struct {
	Name     string `json:"name"`
	Type     string `json:"type"`
	Optional bool   `json:"optional"`
	Doc      string `json:"doc"`
}

// File is one .d.ts file.
type File struct {
	Name    string
	Content string
}

// Read extracts the docs from a .d.ts file, or from every .d.ts under a
// directory. srcPath, when set, is the JS source the .d.ts were made from
// (src/main): tsc 7 leaves the doc of a @typedef out of the .d.ts, so a
// typedef with no summary there takes the one of its @typedef comment.
func Read(dtsPath, srcPath string) (Sdk, error) {
	files, err := readFiles(dtsPath, ".d.ts")
	if err != nil {
		return Sdk{}, err
	}
	sdk, err := Extract(files)
	if err != nil || srcPath == "" {
		return sdk, err
	}
	sources, err := readFiles(srcPath, ".js")
	if err != nil {
		return Sdk{}, err
	}
	docs := typedefDocs(sources)
	for name, td := range sdk.Typedefs {
		if doc, ok := docs[name]; ok && td.Summary == "" {
			td.Summary, td.Description = doc.summary, doc.description
			sdk.Typedefs[name] = td
		}
	}
	return sdk, nil
}

var reJSDocComment = regexp.MustCompile(`(?s)/\*\*(.*?)\*/`)

// typedefDocs are the docs of the @typedef comments of JS files, by type
// name. A comment declaring more than one type documents none of them.
func typedefDocs(files []File) map[string]jsDoc {
	docs := map[string]jsDoc{}
	for _, f := range files {
		for _, m := range reJSDocComment.FindAllStringSubmatch(f.Content, -1) {
			doc := parseJSDoc(m[1])
			var names []string
			for _, t := range doc.tags {
				if t.tag == "typedef" && t.name != "" {
					names = append(names, t.name)
				}
			}
			if len(names) == 1 && doc.summary != "" {
				docs[names[0]] = doc
			}
		}
	}
	return docs
}

// readFiles reads a file, or every file with the suffix under a directory,
// in name order.
func readFiles(path, suffix string) ([]File, error) {
	info, err := os.Stat(path)
	if err != nil {
		return nil, fmt.Errorf("failed to read %s: %w", path, err)
	}
	if !info.IsDir() {
		b, err := os.ReadFile(path)
		if err != nil {
			return nil, fmt.Errorf("failed to read %s: %w", path, err)
		}
		return []File{{Name: path, Content: string(b)}}, nil
	}
	var files []File
	err = filepath.WalkDir(path, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(p, suffix) {
			return err
		}
		b, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(path, p)
		if err != nil {
			return err
		}
		files = append(files, File{Name: filepath.ToSlash(rel), Content: string(b)})
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("failed to read %s: %w", path, err)
	}
	sort.Slice(files, func(i, j int) bool { return files[i].Name < files[j].Name })
	return files, nil
}

// skippedTypePrefixes are the types of the forge APIs and SdkFuncs (on the
// API pages) and internal types.
var skippedTypePrefixes = []string{"api", "sdkFunc", "func", "dsz"}

// forgeAccessors are the I6Sdk accessors of the forge clients: not modules,
// their methods have pages of their own.
var forgeAccessors = map[string]bool{"apis": true, "funcs": true}

var reTypeIdent = regexp.MustCompile(`[A-Za-z_]\w*`)

// Extract extracts the docs from the files, read in order.
func Extract(files []File) (Sdk, error) {
	classes := map[string]*classDecl{}
	var aliases []*typeDecl
	for _, f := range files {
		decls, err := parseFile(f.Content)
		if err != nil {
			return Sdk{}, fmt.Errorf("%s: %w", f.Name, err)
		}
		for _, c := range decls.classes {
			classes[c.name] = c
		}
		aliases = append(aliases, decls.types...)
	}

	root, ok := classes["I6Sdk"]
	if !ok {
		return Sdk{}, fmt.Errorf("I6Sdk class not found in declarations")
	}

	type moduleDecl struct {
		id, callPath string
		class        *classDecl
		accessorDoc  jsDoc
	}
	modules := []moduleDecl{{id: "sdk", callPath: "sdk", class: root}}

	// Methods of I6Sdk with no params that return another class (sdk.infer(),
	// ...) are modules, not methods of sdk.
	accessors := map[string]bool{}
	for _, m := range root.methods {
		retType := cleanType(m.returnType)
		if len(m.params) > 0 || m.returnType == "" || strings.HasPrefix(m.name, "_") || classes[retType] == nil || retType == "I6Sdk" {
			continue
		}
		accessors[m.name] = true
		if forgeAccessors[m.name] {
			continue
		}
		modules = append(modules, moduleDecl{
			id:          strings.ToLower(m.name),
			callPath:    "sdk." + m.name + "()",
			class:       classes[retType],
			accessorDoc: m.doc,
		})
	}

	var sdk Sdk
	for _, mod := range modules {
		summary, description := mod.class.doc.summary, mod.class.doc.description
		if summary == "" {
			summary = mod.accessorDoc.summary
		}
		if description == "" {
			description = mod.accessorDoc.description
		}
		module := Module{
			Id:          mod.id,
			Name:        mod.class.name,
			CallPath:    mod.callPath,
			Summary:     summary,
			Description: description,
			Methods:     []Method{},
		}
		for _, m := range mod.class.methods {
			if strings.HasPrefix(m.name, "_") || strings.HasPrefix(m.name, "#") || (mod.id == "sdk" && accessors[m.name]) {
				continue
			}
			module.Methods = append(module.Methods, method(mod.callPath, m))
		}
		sdk.Modules = append(sdk.Modules, module)
	}

	sdk.Typedefs = typedefs(aliases, sdk.Modules)
	return sdk, nil
}

func method(modCallPath string, m methodDecl) Method {
	params := []Field{}
	for _, p := range m.params {
		name := p.name
		tag, ok := m.doc.tag("param", name)
		if !ok && strings.HasPrefix(name, "{") {
			// Destructured param: documented by the first @param tag.
			tag, ok = m.doc.tag("param", "")
			if ok && tag.name != "" {
				name = tag.name
			}
		}
		params = append(params, Field{Name: name, Type: cleanType(p.typ), Optional: p.optional, Doc: tag.comment})
	}
	ret, ok := m.doc.tag("returns", "")
	if !ok {
		ret, _ = m.doc.tag("return", "")
	}
	return Method{
		Name:        m.name,
		CallPath:    modCallPath + "." + m.name,
		Summary:     m.doc.summary,
		Description: m.doc.description,
		Params:      params,
		ReturnType:  cleanType(m.returnType),
		ReturnDoc:   ret.comment,
	}
}

// typedefs are the documented types: the ones reachable from the methods,
// so types used only inside one module stay out. What the skipped forge
// types reference is reachable too (it is documented on the API pages).
func typedefs(aliases []*typeDecl, modules []Module) map[string]Typedef {
	all := map[string]Typedef{}
	texts := map[string]string{}
	var queue []string
	for _, a := range aliases {
		name := cleanType(a.name)
		if hasAnyPrefix(name, skippedTypePrefixes) {
			queue = append(queue, a.text)
			continue
		}
		texts[name] += a.text
		props := []Field{}
		for _, p := range a.properties {
			if strings.HasPrefix(p.name, "_") || strings.HasPrefix(p.name, "#") {
				continue
			}
			props = append(props, Field{Name: p.name, Type: cleanType(p.typ), Optional: p.optional, Doc: p.doc.summary})
		}
		if _, seen := all[name]; !seen || len(props) > 0 {
			all[name] = Typedef{Name: name, Summary: a.doc.summary, Description: a.doc.description, Properties: props}
		}
	}

	for _, mod := range modules {
		for _, m := range mod.Methods {
			queue = append(queue, m.ReturnType)
			for _, p := range m.Params {
				queue = append(queue, p.Type)
			}
		}
	}
	reachable := map[string]Typedef{}
	for len(queue) > 0 {
		text := queue[len(queue)-1]
		queue = queue[:len(queue)-1]
		for _, id := range reTypeIdent.FindAllString(text, -1) {
			if td, ok := all[id]; ok {
				if _, done := reachable[id]; !done {
					reachable[id] = td
					queue = append(queue, texts[id])
				}
			}
		}
	}
	return reachable
}

func hasAnyPrefix(s string, prefixes []string) bool {
	for _, p := range prefixes {
		if strings.HasPrefix(s, p) {
			return true
		}
	}
	return false
}

var (
	reImportType = regexp.MustCompile(`import\("[^"]*"\)\.`)
	reDollarN    = regexp.MustCompile(`\$\d+\b`)
)

// cleanType is a type as the docs show it: types from other files are
// written import("./x.js").Name by tsc, and renamed ones Name$1. No type is
// any.
func cleanType(t string) string {
	if t == "" {
		return "any"
	}
	return strings.TrimSpace(reDollarN.ReplaceAllString(reImportType.ReplaceAllString(t, ""), ""))
}
