package sdkspecz_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitDashFuncsCatalog(t *testing.T) {
	type testScenario struct {
		id        string
		wantTable string
		wantGroup string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		fn := sdkspecz.DashFunc(s.id)
		require.NotNil(t, fn)
		spec := fn.DashSpec()
		require.Equal(t, s.id, spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, s.wantTable, spec.Table)

		foundFn, ok := sdkspecz.FindDashFunc(s.id)
		require.True(t, ok)
		require.Equal(t, fn, foundFn)

		grp := sdkspecz.DashFuncGroup(s.id)
		require.Equal(t, s.wantGroup, grp)

		foundGrp, ok := sdkspecz.FindDashFuncGroup(s.id)
		require.True(t, ok)
		require.Equal(t, s.wantGroup, foundGrp)

		// Test Sample generation
		sample := sdkspecz.Sample(fn)
		require.NotNil(t, sample)
		sampleMap, ok := sample.(map[string]any)
		require.True(t, ok)
		require.Contains(t, sampleMap, "input")
		require.Contains(t, sampleMap, "partitions")
	}

	funcs := sdkspecz.AllDashFuncs()
	require.Len(t, funcs, 7)
	require.Equal(t, funcs, sdkspecz.DashFuncList())

	t.Run("Attached Revenue DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-attached-revenue",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})

	t.Run("Coverage DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-coverage",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})

	t.Run("Display Metrics Status DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-display-metrics-status",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})

	t.Run("Funnel DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-funnel",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})

	t.Run("Impacted Metrics By Showcase Category DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-impacted-metrics-by-showcase-category",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})

	t.Run("Impacted Metrics By Sku DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-impacted-metrics-by-sku",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})

	t.Run("List Showcase Categories DashFunc", func(t *testing.T) {
		check(t, testScenario{
			id:        "relevance-fashion-dash-list-showcase-categories",
			wantTable: "results.relevance-fashion-store-dash",
			wantGroup: "relevance",
		})
	})
}

func TestUnitDashFuncsLookupsNotFound(t *testing.T) {
	_, ok := sdkspecz.FindDashFunc("non-existent-dash-query")
	require.False(t, ok)

	require.Panics(t, func() {
		_ = sdkspecz.DashFunc("non-existent-dash-query")
	})

	grp, ok := sdkspecz.FindDashFuncGroup("non-existent-dash-query")
	require.False(t, ok)
	require.Empty(t, grp)

	require.Panics(t, func() {
		_ = sdkspecz.DashFuncGroup("non-existent-dash-query")
	})
}
