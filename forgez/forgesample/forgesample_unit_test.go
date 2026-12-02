package forgesample_test

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapicustomerportalcreate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccesscreate"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitSampleFromFunc(t *testing.T) {
	ctx := context.Background()
	fn := &inferzrelevancefashionfbt.Func{}

	sample := forgesample.SampleFromFunc(ctx, fn)
	require.NotNil(t, sample)

	jsonBytes, err := json.Marshal(sample)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	// Verify exact structure
	require.Contains(t, jsonStr, `"dataset":""`)
	require.Contains(t, jsonStr, `"session_id":""`)
	require.Contains(t, jsonStr, `"skus":[{"sku_id":""}]`)
	require.Contains(t, jsonStr, `"user_id":""`)
	require.Contains(t, jsonStr, `"store_id":""`)
}

func TestUnitSampleFromApi(t *testing.T) {
	ctx := context.Background()
	api := &dszapicustomerportalcreate.Api{}

	sample := forgesample.SampleFromApi(ctx, api)
	require.NotNil(t, sample)

	jsonBytes, err := json.Marshal(sample)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	require.Contains(t, jsonStr, `"dataset":""`)
	require.Contains(t, jsonStr, `"locale":""`)
	require.Contains(t, jsonStr, `"return_url":""`)
}

func TestUnitSampleFromApiComplex(t *testing.T) {
	ctx := context.Background()
	api := &userapidatasettokenaccesscreate.Api{}

	sample := forgesample.SampleFromApi(ctx, api)
	require.NotNil(t, sample)

	jsonBytes, err := json.Marshal(sample)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	// strings: ""
	require.Contains(t, jsonStr, `"dataset":""`)
	require.Contains(t, jsonStr, `"client_pub_key":""`)
	require.Contains(t, jsonStr, `"solution":""`)
	require.Contains(t, jsonStr, `"grants":""`)
	// numbers: 0
	require.Contains(t, jsonStr, `"exp_seconds":0`)
	// maps: 1 key
	require.Contains(t, jsonStr, `"labels":{"key":""}`)
}

func TestUnitSampleFromTypedef(t *testing.T) {
	itemTd := &typeastz.Typedef{
		Head: &typeastz.Tuple{Typ: "object", Name: "Item"},
		Properties: typeastz.NewTuples([]typeastz.Tuple{
			{Typ: "string", Name: "id"},
			{Typ: "number", Name: "count"},
			{Typ: "boolean", Name: "active"},
		}),
	}

	rootTd := &typeastz.Typedef{
		Head: &typeastz.Tuple{Typ: "object", Name: "Root"},
		Properties: typeastz.NewTuples([]typeastz.Tuple{
			{Typ: "string", Name: "title"},
			{Typ: "Array<Item>", Name: "items"},
			{Typ: "Record<string, string>", Name: "metadata"},
		}),
	}

	tdfs := typeastz.NewTypedefs([]*typeastz.Typedef{itemTd, rootTd})
	tdfMap := forgesample.IndexTypedefs(&tdfs)

	sample := forgesample.SampleFromTypedef(rootTd, tdfMap, make(map[string]bool))
	require.NotNil(t, sample)

	jsonBytes, err := json.Marshal(sample)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	require.Contains(t, jsonStr, `"title":""`)
	require.Contains(t, jsonStr, `"items":[{"active":false,"count":0,"id":""}]`)
	require.Contains(t, jsonStr, `"metadata":{"key":""}`)
}
