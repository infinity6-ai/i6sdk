package apisgen_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkspecz/internal/apisgen"
	"github.com/stretchr/testify/require"
)

func TestUnitApisgenGrouping(t *testing.T) {
	type testScenario struct {
		name        string
		apisContent string
		wantInApis  []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir, err := os.MkdirTemp("", "apisgen-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		apisFile := filepath.Join(tmpDir, "apis.go")
		err = os.WriteFile(apisFile, []byte(s.apisContent), 0644)
		require.NoError(t, err)

		outFile, err := apisgen.GenerateDir(tmpDir)
		require.NoError(t, err)
		require.NotEmpty(t, outFile)

		apisGenerated, err := os.ReadFile(outFile)
		require.NoError(t, err)
		apisStr := string(apisGenerated)

		for _, want := range s.wantInApis {
			require.Contains(t, apisStr, want)
		}
		require.NotContains(t, apisStr, "func (a *UserApis) UserAuthMe")
		require.NotContains(t, apisStr, "func (a *DatasetApis) DatasetListDatasets")
	}

	t.Run("Generates grouped API methods and SdkApis accessors", func(t *testing.T) {
		check(t, testScenario{
			name: "User and Dataset groups",
			apisContent: `package testapis

import (
	"context"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
)

type InvokerFunc func(ctx context.Context, api apiz.Api) (int, error)

type UserApis struct {
	userapiauthme.UserAuthMeId
	Invoker InvokerFunc
}

type DatasetApis struct {
	dszapidatasetlist.DatasetListDatasetsId
	Invoker InvokerFunc
}

type SdkApis struct {
	user    *UserApis
	dataset *DatasetApis
	Invoker InvokerFunc
}
`,
			wantInApis: []string{
				"func (a *UserApis) AuthMe(ctx context.Context, api *userapiauthme.Api) (int, error)",
				"func (a *DatasetApis) ListDatasets(ctx context.Context, api *dszapidatasetlist.Api) (int, error)",
				"func (a *SdkApis) User() *UserApis",
				"func (a *SdkApis) Dataset() *DatasetApis",
				"func NewApis(invoker InvokerFunc) *SdkApis",
				"func (a *SdkApis) UserAuthMe(ctx context.Context, api *userapiauthme.Api) (int, error)",
				"func (a *SdkApis) DatasetListDatasets(ctx context.Context, api *dszapidatasetlist.Api) (int, error)",
				"func (a *UserApis) Apis() []apiz.Api",
				"func (a *DatasetApis) Apis() []apiz.Api",
				"func (a *UserApis) Samples() UserSamples",
				"func (a *SdkApis) Samples() ApiSamples",
				"func (a *SdkApis) List() []apiz.Api",
			},
		})
	})
}
