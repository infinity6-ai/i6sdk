package schemagen

import (
	"bytes"
	"fmt"
	"go/ast"
	"strings"
)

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
	writePayloadSlotEx(b, slotName, accessor, slotField, typeName, st, parentIsPtr, slotIsPtr, "", "", false, info, neededImports)
}

func writePayloadSlotEx(b *bytes.Buffer, slotName, accessor, slotField, typeName string, st *ast.StructType, parentIsPtr, slotIsPtr bool, interAccessor, interType string, interIsPtr bool, info *typeInfo, neededImports map[string]string) {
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
	if interAccessor != "" && interIsPtr {
		b.WriteString(fmt.Sprintf("\t\t\t\tif read && %s == nil {\n\t\t\t\t\treturn nil\n\t\t\t\t}\n", interAccessor))
		b.WriteString(fmt.Sprintf("\t\t\t\tif %s == nil {\n\t\t\t\t\t%s = &%s{}\n\t\t\t\t}\n", interAccessor, interAccessor, interType))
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
		if pkgAlias == "statecachename" {
			if impPath, ok := availableImports[pkgAlias]; ok {
				neededImports[pkgAlias] = impPath
			}
			return fmt.Sprintf(`schemaz.ParseStrGet(%s, func(v string) statecachename.Name {
							if v == "" {
								return statecachename.Name{}
							}
							return statecachename.MustParse(v)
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
