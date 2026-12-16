package schemagen_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/schemagen"
	"github.com/stretchr/testify/require"
)

func TestUnitSchemagen(t *testing.T) {
	type testScenario struct {
		name          string
		goSource      string
		expectedInGen []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		tmpDir, err := os.MkdirTemp("", "schemagen-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		srcFile := filepath.Join(tmpDir, "api.go")
		err = os.WriteFile(srcFile, []byte(s.goSource), 0644)
		require.NoError(t, err)

		code, pkgName, err := schemagen.ParseAndGenerate(tmpDir)
		require.NoError(t, err)
		require.Equal(t, "sampleapi", pkgName)

		codeStr := string(code)
		for _, exp := range s.expectedInGen {
			require.Contains(t, codeStr, exp)
		}
	}

	t.Run("Generates PathParams and Payload with slice and doc comments", func(t *testing.T) {
		source := `package sampleapi

// Params has path segment parameters.
type Params struct {
	// Unique identifier for user.
	UserId string ` + "`json:\"userId\"`" + `
}

// Item represents a single data record.
type Item struct {
	// Item unique id.
	Id string ` + "`json:\"id\"`" + `
	// Item name.
	Name string ` + "`json:\"name\"`" + `
}

// Payload is the response body.
type Payload struct {
	// List of items returned.
	Items []*Item ` + "`json:\"items\"`" + `
}

type Req struct {
	Params *Params ` + "`json:\"params,omitempty\"`" + `
}

type Resp struct {
	Payload *Payload ` + "`json:\"payload\"`" + `
}

type Api struct {
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}
`
		check(t, testScenario{
			name:     "Generates PathParams and Payload with slice and doc comments",
			goSource: source,
			expectedInGen: []string{
				"package sampleapi",
				"func (d *Api) ApiDataRefs() *apiz.DataRefs {",
				"PathParams: &schemaz.Schema{",
				"\"userId\": {",
				"Summary: \"Unique identifier for user.\"",
				"UrlValue: schemaz.ParseStr(&d.Req.Params.UserId)",
				"RespBody: &schemaz.Schema{",
				"\"items\": {",
				"Summary: \"List of items returned.\"",
				"Array: schemaz.NewArray(schemaz.ArrayOptions[[]*Item, *Item]{",
				"\"id\": {",
				"Summary: \"Item unique id.\"",
				"Field: func() any { return &(*element).Id }",
				"\"name\": {",
				"Summary: \"Item name.\"",
				"Field: func() any { return &(*element).Name }",
				"QueryParams: nil",
				"ReqHeaders:  nil",
				"ReqBody:     nil",
				"RespHeaders: nil",
			},
		})
	})

	t.Run("Generates enriched ApiSpec and ApiDataRefs when ApiRoute is defined", func(t *testing.T) {
		source := `package sampleapi

import (
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemaz"
)

type Params struct {
	Id string ` + "`json:\"id\"`" + `
}

type Req struct {
	Params *Params ` + "`json:\"params\"`" + `
}

type Resp struct{}

// Sample Item Get
// Retrieves a single item record from the dataset.
type Api struct {
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}

func (d *Api) ApiRoute() apiz.ApiSpec {
	return apiz.ApiSpec{
		Id:     "sample-item-get",
		Method: "GET",
		Path:   "/items/{id}",
		Desc: func() *schemaz.Desc {
			return &schemaz.Desc{
				Labels: map[string]string{"servname": "sample"},
			}
		},
	}
}
`
		check(t, testScenario{
			name:     "Generates enriched ApiSpec and ApiDataRefs when ApiRoute is defined",
			goSource: source,
			expectedInGen: []string{
				"func (d *Api) ApiSpec() apiz.ApiSpec {",
				"spec := d.ApiRoute()",
				"origDesc := spec.Desc",
				"if desc.Name == \"\" {",
				"desc.Name = \"Sample Item Get\"",
				"if desc.Summary == \"\" {",
				"desc.Summary = \"Retrieves a single item record from the dataset.\"",
				"return desc",
				"return spec",
				"func (d *Api) ApiDataRefs() *apiz.DataRefs {",
			},
		})
	})

	t.Run("Generates DashDataRefs for DashFunc", func(t *testing.T) {
		source := `package sampleapi

import "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"

type ReqInput struct {
	Count int ` + "`json:\"count\"`" + `
}

type Req struct {
	Input *ReqInput ` + "`json:\"input\"`" + `
}

type RespOutput struct {
	Total int ` + "`json:\"total\"`" + `
}

type Resp struct {
	Output *RespOutput ` + "`json:\"output\"`" + `
}

type Func struct {
	dashfuncz.UnimplementedDashFunc ` + "`json:\"-\"`" + `
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}
`
		check(t, testScenario{
			name:     "Generates DashDataRefs for DashFunc",
			goSource: source,
			expectedInGen: []string{
				"package sampleapi",
				"func (d *Func) DashDataRefs() *dashfuncz.DashDataRefs {",
				"Input: &schemaz.Schema{",
				"Partitions: nil,",
				"Output: &schemaz.Schema{",
			},
		})
	})

	t.Run("Generates InferDataRefs with PreSelect and PostSelect for InferFunc", func(t *testing.T) {
		source := `package sampleapi

import "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"

type ReqInput struct {
	UserId string ` + "`json:\"user_id\"`" + `
}

type Req struct {
	Input *ReqInput ` + "`json:\"input\"`" + `
}

type Candidate struct {
	Sku string ` + "`json:\"sku\"`" + `
}

type RespPreSelect struct {
	Candidates []*Candidate ` + "`json:\"candidates\"`" + `
}

type RespPostSelect struct {
	Selected []string ` + "`json:\"selected\"`" + `
}

type RespOutput struct {
	RecId string ` + "`json:\"rec_id\"`" + `
}

type Resp struct {
	PreSelect  *RespPreSelect  ` + "`json:\"pre_select\"`" + `
	PostSelect *RespPostSelect ` + "`json:\"post_select\"`" + `
	Output     *RespOutput     ` + "`json:\"output\"`" + `
}

type Func struct {
	inferfuncz.UnimplementedInferFunc ` + "`json:\"-\"`" + `
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}
`
		check(t, testScenario{
			name:     "Generates InferDataRefs with PreSelect and PostSelect for InferFunc",
			goSource: source,
			expectedInGen: []string{
				"package sampleapi",
				"func (d *Func) InferDataRefs() *inferfuncz.InferDataRefs {",
				"Input: &schemaz.Schema{",
				"PreSelect: &schemaz.Schema{",
				"PostSelect: &schemaz.Schema{",
				"Output: &schemaz.Schema{",
				"func (d *Func) InferDataRefsV2() *inferspeczv2.InferDataRefs {",
				"Partitions: nil,",
				"Params:     nil,",
			},
		})
	})

	t.Run("Generates InferDataRefsV2 with Params for InferFunc", func(t *testing.T) {
		source := `package sampleapi

import (
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

type Params struct {
	SessionId string ` + "`json:\"session_id\"`" + `
}

type ReqInput struct {
	Params *Params ` + "`json:\"params\"`" + `
}

type ReqPartitions struct {
	StoreId string ` + "`json:\"store_id\"`" + `
}

type Req struct {
	Input      *ReqInput      ` + "`json:\"input\"`" + `
	Partitions *ReqPartitions ` + "`json:\"partitions\"`" + `
}

type RespPreSelect struct {
	RecId string ` + "`json:\"rec_id\"`" + `
}

type RespPostSelect struct {
	RecId string ` + "`json:\"rec_id\"`" + `
}

type Resp struct {
	PreSelect  *RespPreSelect  ` + "`json:\"pre_select\"`" + `
	PostSelect *RespPostSelect ` + "`json:\"post_select\"`" + `
}

type Func struct {
	inferfuncz.UnimplementedInferFunc ` + "`json:\"-\"`" + `
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}
`
		check(t, testScenario{
			name:     "Generates InferDataRefsV2 with Params for InferFunc",
			goSource: source,
			expectedInGen: []string{
				"package sampleapi",
				"func (d *Func) InferDataRefsV2() *inferspeczv2.InferDataRefs {",
				"Partitions: &schemaz.Schema{",
				"Params: &schemaz.Schema{",
				"d.Req.Input.Params.SessionId",
				"PreSelect: &schemaz.Schema{",
				"PostSelect: &schemaz.Schema{",
			},
		})
	})

	t.Run("GenerateDir writes out .donotedit.go file and ignores it on subsequent runs", func(t *testing.T) {
		tmpDir, err := os.MkdirTemp("", "schemagen-donotedit-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		srcFile := filepath.Join(tmpDir, "api.go")
		source := `package testpkg

type Req struct{}
type Resp struct{}
type Api struct {
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}
`
		err = os.WriteFile(srcFile, []byte(source), 0644)
		require.NoError(t, err)

		outFile, err := schemagen.GenerateDir(tmpDir)
		require.NoError(t, err)
		require.Equal(t, filepath.Join(tmpDir, "testpkg.donotedit.go"), outFile)

		// Verify file exists
		_, err = os.Stat(outFile)
		require.NoError(t, err)

		// Re-run should cleanly parse and regenerate without failing due to testpkg.donotedit.go
		outFile2, err := schemagen.GenerateDir(tmpDir)
		require.NoError(t, err)
		require.Equal(t, outFile, outFile2)
	})
}

func TestUnitSchemagenGenerateTree(t *testing.T) {
	tmpDir, err := os.MkdirTemp("", "schemagen-tree-*")
	require.NoError(t, err)
	defer os.RemoveAll(tmpDir)

	// 1. Create pkg1 with Api struct
	pkg1Dir := filepath.Join(tmpDir, "pkg1")
	require.NoError(t, os.MkdirAll(pkg1Dir, 0755))
	pkg1Src := `package pkg1

type Req struct {
	Id string ` + "`json:\"id\"`" + `
}

type Resp struct {
	Ok bool ` + "`json:\"ok\"`" + `
}

type Api struct {
	Req  *Req  ` + "`json:\"req\"`" + `
	Resp *Resp ` + "`json:\"resp\"`" + `
}
`
	require.NoError(t, os.WriteFile(filepath.Join(pkg1Dir, "api.go"), []byte(pkg1Src), 0644))

	// 2. Create pkg2/sub with Func struct
	pkg2SubDir := filepath.Join(tmpDir, "pkg2", "sub")
	require.NoError(t, os.MkdirAll(pkg2SubDir, 0755))
	pkg2Src := `package sub

type Input struct {
	Value string ` + "`json:\"val\"`" + `
}

type Output struct {
	Result string ` + "`json:\"res\"`" + `
}

type Func struct {
	Input  *Input  ` + "`json:\"input\"`" + `
	Output *Output ` + "`json:\"output\"`" + `
}
`
	require.NoError(t, os.WriteFile(filepath.Join(pkg2SubDir, "func.go"), []byte(pkg2Src), 0644))

	// 3. Create cmd/ignored dir (should be skipped)
	cmdDir := filepath.Join(tmpDir, "cmd")
	require.NoError(t, os.MkdirAll(cmdDir, 0755))
	require.NoError(t, os.WriteFile(filepath.Join(cmdDir, "main.go"), []byte("package main\nfunc main() {}\n"), 0644))

	// Run GenerateTree
	generated, err := schemagen.GenerateTree(tmpDir)
	require.NoError(t, err)
	require.Len(t, generated, 2)

	require.Contains(t, generated, filepath.Join(pkg1Dir, "pkg1.donotedit.go"))
	require.Contains(t, generated, filepath.Join(pkg2SubDir, "sub.donotedit.go"))

	// Verify files actually exist on disk
	_, err = os.Stat(filepath.Join(pkg1Dir, "pkg1.donotedit.go"))
	require.NoError(t, err)
	_, err = os.Stat(filepath.Join(pkg2SubDir, "sub.donotedit.go"))
	require.NoError(t, err)
}
