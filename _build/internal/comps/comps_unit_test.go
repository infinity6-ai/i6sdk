package comps

import (
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/require"
)

func repoRoot(t *testing.T) string {
	t.Helper()
	root, err := filepath.Abs("../../..")
	require.NoError(t, err)
	return root
}

func TestUnitCompsRegistry(t *testing.T) {
	type testScenario struct {
		compName string
		wantFind bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		c, found := Find(s.compName)
		require.Equal(t, s.wantFind, found)
		if s.wantFind {
			require.Equal(t, s.compName, c.Name)
			require.NotPanics(t, func() {
				got := MustFind(s.compName)
				require.Equal(t, s.compName, got.Name)
			})
		} else {
			require.Panics(t, func() {
				MustFind(s.compName)
			})
		}
	}

	all := All()
	require.Len(t, all, 15, "expected exactly 15 components")

	names := Names()
	require.Len(t, names, 15)
	require.Equal(t, "versionz", names[0])
	require.Equal(t, "sdkcorez", names[1])
	require.Equal(t, "sdkdocs", names[14])

	t.Run("Finds versionz component", func(t *testing.T) {
		check(t, testScenario{
			compName: "versionz",
			wantFind: true,
		})
	})

	t.Run("Finds sdkdocs component with forgez dep", func(t *testing.T) {
		check(t, testScenario{
			compName: "sdkdocs",
			wantFind: true,
		})
		c := MustFind("sdkdocs")
		require.Contains(t, c.Deps, "forgez")
	})

	t.Run("Returns false and panics for unknown component", func(t *testing.T) {
		check(t, testScenario{
			compName: "unknown-comp-xyz",
			wantFind: false,
		})
	})
}

func TestUnitCompsCapabilities(t *testing.T) {
	root := repoRoot(t)

	type scriptScenario struct {
		compName string
		want     bool
	}
	checkScript := func(t *testing.T, s scriptScenario) {
		t.Helper()
		got := HasTestScript(root, s.compName)
		require.Equal(t, s.want, got)
	}

	t.Run("sdkpy has cmd_unit_test.sh", func(t *testing.T) {
		checkScript(t, scriptScenario{
			compName: "sdkpy",
			want:     true,
		})
	})

	t.Run("sdkweb has cmd_unit_test.sh", func(t *testing.T) {
		checkScript(t, scriptScenario{
			compName: "sdkweb",
			want:     true,
		})
	})

	t.Run("versionz does not have cmd_unit_test.sh", func(t *testing.T) {
		checkScript(t, scriptScenario{
			compName: "versionz",
			want:     false,
		})
	})

	type bundleScenario struct {
		compName string
		want     bool
	}
	checkBundle := func(t *testing.T, s bundleScenario) {
		t.Helper()
		got := HasBundle(s.compName)
		require.Equal(t, s.want, got)
	}

	t.Run("sdkpy has bundle", func(t *testing.T) {
		checkBundle(t, bundleScenario{compName: "sdkpy", want: true})
	})
	t.Run("sdkweb has bundle", func(t *testing.T) {
		checkBundle(t, bundleScenario{compName: "sdkweb", want: true})
	})
	t.Run("i6cli has bundle", func(t *testing.T) {
		checkBundle(t, bundleScenario{compName: "i6cli", want: true})
	})
	t.Run("sdkdocs has bundle", func(t *testing.T) {
		checkBundle(t, bundleScenario{compName: "sdkdocs", want: true})
	})
	t.Run("sdkcorez does not have bundle", func(t *testing.T) {
		checkBundle(t, bundleScenario{compName: "sdkcorez", want: false})
	})

	type webTestScenario struct {
		compName string
		want     bool
	}
	checkWebTest := func(t *testing.T, s webTestScenario) {
		t.Helper()
		got := HasWebTest(s.compName)
		require.Equal(t, s.want, got)
	}

	t.Run("sdkweb has web test", func(t *testing.T) {
		checkWebTest(t, webTestScenario{compName: "sdkweb", want: true})
	})
	t.Run("sdkdocs has web test", func(t *testing.T) {
		checkWebTest(t, webTestScenario{compName: "sdkdocs", want: true})
	})
	t.Run("versionz does not have web test", func(t *testing.T) {
		checkWebTest(t, webTestScenario{compName: "versionz", want: false})
	})
}

func TestUnitCompsValidateGraph(t *testing.T) {
	type scenario struct {
		comps  []Comp
		errMsg string
	}

	check := func(t *testing.T, s scenario) {
		t.Helper()
		err := ValidateGraph(s.comps)
		if s.errMsg != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.errMsg)
			return
		}
		require.NoError(t, err)
	}

	t.Run("Official registry is a valid DAG", func(t *testing.T) {
		check(t, scenario{
			comps: All(),
		})
	})

	t.Run("Fails on duplicate component name", func(t *testing.T) {
		check(t, scenario{
			comps: []Comp{
				{Name: "a"},
				{Name: "a"},
			},
			errMsg: `duplicate component name: a`,
		})
	})

	t.Run("Fails on unknown dependency", func(t *testing.T) {
		check(t, scenario{
			comps: []Comp{
				{Name: "a", Deps: []string{"nonexistent"}},
			},
			errMsg: `component "a" has unknown dependency "nonexistent"`,
		})
	})

	t.Run("Fails on simple direct cycle", func(t *testing.T) {
		check(t, scenario{
			comps: []Comp{
				{Name: "a", Deps: []string{"b"}},
				{Name: "b", Deps: []string{"a"}},
			},
			errMsg: `dependency cycle detected`,
		})
	})

	t.Run("Fails on self-referential cycle", func(t *testing.T) {
		check(t, scenario{
			comps: []Comp{
				{Name: "a", Deps: []string{"a"}},
			},
			errMsg: `dependency cycle detected`,
		})
	})
}

func TestUnitCompsValidateDirs(t *testing.T) {
	root := repoRoot(t)

	t.Run("All 15 registered components have valid directories with go.mod", func(t *testing.T) {
		err := ValidateDirs(root, All())
		require.NoError(t, err)
	})

	t.Run("Fails when directory does not exist", func(t *testing.T) {
		fakeComps := []Comp{{Name: "nonexistent-comp"}}
		err := ValidateDirs(root, fakeComps)
		require.Error(t, err)
		require.Contains(t, err.Error(), "component directory missing")
	})
}
