package dashnav_test

import (
	"encoding/json"
	"reflect"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkgov2/dash/internal/dashnav"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitDashNavAllRegisteredDashFuncs(t *testing.T) {
	allFuncs := sdkspecz.Funcs()
	require.NotEmpty(t, allFuncs)

	targetDs := lakedsz.MustParse("test-dataset")

	testedCount := 0
	for _, fn := range allFuncs {
		spec := fn.SdkFuncSpec()
		if spec.Typ != sdkfuncz.TypClientQuery {
			continue
		}
		testedCount++

		t.Run("Roundtrip dataset for "+spec.Id, func(t *testing.T) {
			fnType := reflect.TypeOf(fn).Elem()

			// 1. Instantiate fresh func instance via reflection
			instance := reflect.New(fnType).Interface().(sdkfuncz.Func)

			// 2. Set dataset using dashnav
			err := dashnav.SetDataset(instance, targetDs)
			require.NoError(t, err)

			// 3. Format to JSON
			rawJSON, err := json.Marshal(instance)
			require.NoError(t, err)
			require.Contains(t, string(rawJSON), "test-dataset")

			// 4. Parse JSON back into a new instance
			reloaded := reflect.New(fnType).Interface().(sdkfuncz.Func)
			err = json.Unmarshal(rawJSON, reloaded)
			require.NoError(t, err)

			// 5. Verify GetDataset retrieves "test-dataset" from the reloaded instance
			gotDs, err := dashnav.GetDataset(reloaded)
			require.NoError(t, err)
			require.Equal(t, targetDs, gotDs)

			// 6. Verify DashName and Table
			dashName := dashnav.GetDashName(reloaded)
			require.NotEmpty(t, dashName)
		})
	}

	require.GreaterOrEqual(t, testedCount, 7, "expected to validate at least 7 registered dash funcs")
}

func TestUnitDashNavRelevanceFashionFunnelDetailed(t *testing.T) {
	targetDs := lakedsz.MustParse("fashion-store-ds")

	fn := &relevancefashiondashfunnel.Func{
		Req: &relevancefashiondashfunnel.Req{
			Input: &relevancefashiondashfunnel.ReqInput{
				Dataset: targetDs,
				Params: &relevancefashiondashfunnel.Params{
					MinYearMonth: "2026-01",
					MaxYearMonth: "2026-12",
				},
			},
			Partitions: &relevancefashiondashfunnel.ReqPartitions{
				StoreId: "store_abc",
			},
		},
	}

	t.Run("GetDataset returns correct dataset", func(t *testing.T) {
		ds, err := dashnav.GetDataset(fn)
		require.NoError(t, err)
		require.Equal(t, targetDs, ds)
	})

	t.Run("GetPartitions returns store_id", func(t *testing.T) {
		partitions, err := dashnav.GetPartitions(fn)
		require.NoError(t, err)
		require.Equal(t, "store_abc", partitions["store_id"])
	})

	t.Run("GetParams returns min and max year months", func(t *testing.T) {
		params, err := dashnav.GetParams(fn)
		require.NoError(t, err)
		m, ok := params.(map[string]any)
		require.True(t, ok)
		require.Equal(t, "2026-01", m["min_year_month"])
		require.Equal(t, "2026-12", m["max_year_month"])
	})

	t.Run("GetDashName and GetTable return correct metadata", func(t *testing.T) {
		require.Equal(t, "relevance-fashion-dash-funnel", dashnav.GetDashName(fn))
		require.Equal(t, "results.relevance-fashion-store-dash", dashnav.GetTable(fn))
	})
}
