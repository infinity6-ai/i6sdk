package sdkspecz_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/pipeget"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/pipemainstart"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiinit"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitApis(t *testing.T) {
	apis := sdkspecz.Apis()
	require.NotEmpty(t, apis)

	expectedIds := []string{
		"dataset-domain-get",
		"tf-model-metadata-get",
		"user-auth-device-code-create",
		"user-auth-device-token-create",
		"user-auth-exchange",
		"user-auth-google-signin",
		"user-auth-logout",
		"user-auth-me-get",
		"user-auth-password-reset",
		"user-auth-password-signin",
		"user-auth-password-signup",
		"user-auth-refresh",
		"user-conf-settings-get",
		"user-dataset-token-access-attenuate",
		"user-dataset-token-access-create",
		"user-dataset-token-refresh",
		"user-dataset-token-refresh-create",
		"user-dataset-token-refresh-delete",
		"user-dataset-token-refresh-list",
		"user-token-check",
		"statecache-init",
	}

	type testScenario struct {
		apiId string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		api := sdkspecz.Api(s.apiId)
		require.NotNil(t, api)
		spec := api.ApiSpec()
		require.Equal(t, s.apiId, spec.Id)
		require.NotEmpty(t, spec.Method)
		require.NotEmpty(t, spec.Path)
	}

	for _, id := range expectedIds {
		t.Run(id, func(t *testing.T) {
			check(t, testScenario{apiId: id})
		})
	}
}

func TestUnitApiNotFound(t *testing.T) {
	require.Panics(t, func() {
		sdkspecz.Api("non-existent-api-id")
	})

	api, ok := sdkspecz.FindApi("non-existent-api-id")
	require.False(t, ok)
	require.Nil(t, api)

	api, ok = sdkspecz.FindApi("user-auth-me-get")
	require.True(t, ok)
	require.NotNil(t, api)
}

func TestUnitSdkApisMethodShadowing(t *testing.T) {
	called := false
	apis := &sdkspecz.SdkApis{
		Invoker: func(ctx context.Context, api apiz.Api) (int, error) {
			called = true
			return 200, nil
		},
	}

	code, err := apis.DatasetDatasetsList(context.Background(), &dszapidatasetlist.Api{})
	require.NoError(t, err)
	require.Equal(t, 200, code)
	require.True(t, called)
}

func TestUnitSdkApisGroupAccessors(t *testing.T) {
	calledPath := ""
	apis := sdkspecz.NewApis(func(ctx context.Context, api apiz.Api) (int, error) {
		calledPath = api.ApiSpec().Path
		return 201, nil
	})

	require.NotNil(t, apis.User())
	require.NotNil(t, apis.Dataset())
	require.NotNil(t, apis.Ingest())
	require.NotNil(t, apis.Pipe())
	require.NotNil(t, apis.Relevance())
	require.NotNil(t, apis.Tf())

	// Test User group
	code, err := apis.User().AuthMeGet(context.Background(), &userapiauthme.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.Equal(t, "/api/userz/auth/me", calledPath)
	require.NotEmpty(t, apis.User().Apis())

	// Test Dataset group
	code, err = apis.Dataset().DatasetsList(context.Background(), &dszapidatasetlist.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.NotEmpty(t, apis.Dataset().Apis())

	// Test Ingest group
	code, err = apis.Ingest().UrlGet(context.Background(), &ingestzapigeturl.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.NotEmpty(t, apis.Ingest().Apis())

	// Test Pipe group
	code, err = apis.Pipe().Get(context.Background(), &pipeget.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.NotEmpty(t, apis.Pipe().Apis())

	// Test Relevance group
	code, err = apis.Relevance().FashionPipeMainStart(context.Background(), &pipemainstart.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.NotEmpty(t, apis.Relevance().Apis())

	// Test Tf group
	code, err = apis.Tf().ModelPredict(context.Background(), &tfzapimodelpredict.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.NotEmpty(t, apis.Tf().Apis())

	// Test Statecache group
	code, err = apis.Statecache().Init(context.Background(), &statecacheapiinit.Api{})
	require.NoError(t, err)
	require.Equal(t, 201, code)
	require.NotEmpty(t, apis.Statecache().Apis())

	// Test Total List aggregation
	allList := apis.List()
	totalCount := len(apis.User().Apis()) + len(apis.Dataset().Apis()) + len(apis.Ingest().Apis()) + len(apis.Pipe().Apis()) + len(apis.Relevance().Apis()) + len(apis.Statecache().Apis()) + len(apis.Tf().Apis()) + 1 // includes routezsamplefraction
	require.Equal(t, totalCount, len(allList))
}

func TestUnitApiGroup(t *testing.T) {
	require.Equal(t, "user", sdkspecz.ApiGroup("user-auth-me-get"))
	require.Equal(t, "dataset", sdkspecz.ApiGroup("dataset-datasets-list"))
	require.Equal(t, "ingest", sdkspecz.ApiGroup("ingest-url-get"))
	require.Equal(t, "pipe", sdkspecz.ApiGroup("pipe-list"))
	require.Equal(t, "relevance", sdkspecz.ApiGroup("relevance-fashion-pipe-main-start"))
	require.Equal(t, "statecache", sdkspecz.ApiGroup("statecache-init"))
	require.Equal(t, "tf", sdkspecz.ApiGroup("tf-model-predict"))
	require.Equal(t, "dummy", sdkspecz.ApiGroup("sample-fraction"))
	require.Equal(t, "", sdkspecz.ApiGroup("non-existent-api"))

	for _, api := range sdkspecz.Apis() {
		spec := api.ApiSpec()
		grp := sdkspecz.ApiGroup(spec.Id)
		require.NotEmpty(t, grp, "api %s must have a registered group", spec.Id)
	}
}

func TestUnitNewApi(t *testing.T) {
	t.Run("Successfully creates fresh api instance by ID", func(t *testing.T) {
		api1, err := sdkspecz.NewApi("user-auth-me-get")
		require.NoError(t, err)
		require.NotNil(t, api1)

		api2, err := sdkspecz.NewApi("user-auth-me-get")
		require.NoError(t, err)
		require.NotNil(t, api2)

		require.False(t, api1 == api2)
		require.Equal(t, "user-auth-me-get", api1.ApiSpec().Id)
	})

	t.Run("SdkApis.New creates fresh api instance by ID", func(t *testing.T) {
		apis := sdkspecz.NewApis(nil)
		api, err := apis.New("dataset-datasets-list")
		require.NoError(t, err)
		require.NotNil(t, api)
		require.Equal(t, "dataset-datasets-list", api.ApiSpec().Id)
	})

	t.Run("Returns error when api ID is not found", func(t *testing.T) {
		api, err := sdkspecz.NewApi("non-existent-api-id")
		require.Error(t, err)
		require.Nil(t, api)
		require.Contains(t, err.Error(), "api not found")
	})
}
