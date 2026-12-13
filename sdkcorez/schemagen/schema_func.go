package schemagen

import (
	"bytes"
	"fmt"
	"go/ast"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
)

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
