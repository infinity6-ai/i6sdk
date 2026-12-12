package dash_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/dash"
	"github.com/stretchr/testify/require"
)

type FunnelResult struct {
	Count int `json:"count"`
}

func TestUnitDashFuncQuery(t *testing.T) {
	type testScenario struct {
		dataset    string
		dashName   string
		tableName  string
		partitions map[string]string
		params     any
		mockData   []byte
		wantResult FunnelResult
		wantErr    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		q := &dash.Query[FunnelResult]{
			DatasetName:  s.dataset,
			Name:         s.dashName,
			TableName:    s.tableName,
			PartitionMap: s.partitions,
			Parameters:   s.params,
		}

		require.Equal(t, s.dataset, q.Dataset())
		require.Equal(t, s.dashName, q.DashName())
		require.Equal(t, s.tableName, q.Table())
		require.Equal(t, s.partitions, q.Partitions())
		require.Equal(t, s.params, q.Params())

		err := q.SetResult(s.mockData)
		if s.wantErr != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErr)
			return
		}
		require.NoError(t, err)
		require.Equal(t, s.wantResult, q.Result)
	}

	t.Run("Hydrates query result correctly", func(t *testing.T) {
		check(t, testScenario{
			dataset:  "demo_fashion",
			dashName: "funnel",
			params:   map[string]any{"month": "2026-11"},
			mockData: []byte(`{"count": 42}`),
			wantResult: FunnelResult{
				Count: 42,
			},
		})
	})

	t.Run("Empty raw bytes results in zero value", func(t *testing.T) {
		check(t, testScenario{
			dataset:    "demo_fashion",
			dashName:   "funnel",
			mockData:   nil,
			wantResult: FunnelResult{Count: 0},
		})
	})

	t.Run("Malformed JSON returns error", func(t *testing.T) {
		check(t, testScenario{
			dataset:  "demo_fashion",
			dashName: "funnel",
			mockData: []byte(`{bad json`),
			wantErr:  "dash: failed to unmarshal result for query",
		})
	})
}
