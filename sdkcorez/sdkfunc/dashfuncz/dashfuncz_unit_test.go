package dashfuncz_test

import (
	"testing"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/stretchr/testify/require"
)

type mockDashFunc struct {
	dashfuncz.UnimplementedDashFunc
	dataset    lakedsz.Dataset
	dashName   string
	table      string
	partitions map[string]string
	params     any
	output     *schemaz.Schema
}

func (m *mockDashFunc) Dataset() lakedsz.Dataset {
	return m.dataset
}

func (m *mockDashFunc) DashName() string {
	return m.dashName
}

func (m *mockDashFunc) Table() string {
	return m.table
}

func (m *mockDashFunc) Partitions() map[string]string {
	return m.partitions
}

func (m *mockDashFunc) Params() any {
	return m.params
}

func (m *mockDashFunc) Output() *schemaz.Schema {
	return m.output
}

func TestUnitDashFuncInterface(t *testing.T) {
	t.Run("MockDashFunc satisfies DashFunc interface", func(t *testing.T) {
		ds := lakedsz.MustParse("demo-fashion")
		outSchema := &schemaz.Schema{}
		var fn dashfuncz.DashFunc = &mockDashFunc{
			dataset:    ds,
			dashName:   "funnel",
			table:      "dash",
			partitions: map[string]string{"store_id": "1"},
			params:     map[string]any{"month": "2026-11"},
			output:     outSchema,
		}

		require.Equal(t, ds, fn.Dataset())
		require.Equal(t, "funnel", fn.DashName())
		require.Equal(t, "dash", fn.Table())
		require.Equal(t, map[string]string{"store_id": "1"}, fn.Partitions())
		require.Equal(t, map[string]any{"month": "2026-11"}, fn.Params())
		require.Equal(t, outSchema, fn.Output())
	})

	t.Run("UnimplementedDashFunc panics on all methods", func(t *testing.T) {
		var u dashfuncz.UnimplementedDashFunc
		require.Panics(t, func() { _ = u.Dataset() })
		require.Panics(t, func() { _ = u.DashName() })
		require.Panics(t, func() { _ = u.Table() })
		require.Panics(t, func() { _ = u.Partitions() })
		require.Panics(t, func() { _ = u.Params() })
		require.Panics(t, func() { _ = u.Output() })
	})
}
