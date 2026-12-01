package apicollectionz_test

import (
	"encoding/json"
	"testing"

	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapicustomerportalcreate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccesscreate"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/stretchr/testify/require"
)

func TestUnitProduceFuncSample(t *testing.T) {
	fn := &inferzrelevancefashionfbt.Func{}
	require.Nil(t, fn.Req)

	// Produce sample using DataRefs
	sampleMap := apicollectionz.ProduceFuncSample(fn)
	require.NotNil(t, sampleMap)

	// 1. Verify the Go struct was populated in memory!
	require.NotNil(t, fn.Req)
	require.NotNil(t, fn.Req.Input)
	require.Equal(t, "sample-dataset", fn.Req.Input.Dataset.Optional().Or(""))
	require.Equal(t, "", fn.Req.Input.SessionId)
	require.Equal(t, "", fn.Req.Input.UserId)
	require.Len(t, fn.Req.Input.Skus, 1)
	require.Equal(t, "", fn.Req.Input.Skus[0].SkuId)
	require.NotNil(t, fn.Req.Partitions)
	require.Equal(t, "", fn.Req.Partitions.StoreId)

	// 2. Verify JSON output has "" for strings and 1 item in array
	jsonBytes, err := json.Marshal(sampleMap)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	require.Contains(t, jsonStr, `"dataset":""`)
	require.Contains(t, jsonStr, `"skus":[{"sku_id":""}]`)
	require.Contains(t, jsonStr, `"session_id":""`)
	require.Contains(t, jsonStr, `"user_id":""`)
	require.Contains(t, jsonStr, `"store_id":""`)
}

func TestUnitProduceApiSample(t *testing.T) {
	api := &dszapicustomerportalcreate.Api{}
	require.Nil(t, api.Req)

	sampleMap := apicollectionz.ProduceApiSample(api)
	require.NotNil(t, sampleMap)

	// 1. Verify the Go struct was populated in memory!
	require.NotNil(t, api.Req)
	require.NotNil(t, api.Req.Params)
	require.Equal(t, "sample-dataset", api.Req.Params.Dataset.Optional().Or(""))
	require.NotNil(t, api.Req.Payload)
	require.Equal(t, "", api.Req.Payload.ReturnUrl)
	require.Equal(t, "", api.Req.Payload.Locale)

	// 2. Verify JSON output
	jsonBytes, err := json.Marshal(sampleMap)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	require.Contains(t, jsonStr, `"dataset":""`)
	require.Contains(t, jsonStr, `"return_url":""`)
	require.Contains(t, jsonStr, `"locale":""`)
}

func TestUnitProduceApiSampleComplex(t *testing.T) {
	// Tests API with numbers, strings, and maps: userapidatasettokenaccesscreate
	api := &userapidatasettokenaccesscreate.Api{}
	require.Nil(t, api.Req)

	sampleMap := apicollectionz.ProduceApiSample(api)
	require.NotNil(t, sampleMap)

	jsonBytes, err := json.Marshal(sampleMap)
	require.NoError(t, err)
	jsonStr := string(jsonBytes)

	// strings are ""
	require.Contains(t, jsonStr, `"dataset":""`)
	require.Contains(t, jsonStr, `"client_pub_key":""`)
	require.Contains(t, jsonStr, `"solution":""`)
	// numbers are 0
	require.Contains(t, jsonStr, `"exp_seconds":0`)
	require.Contains(t, jsonStr, `"grants":0`)
	// maps have 1 key with ""
	require.Contains(t, jsonStr, `"labels":{"key":""}`)
}
