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
		name              string
		apisContent       string
		funcsContent      string
		dashFuncsContent  string
		inferFuncsContent string
		wantInApis        []string
		wantInFuncs       []string
		wantInDashFuncs   []string
		wantInInferFuncs  []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		tmpDir, err := os.MkdirTemp("", "apisgen-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		apisFile := filepath.Join(tmpDir, "apis.go")
		err = os.WriteFile(apisFile, []byte(s.apisContent), 0644)
		require.NoError(t, err)

		if s.funcsContent != "" {
			funcsFile := filepath.Join(tmpDir, "sdkfuncs.go")
			err = os.WriteFile(funcsFile, []byte(s.funcsContent), 0644)
			require.NoError(t, err)
		}

		if s.dashFuncsContent != "" {
			dashFuncsFile := filepath.Join(tmpDir, "dashfuncs.go")
			err = os.WriteFile(dashFuncsFile, []byte(s.dashFuncsContent), 0644)
			require.NoError(t, err)
		}

		if s.inferFuncsContent != "" {
			inferFuncsFile := filepath.Join(tmpDir, "inferfuncs.go")
			err = os.WriteFile(inferFuncsFile, []byte(s.inferFuncsContent), 0644)
			require.NoError(t, err)
		}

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

		if s.funcsContent != "" {
			funcsGenerated, err := os.ReadFile(filepath.Join(tmpDir, "sdkfuncs.donotedit.go"))
			require.NoError(t, err)
			funcsStr := string(funcsGenerated)

			for _, want := range s.wantInFuncs {
				require.Contains(t, funcsStr, want)
			}
			require.NotContains(t, funcsStr, "func (a *RelevanceFuncs) ProductRelevanceFashionFbtV1")
		}

		if s.dashFuncsContent != "" {
			dashGenerated, err := os.ReadFile(filepath.Join(tmpDir, "dashfuncs.donotedit.go"))
			require.NoError(t, err)
			dashStr := string(dashGenerated)

			for _, want := range s.wantInDashFuncs {
				require.Contains(t, dashStr, want)
			}
		}

		if s.inferFuncsContent != "" {
			inferGenerated, err := os.ReadFile(filepath.Join(tmpDir, "inferfuncs.donotedit.go"))
			require.NoError(t, err)
			inferStr := string(inferGenerated)

			for _, want := range s.wantInInferFuncs {
				require.Contains(t, inferStr, want)
			}
		}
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
			funcsContent: `package testapis

import (
	"context"
	"github.com/infinity6-ai/i6sdk/sdkcorez/productz/relevance/inferz/inferzrelevancefashionfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
)

type SdkFuncInvokerFunc func(ctx context.Context, fn sdkfuncz.Func) (int, error)

type RelevanceFuncs struct {
	inferzrelevancefashionfbt.RelevanceFashionFbtV1Id
	Invoker SdkFuncInvokerFunc
}

type SdkFuncs struct {
	relevance *RelevanceFuncs
	Invoker   SdkFuncInvokerFunc
}
`,
			dashFuncsContent: `package testapis

import (
	"context"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
)

type DashFuncInvokerFunc func(ctx context.Context, fn dashfuncz.DashFunc) (int, error)

type RelevanceDashFuncs struct {
	relevancefashiondashfunnel.RelevanceFashionDashFunnelV1Id
	Invoker DashFuncInvokerFunc
}

type SdkDashFuncs struct {
	relevance *RelevanceDashFuncs
	Invoker   DashFuncInvokerFunc
}
`,
			inferFuncsContent: `package testapis

import (
	"context"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

type InferFuncInvokerFunc func(ctx context.Context, fn inferfuncz.InferFunc) (int, error)

type RelevanceInferFuncs struct {
	relevancefashioninferfbt.RelevanceFashionInferFbtV1Id
	Invoker InferFuncInvokerFunc
}

type SdkInferFuncs struct {
	relevance *RelevanceInferFuncs
	Invoker   InferFuncInvokerFunc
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
			wantInFuncs: []string{
				"func (a *RelevanceFuncs) FashionFbtV1(ctx context.Context, fn *inferzrelevancefashionfbt.Func) (int, error)",
				"func (s *SdkFuncs) Relevance() *RelevanceFuncs",
				"func NewFuncs(invoker SdkFuncInvokerFunc) *SdkFuncs",
				"func (a *SdkFuncs) RelevanceFashionFbtV1(ctx context.Context, fn *inferzrelevancefashionfbt.Func) (int, error)",
				"func (a *RelevanceFuncs) Funcs() []sdkfuncz.Func",
				"func (a *RelevanceFuncs) Samples() RelevanceFuncSamples",
				"func (s *SdkFuncs) Samples() FuncSamples",
				"func (s *SdkFuncs) List() []sdkfuncz.Func",
			},
			wantInDashFuncs: []string{
				"func (a *RelevanceDashFuncs) FashionDashFunnelV1(ctx context.Context, fn *relevancefashiondashfunnel.Func) (int, error)",
				"func (s *SdkDashFuncs) Relevance() *RelevanceDashFuncs",
				"func NewDashFuncs(invoker DashFuncInvokerFunc) *SdkDashFuncs",
				"func (a *SdkDashFuncs) RelevanceFashionDashFunnelV1(ctx context.Context, fn *relevancefashiondashfunnel.Func) (int, error)",
				"func (a *RelevanceDashFuncs) Funcs() []dashfuncz.DashFunc",
				"func (a *RelevanceDashFuncs) Samples() RelevanceDashFuncSamples",
				"func (s *SdkDashFuncs) Samples() SdkDashFuncSamples",
				"func (s *SdkDashFuncs) List() []dashfuncz.DashFunc",
			},
			wantInInferFuncs: []string{
				"func (a *RelevanceInferFuncs) FashionInferFbtV1(ctx context.Context, fn *relevancefashioninferfbt.Func) (int, error)",
				"func (s *SdkInferFuncs) Relevance() *RelevanceInferFuncs",
				"func NewInferFuncs(invoker InferFuncInvokerFunc) *SdkInferFuncs",
				"func (a *SdkInferFuncs) RelevanceFashionInferFbtV1(ctx context.Context, fn *relevancefashioninferfbt.Func) (int, error)",
				"func (a *RelevanceInferFuncs) Funcs() []inferfuncz.InferFunc",
				"func (a *RelevanceInferFuncs) Samples() RelevanceInferFuncSamples",
				"func (s *SdkInferFuncs) Samples() SdkInferFuncSamples",
				"func (s *SdkInferFuncs) List() []inferfuncz.InferFunc",
			},
		})
	})
}
