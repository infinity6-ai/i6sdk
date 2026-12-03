package moldsdk

import (
	"context"
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/infinity6-ai/i6sdk/versionz/version"
)

// Parser coordinates the extraction of SdkModel from sdkspecz specifications and sdkgo runtime engines.
type Parser struct {
	funcParser *moldsdkfunc.Parser
}

// New constructs a new SdkModel Parser.
func New(schemaParser ...*schemamold.Parser) *Parser {
	var sp *schemamold.Parser
	if len(schemaParser) > 0 {
		sp = schemaParser[0]
	}
	return &Parser{
		funcParser: moldsdkfunc.New(sp),
	}
}

// Parse extracts the complete SdkModel.
func (p *Parser) Parse(ctx context.Context) (*SdkModel, error) {
	configModel := p.parseConfig()
	workflowModels := p.parseWorkflows(ctx)
	apiModels := p.parseApis()
	engineModels := p.parseEngines()

	return &SdkModel{
		Version:   version.Version(),
		Config:    configModel,
		Engines:   engineModels,
		Workflows: workflowModels,
		Apis:      apiModels,
	}, nil
}

func (p *Parser) parseConfig() ConfigModel {
	fields := []FieldModel{
		{Name: "Token", JsonName: "token", Type: "string", Required: false, Doc: "Static initial bearer token for authentication"},
		{Name: "Urls", JsonName: "urls", Type: "UrlConfig", Required: false, Doc: "Base service URLs for decsuite, tfinfer, and userz"},
		{Name: "CacheUrl", JsonName: "cache_url", Type: "string", Required: false, Doc: "Base storage URL for SQLite models and dashboards cache"},
		{Name: "MemoryCache", JsonName: "memory_cache", Type: "bool", Required: false, Doc: "When true, uses purely in-memory SQLite and token stores"},
	}

	urlFields := []FieldModel{
		{Name: "Decsuite", JsonName: "decsuite", Type: "string", Required: false, Doc: "Base URL for the Decision Suite (analytical/dataset) backend"},
		{Name: "Tfinfer", JsonName: "tfinfer", Type: "string", Required: false, Doc: "Base URL for TensorFlow ML inference backend"},
		{Name: "Userz", JsonName: "userz", Type: "string", Required: false, Doc: "Base URL for User identity and authentication backend"},
	}

	presets := map[string]map[string]string{
		"default": {
			"decsuite": sdkspecz.DefaultUrls.Decsuite,
			"tfinfer":  sdkspecz.DefaultUrls.Tfinfer,
			"userz":    sdkspecz.DefaultUrls.Userz,
		},
		"sandbox": {
			"decsuite": sdkspecz.SandboxUrls.Decsuite,
			"tfinfer":  sdkspecz.SandboxUrls.Tfinfer,
			"userz":    sdkspecz.SandboxUrls.Userz,
		},
		"staging": {
			"decsuite": sdkspecz.StagingUrls.Decsuite,
			"tfinfer":  sdkspecz.StagingUrls.Tfinfer,
			"userz":    sdkspecz.StagingUrls.Userz,
		},
	}

	return ConfigModel{
		Fields:    fields,
		UrlFields: urlFields,
		Presets:   presets,
	}
}

func (p *Parser) parseWorkflows(ctx context.Context) []WorkflowGroupModel {
	var results []WorkflowGroupModel

	funcsObj := &sdkspecz.SdkFuncs{}
	workflowGroups := []struct {
		name  string
		doc   string
		funcs []sdkfuncz.Func
	}{
		{
			name:  "relevance",
			doc:   "Relevance product workflow capabilities (recommendations and dashboard analytics)",
			funcs: funcsObj.Relevance().Funcs(),
		},
	}

	for _, g := range workflowGroups {
		var funcs []*moldsdkfunc.SdkFunc
		var groupTypedefs typeastz.Typedefs
		groupTypedefs.ExtractFrom(typeastz.BasicTypes())

		for _, fn := range g.funcs {
			parsed := p.funcParser.ParseSdkFunc(ctx, fn)
			if parsed != nil {
				funcs = append(funcs, parsed)
				groupTypedefs.ExtractFrom(&parsed.Typedefs)
			}
		}

		results = append(results, WorkflowGroupModel{
			Name:     g.name,
			Doc:      g.doc,
			Funcs:    funcs,
			Typedefs: groupTypedefs,
		})
	}

	return results
}

func (p *Parser) parseApis() []ApiGroupModel {
	var results []ApiGroupModel

	apisObj := &sdkspecz.SdkApis{}
	apiGroups := []struct {
		name string
		doc  string
		apis []apiz.Api
	}{
		{name: "user", doc: "User identity and authentication endpoints", apis: apisObj.User().Apis()},
		{name: "dataset", doc: "Dataset and table management endpoints", apis: apisObj.Dataset().Apis()},
		{name: "ingest", doc: "Data streaming and ingestion endpoints", apis: apisObj.Ingest().Apis()},
		{name: "pipe", doc: "Pipeline management and scheduling endpoints", apis: apisObj.Pipe().Apis()},
		{name: "tf", doc: "TensorFlow model prediction and metadata endpoints", apis: apisObj.Tf().Apis()},
	}

	for _, g := range apiGroups {
		var methods []ApiMethodDef
		for _, a := range g.apis {
			spec := a.ApiSpec()
			descText := ""
			if spec.Desc != nil {
				if d := spec.Desc(); d != nil {
					descText = d.Summary
					if descText == "" {
						descText = d.Markdown
					}
				}
			}

			typeName := strings.TrimPrefix(fmt.Sprintf("%T", a), "*")
			parts := strings.Split(typeName, ".")
			shortName := parts[len(parts)-1]
			if shortName == "Api" && len(parts) > 1 {
				pkgPart := strings.TrimPrefix(parts[len(parts)-2], "*")
				shortName = camelz.P(pkgPart).P()
			}

			methods = append(methods, ApiMethodDef{
				Name:       shortName,
				Path:       spec.Path,
				HttpMethod: spec.Method,
				Doc:        descText,
			})
		}

		results = append(results, ApiGroupModel{
			Name:    g.name,
			Doc:     g.doc,
			Methods: methods,
		})
	}

	return results
}

func (p *Parser) parseEngines() []EngineGroupModel {
	return []EngineGroupModel{
		{
			Name: "infer",
			Doc:  "Machine learning model inference engine with local SQLite tensor caching",
			Methods: []EngineMethodModel{
				{
					Name:       "Run",
					CamelName:  "run",
					Doc:        "Executes a machine learning model inference query against cached weights and remote predictors",
					ReturnType: "map[string]any",
					Options: &OptionsModel{
						Name: "InferRunOptions",
						Doc:  "Options for configuring model inference execution",
						Fields: []FieldModel{
							{Name: "Dataset", JsonName: "dataset", Type: "string", Required: true, Doc: "Target dataset identifier"},
							{Name: "ModelName", JsonName: "model_name", Type: "string", Required: true, Doc: "Registered model identifier"},
							{Name: "SessionId", JsonName: "session_id", Type: "string", Required: false, Doc: "User session identifier"},
							{Name: "UserId", JsonName: "user_id", Type: "string", Required: false, Doc: "End-user identifier"},
							{Name: "EventApi", JsonName: "event_api", Type: "string", Required: false, Doc: "Telemetry event API identifier"},
							{Name: "Params", JsonName: "params", Type: "map[string]any", Required: false, Doc: "Dynamic model feature input parameters"},
							{Name: "Partitions", JsonName: "partitions", Type: "map[string]string", Required: false, Doc: "Partition key-value filters"},
							{Name: "SqliteUrl", JsonName: "sqlite_url", Type: "string", Required: false, Doc: "Direct override URL for the model SQLite database"},
						},
					},
				},
			},
		},
		{
			Name: "dash",
			Doc:  "Local SQLite analytical query engine with automated database caching",
			Methods: []EngineMethodModel{
				{
					Name:       "Query",
					CamelName:  "query",
					Doc:        "Executes a named SQL query against the local cached analytics database and returns raw results",
					ReturnType: "map[string]any",
					Options: &OptionsModel{
						Name: "DashQueryOptions",
						Doc:  "Options for configuring analytical dashboard query execution",
						Fields: []FieldModel{
							{Name: "Dataset", JsonName: "dataset", Type: "string", Required: true, Doc: "Target dataset identifier"},
							{Name: "Table", JsonName: "table", Type: "string", Required: true, Doc: "Table path or identifier"},
							{Name: "DashName", JsonName: "dash_name", Type: "string", Required: true, Doc: "Named query identifier"},
							{Name: "Partitions", JsonName: "partitions", Type: "map[string]string", Required: false, Doc: "Partition key-value filters"},
							{Name: "SqliteUrl", JsonName: "sqlite_url", Type: "string", Required: false, Doc: "Direct override URL for the dashboard SQLite database"},
						},
					},
				},
			},
		},
		{
			Name: "ingest",
			Doc:  "Parallel streaming ingestion client coordinating presigned URLs and multi-part uploads",
			Methods: []EngineMethodModel{
				{
					Name:       "Upload",
					CamelName:  "upload",
					Doc:        "Uploads one or more data streams in parallel to the ingestion backend",
					ReturnType: "UploadResult",
					Options: &OptionsModel{
						Name: "IngestUploadOptions",
						Doc:  "Options for configuring streaming upload execution",
						Fields: []FieldModel{
							{Name: "Dataset", JsonName: "dataset", Type: "string", Required: true, Doc: "Target dataset identifier"},
							{Name: "Table", JsonName: "table", Type: "string", Required: true, Doc: "Target table name"},
							{Name: "Partitions", JsonName: "partitions", Type: "map[string]string", Required: false, Doc: "Target partition key-value pairs"},
							{Name: "Streams", JsonName: "streams", Type: "[]StreamItem", Required: true, Doc: "List of data streams to upload"},
							{Name: "Workers", JsonName: "workers", Type: "int", Required: false, Doc: "Maximum concurrent upload workers"},
						},
					},
				},
				{
					Name:       "GetUrl",
					CamelName:  "getUrl",
					Doc:        "Requests presigned upload PUT URLs from the ingestion service",
					ReturnType: "SignedUrlResult",
					Params: []FieldModel{
						{Name: "Dataset", JsonName: "dataset", Type: "string", Required: true},
						{Name: "Table", JsonName: "table", Type: "string", Required: true},
						{Name: "Partitions", JsonName: "partitions", Type: "map[string]string", Required: false},
						{Name: "Amount", JsonName: "amount", Type: "int", Required: true},
					},
				},
			},
		},
		{
			Name: "tokens",
			Doc:  "Authentication and token manager with automatic silent renewal and token ingestion",
			Methods: []EngineMethodModel{
				{
					Name:       "GetValidAccessToken",
					CamelName:  "getValidAccessToken",
					Doc:        "Returns a valid user access token, silently refreshing it if expired",
					ReturnType: "string",
				},
				{
					Name:       "GetValidDatasetAccessToken",
					CamelName:  "getValidDatasetAccessToken",
					Doc:        "Returns a valid dataset-scoped access token for the specified dataset",
					ReturnType: "string",
					Params: []FieldModel{
						{Name: "Dataset", JsonName: "dataset", Type: "string", Required: true},
					},
				},
				{
					Name:       "IngestToken",
					CamelName:  "ingestToken",
					Doc:        "Inspects a token string, determines its type, and stores it in the token store",
					ReturnType: "IngestResult",
					Params: []FieldModel{
						{Name: "TokenStr", JsonName: "token_str", Type: "string", Required: true},
					},
				},
			},
		},
	}
}
