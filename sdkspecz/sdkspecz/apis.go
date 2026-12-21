package sdkspecz

import (
	"context"
	"fmt"
	"reflect"
	"sync"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/routez/sampleroutez/routezsamplefraction"
	_ "github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapicustomerportalcreate"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetsolutions"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidomainsolutionget"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapiloadresultbatchsummary"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapiloadresultcatalog"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapimodelget"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapipaymentautorenewupdate"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapipaymentlist"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapiplanlist"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisignedurl"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistorecreate"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistoredisplaycreate"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistoredisplaylist"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistorelist"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapistripecheckout"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisubscriptionget"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapisubscriptionplanupdate"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapitableget"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapitablelist"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapibatchsummary"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapigeturl"
	"github.com/infinity6-ai/i6sdk/apiingestz/ingestzapistreamevent"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/clearstorestart"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/pipeget"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/pipelist"
	"github.com/infinity6-ai/i6sdk/apipipez/pipe/schedulerlist"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/pipebatchingeststart"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/pipemainstart"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/schedulermainactivate"
	"github.com/infinity6-ai/i6sdk/apipipez/relevance/schedulermaindeactivate"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapidelete"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapideletecache"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiget"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapigetsqlite"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiinit"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapilist"
	"github.com/infinity6-ai/i6sdk/apistatecachez/statecacheapiput"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelmetadata"
	"github.com/infinity6-ai/i6sdk/apitfz/tfzapimodelpredict"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthdevicecode"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthdevicetoken"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthexchange"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthgoogle"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthlogout"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordreset"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignin"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthpasswordsignup"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapiconfsettings"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccessattenuate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccesscreate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefresh"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefreshcreate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefreshdelete"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefreshlist"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapitokencheck"
)

type InvokerFunc func(ctx context.Context, api apiz.Api) (int, error)

// DatasetApis groups all dataset catalog, store, pricing, and table endpoints from apidatasetz.
type DatasetApis struct {
	dszapicustomerportalcreate.DatasetCustomerPortalCreateId
	dszapidatasetlist.DatasetDatasetsListId
	dszapidatasetsolutions.DatasetSolutionsListId
	dszapidomainsolutionget.DatasetDomainGetId
	dszapiloadresultbatchsummary.DatasetResultLastBatchSummaryGetId
	dszapiloadresultcatalog.DatasetResultRelevanceFashionCatalogGetId
	dszapimodelget.DatasetModelGetId
	dszapipaymentautorenewupdate.DatasetPaymentAutoRenewUpdateId
	dszapipaymentlist.DatasetPaymentsListId
	dszapiplanlist.DatasetPlansListId
	dszapisignedurl.DatasetSignedUrlCreateId
	dszapistorecreate.DatasetStoreCreateId
	dszapistoredisplaycreate.DatasetStoreDisplayCreateId
	dszapistoredisplaylist.DatasetStoreDisplayListId
	dszapistorelist.DatasetStoreListId
	dszapistripecheckout.DatasetStripeCheckoutCreateId
	dszapisubscriptionget.DatasetSubscriptionGetId
	dszapisubscriptionplanupdate.DatasetSubscriptionPlanUpdateId
	dszapitableget.DatasetTableGetId
	dszapitablelist.DatasetTableListId

	Invoker InvokerFunc
	samples DatasetSamples
}

// IngestApis groups all ingestion, event telemetry, and streaming endpoints from apiingestz.
type IngestApis struct {
	ingestzapibatchsummary.IngestLastBatchSummaryGetId
	ingestzapigeturl.IngestUrlGetId
	ingestzapistreamevent.IngestStreamRelevanceFashionEventId

	Invoker InvokerFunc
	samples IngestSamples
}

// PipeApis groups all pipeline execution and scheduler endpoints from apipipez.
type PipeApis struct {
	clearstorestart.PipeClearStoreStartId
	pipeget.PipeGetId
	pipelist.PipeListId
	schedulerlist.PipeSchedulerListId

	Invoker InvokerFunc
	samples PipeSamples
}

// RelevanceApis groups all relevance domain pipeline and scheduler endpoints from apipipez.
type RelevanceApis struct {
	pipebatchingeststart.RelevanceFashionPipeBatchIngestStartId
	pipemainstart.RelevanceFashionPipeMainStartId
	schedulermainactivate.RelevanceFashionSchedulerMainActivateId
	schedulermaindeactivate.RelevanceFashionSchedulerMainDeactivateId

	Invoker InvokerFunc
	samples RelevanceSamples
}

// StatecacheApis groups all state cache endpoints from apistatecachez.
type StatecacheApis struct {
	statecacheapiinit.StatecacheInitId
	statecacheapiput.StatecachePutId
	statecacheapiget.StatecacheGetId
	statecacheapigetsqlite.StatecacheGetSqliteId
	statecacheapidelete.StatecacheDeleteId
	statecacheapideletecache.StatecacheDeleteCacheId
	statecacheapilist.StatecacheListId

	Invoker InvokerFunc
	samples StatecacheSamples
}

// TfApis groups all model metadata and prediction endpoints from apitfz.
type TfApis struct {
	tfzapimodelmetadata.TfModelMetadataGetId
	tfzapimodelpredict.TfModelPredictId

	Invoker InvokerFunc
	samples TfSamples
}

// UserApis groups all authentication, user identity, and token endpoints from apiuserz.
type UserApis struct {
	userapiauthdevicecode.UserAuthDeviceCodeCreateId
	userapiauthdevicetoken.UserAuthDeviceTokenCreateId
	userapiauthexchange.UserAuthExchangeId
	userapiauthgoogle.UserAuthGoogleSigninId
	userapiauthlogout.UserAuthLogoutId
	userapiauthme.UserAuthMeGetId
	userapiauthpasswordreset.UserAuthPasswordResetId
	userapiauthpasswordsignin.UserAuthPasswordSigninId
	userapiauthpasswordsignup.UserAuthPasswordSignupId
	userapiauthrefresh.UserAuthRefreshId
	userapiconfsettings.UserConfSettingsGetId
	userapidatasettokenaccessattenuate.UserDatasetTokenAccessAttenuateId
	userapidatasettokenaccesscreate.UserDatasetTokenAccessCreateId
	userapidatasettokenrefresh.UserDatasetTokenRefreshId
	userapidatasettokenrefreshcreate.UserDatasetTokenRefreshCreateId
	userapidatasettokenrefreshdelete.UserDatasetTokenRefreshDeleteId
	userapidatasettokenrefreshlist.UserDatasetTokenRefreshListId
	userapitokencheck.UserTokenCheckId

	Invoker InvokerFunc
	samples UserSamples
}

// SdkApis holds references to each domain group's API client and provides top-level accessors.
type SdkApis struct {
	user       *UserApis
	dataset    *DatasetApis
	ingest     *IngestApis
	pipe       *PipeApis
	relevance  *RelevanceApis
	statecache *StatecacheApis
	tf         *TfApis

	Invoker InvokerFunc
	samples ApiSamples
}

func (a *SdkApis) RoutezSampleFraction(ctx context.Context, api *routezsamplefraction.FractionApi) (int, error) {
	return a.Invoker(ctx, api)
}

var defaultApis = &SdkApis{}
var cachedMap map[string]apiz.Api
var cachedGroupMap map[string]string
var once sync.Once

func (a *SdkApis) initMaps() {
	once.Do(func() {
		list := a.List()
		cachedMap = make(map[string]apiz.Api, len(list))
		cachedGroupMap = make(map[string]string, len(list))

		for _, item := range list {
			cachedMap[item.ApiSpec().Id] = item
		}

		indexGroup := func(groupName string, items []apiz.Api) {
			for _, item := range items {
				cachedGroupMap[item.ApiSpec().Id] = groupName
			}
		}

		if a.Dataset() != nil {
			indexGroup("dataset", a.Dataset().Apis())
		}
		if a.Ingest() != nil {
			indexGroup("ingest", a.Ingest().Apis())
		}
		if a.Pipe() != nil {
			indexGroup("pipe", a.Pipe().Apis())
		}
		if a.Relevance() != nil {
			indexGroup("relevance", a.Relevance().Apis())
		}
		if a.Statecache() != nil {
			indexGroup("statecache", a.Statecache().Apis())
		}
		if a.Tf() != nil {
			indexGroup("tf", a.Tf().Apis())
		}
		if a.User() != nil {
			indexGroup("user", a.User().Apis())
		}
		cachedGroupMap["sample-fraction"] = "dummy"
	})
}

func (a *SdkApis) Map() map[string]apiz.Api {
	a.initMaps()
	return cachedMap
}

func (a *SdkApis) GroupMap() map[string]string {
	a.initMaps()
	return cachedGroupMap
}

func ApisList() []apiz.Api {
	return defaultApis.List()
}

func Apis() []apiz.Api {
	return defaultApis.List()
}

func Api(id string) apiz.Api {
	ret, ok := defaultApis.Map()[id]
	if !ok {
		panic("api not found: " + id)
	}
	return ret
}

func FindApi(id string) (apiz.Api, bool) {
	ret, ok := defaultApis.Map()[id]
	return ret, ok
}

// New creates a new instance of an API by ID ready for use.
func (a *SdkApis) New(id string) (apiz.Api, error) {
	tpl, ok := a.Map()[id]
	if !ok {
		return nil, fmt.Errorf("api not found: %s", id)
	}
	t := reflect.TypeOf(tpl)
	if t.Kind() == reflect.Ptr {
		t = t.Elem()
	}
	return reflect.New(t).Interface().(apiz.Api), nil
}

// Api creates a new instance of an API by ID ready for use (alias for New).
func (a *SdkApis) Api(id string) (apiz.Api, error) {
	return a.New(id)
}

// NewApi creates a new instance of an API by ID ready for use using defaultApis.
func NewApi(id string) (apiz.Api, error) {
	return defaultApis.New(id)
}

func ApiGroup(id string) string {
	return defaultApis.GroupMap()[id]
}
