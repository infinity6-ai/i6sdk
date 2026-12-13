package schemagen

import (
	"bytes"
	"fmt"
	"go/ast"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
)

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
