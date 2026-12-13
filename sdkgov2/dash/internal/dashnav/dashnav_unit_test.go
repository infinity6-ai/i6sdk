package dashnav_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkgov2/dash/internal/dashnav"
	"github.com/stretchr/testify/require"
)

func TestUnitDashNavRelevanceFashionFunnel(t *testing.T) {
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

	refs := fn.DashDataRefs()
	spec := fn.DashSpec()

	t.Run("GetDataset returns correct dataset", func(t *testing.T) {
		ds := dashnav.GetDataset(refs)
		require.Equal(t, targetDs, ds)
	})

	t.Run("SetDataset updates dataset in place", func(t *testing.T) {
		newDs := lakedsz.MustParse("updated-ds")
		dashnav.SetDataset(refs, newDs)
		require.Equal(t, newDs, dashnav.GetDataset(refs))
		dashnav.SetDataset(refs, targetDs) // restore
	})

	t.Run("GetPartitions returns store_id", func(t *testing.T) {
		partitions := dashnav.GetPartitions(refs)
		require.Equal(t, "store_abc", partitions["store_id"])
	})

	t.Run("GetParams returns min and max year months", func(t *testing.T) {
		params := dashnav.GetParams(refs)
		m, ok := params.(map[string]any)
		require.True(t, ok)
		require.Equal(t, "2026-01", m["min_year_month"])
		require.Equal(t, "2026-12", m["max_year_month"])
	})

	t.Run("GetDashName and GetTable return correct metadata from DashSpec", func(t *testing.T) {
		require.Equal(t, "relevance-fashion-dash-funnel", dashnav.GetDashName(spec))
		require.Equal(t, "results.relevance-fashion-store-dash", dashnav.GetTable(spec))
	})

	t.Run("JSON roundtrip preserves dashnav extraction", func(t *testing.T) {
		fnCopy := jsonz.MustCopy(fn, &relevancefashiondashfunnel.Func{})
		require.Equal(t, targetDs, dashnav.GetDataset(fnCopy.DashDataRefs()))
		require.Equal(t, "store_abc", dashnav.GetPartitions(fnCopy.DashDataRefs())["store_id"])
	})
}
