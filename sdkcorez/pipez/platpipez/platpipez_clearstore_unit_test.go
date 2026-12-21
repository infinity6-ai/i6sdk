package platpipez_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/pipez/platpipez"
	"github.com/stretchr/testify/require"
)

func TestUnitClearStore(t *testing.T) {
	t.Run("pipe identity and params", func(t *testing.T) {
		p := &platpipez.ClearStore{StoreId: "test-a", DryRun: true}
		p.SetDataset(lakedsz.MustParse("myds"))
		require.Equal(t, solutiondomain.PlatPlat, p.SolutionDomain())
		require.Equal(t, "clear-store-pipeline", p.Pipename())
		require.Equal(t, "a.clear-store-pipeline.d.myds.s.test-a", p.Concurrent())
		require.Equal(t, map[string]string{"dataset": "myds", "store_id": "test-a", "dry_run": "true", "force": "false"}, p.Params())
		require.NotNil(t, p.Schema())
	})

	type testScenario struct {
		storeId string
		force   bool
		ok      bool
	}
	check := func(t *testing.T, s testScenario) {
		t.Helper()
		err := (&platpipez.ClearStore{StoreId: s.storeId, Force: s.force}).Validate()
		if s.ok {
			require.NoError(t, err)
		} else {
			require.Error(t, err)
		}
	}

	t.Run("validate", func(t *testing.T) {
		check(t, testScenario{storeId: "test-a", ok: true})
		check(t, testScenario{storeId: "test", ok: true})
		check(t, testScenario{storeId: "prod1", ok: false})
		check(t, testScenario{storeId: "prod1", force: true, ok: true})
		check(t, testScenario{storeId: "", force: true, ok: false})
		check(t, testScenario{storeId: "test/../x", force: true, ok: false})
		check(t, testScenario{storeId: "Test-a", force: true, ok: false})
	})
}
