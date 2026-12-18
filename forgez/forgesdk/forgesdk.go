package forgesdk

import (
	"context"
	"fmt"
	"path/filepath"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/infinity6-ai/i6sdk/versionz/version"
)

// Options configures the SdkModel Parser.
type Options struct {
	RepoRoot     string
	SchemaParser *schemamold.Parser
}

// Parser coordinates the extraction of SdkModel from sdkspecz specifications and sdkgo runtime engines.
type Parser struct {
	repoRoot   string
	funcParser *forgesdkfunc.Parser
}

// New constructs a new SdkModel Parser.
func New(opts ...Options) *Parser {
	var opt Options
	if len(opts) > 0 {
		opt = opts[0]
	}
	repoRoot := opt.RepoRoot
	if repoRoot == "" {
		if root, err := FindRepoRoot(); err == nil {
			repoRoot = root
		} else {
			repoRoot = "."
		}
	}
	return &Parser{
		repoRoot:   repoRoot,
		funcParser: forgesdkfunc.New(opt.SchemaParser),
	}
}

// Parse extracts the complete SdkModel by reading Go ASTs and spec registries.
func (p *Parser) Parse(ctx context.Context) (*SdkModel, error) {
	configModel, err := p.parseConfig()
	if err != nil {
		return nil, fmt.Errorf("failed to parse config model: %w", err)
	}

	workflowModels := p.parseWorkflows(ctx)
	apiModels := p.parseApis()

	engineModels, err := p.parseEngines()
	if err != nil {
		return nil, fmt.Errorf("failed to parse engine models: %w", err)
	}

	var dashFuncs []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllDashFuncs() {
		if parsed := p.funcParser.ParseDashFunc(ctx, fn); parsed != nil {
			dashFuncs = append(dashFuncs, parsed)
		}
	}

	var inferFuncs []*forgesdkfunc.SdkFunc
	for _, fn := range sdkspecz.AllInferFuncs() {
		if parsed := p.funcParser.ParseInferFunc(ctx, fn); parsed != nil {
			inferFuncs = append(inferFuncs, parsed)
		}
	}

	return &SdkModel{
		Version:    version.Version(),
		Config:     configModel,
		Engines:    engineModels,
		Workflows:  workflowModels,
		Apis:       apiModels,
		DashFuncs:  dashFuncs,
		InferFuncs: inferFuncs,
	}, nil
}

func (p *Parser) parseConfig() (ConfigModel, error) {
	specPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkspecz/sdkspecz"))
	if err != nil {
		return ConfigModel{}, fmt.Errorf("failed to parse sdkspecz AST: %w", err)
	}

	cfgStruct, err := specPkg.ExtractStruct("SdkConfig")
	if err != nil {
		return ConfigModel{}, fmt.Errorf("failed to extract SdkConfig: %w", err)
	}

	urlStruct, err := specPkg.ExtractStruct("UrlConfig")
	if err != nil {
		return ConfigModel{}, fmt.Errorf("failed to extract UrlConfig: %w", err)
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
		Fields:    cfgStruct.Fields,
		UrlFields: urlStruct.Fields,
		Presets:   presets,
	}, nil
}

func (p *Parser) parseWorkflows(ctx context.Context) []WorkflowGroupModel {
	var results []WorkflowGroupModel

	groupFuncs := make(map[string][]*forgesdkfunc.SdkFunc)
	seenIds := make(map[string]bool)

	// 1. Modern analytical dashboard queries (DashFunc)
	for _, fn := range sdkspecz.AllDashFuncs() {
		spec := fn.DashSpec()
		if spec.Id == "" {
			panic("forgesdk: dash func has empty id")
		}
		if spec.Version == "" {
			panic(fmt.Sprintf("forgesdk: dash func %s has empty version", spec.Id))
		}
		grp := sdkspecz.DashFuncGroup(spec.Id)
		if grp == "" {
			panic(fmt.Sprintf("forgesdk: dash func %s has empty group", spec.Id))
		}
		if parsed := p.funcParser.ParseDashFunc(ctx, fn); parsed != nil {
			groupFuncs[grp] = append(groupFuncs[grp], parsed)
			seenIds[parsed.Spec.Id] = true
		}
	}

	// 2. Modern ML recommendation pipelines (InferFunc)
	for _, fn := range sdkspecz.AllInferFuncs() {
		spec := fn.InferSpec()
		if spec.ModelId == "" {
			panic("forgesdk: infer func has empty model id")
		}
		if spec.Version == "" {
			panic(fmt.Sprintf("forgesdk: infer func %s has empty version", spec.ModelId))
		}
		grp := sdkspecz.InferFuncGroup(spec.ModelId)
		if grp == "" {
			panic(fmt.Sprintf("forgesdk: infer func %s has empty group", spec.ModelId))
		}
		if parsed := p.funcParser.ParseInferFunc(ctx, fn); parsed != nil {
			groupFuncs[grp] = append(groupFuncs[grp], parsed)
			seenIds[parsed.Spec.Id] = true
		}
	}

	var grpNames []string
	for grp := range groupFuncs {
		grpNames = append(grpNames, grp)
	}
	sort.Strings(grpNames)

	docs := map[string]string{
		"relevance": "Relevance product workflow capabilities (recommendations and dashboard analytics)",
	}

	for _, grp := range grpNames {
		funcs := groupFuncs[grp]
		var groupTypedefs typeastz.Typedefs
		groupTypedefs.ExtractFrom(typeastz.BasicTypes())

		for _, fn := range funcs {
			groupTypedefs.ExtractFrom(&fn.Typedefs)
		}

		doc := docs[grp]
		if doc == "" {
			doc = fmt.Sprintf("%s product workflow capabilities", grp)
		}

		results = append(results, WorkflowGroupModel{
			Name:     grp,
			Doc:      doc,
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
		{name: "relevance", doc: "Relevance domain pipeline execution and scheduler endpoints", apis: apisObj.Relevance().Apis()},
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

func (p *Parser) parseEngines() ([]EngineGroupModel, error) {
	// 1. Dash
	dashPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/dash"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/dash: %w", err)
	}
	dashMethods, err := dashPkg.ExtractMethods("Client")
	if err != nil {
		return nil, fmt.Errorf("failed to extract dash methods: %w", err)
	}
	dashOpts, err := dashPkg.ExtractStruct("RunOptions")
	if err != nil {
		dashOpts, err = dashPkg.ExtractStruct("QueryOptions")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to extract dash options: %w", err)
	}
	dashOpts.Name = "DashQueryOptions"
	for i := range dashMethods {
		if dashMethods[i].Name == "Query" || dashMethods[i].Name == "QueryRaw" || dashMethods[i].Name == "Run" {
			dashMethods[i].Options = dashOpts
		}
	}
	dashDoc := dashPkg.Doc
	if dashDoc == "" {
		dashDoc = "Local SQLite analytical query engine with automated database caching"
	}

	// 2. Infer
	inferPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/infer"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/infer: %w", err)
	}
	inferMethods, err := inferPkg.ExtractMethods("Client")
	if err != nil {
		return nil, fmt.Errorf("failed to extract infer methods: %w", err)
	}
	inferOpts, err := inferPkg.ExtractStruct("QueryOptions")
	if err != nil {
		return nil, fmt.Errorf("failed to extract infer QueryOptions: %w", err)
	}
	inferOpts.Name = "InferRunOptions"
	for i := range inferMethods {
		if inferMethods[i].Name == "Run" {
			inferMethods[i].Options = inferOpts
		}
	}
	inferDoc := inferPkg.Doc
	if inferDoc == "" {
		inferDoc = "Machine learning model inference engine with local SQLite tensor caching"
	}

	// 3. Ingest
	ingestPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/ingest"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/ingest: %w", err)
	}
	ingestMethods, err := ingestPkg.ExtractMethods("Client")
	if err != nil {
		return nil, fmt.Errorf("failed to extract ingest methods: %w", err)
	}
	ingestOpts, err := ingestPkg.ExtractStruct("UploadOptions")
	if err != nil {
		return nil, fmt.Errorf("failed to extract ingest UploadOptions: %w", err)
	}
	ingestOpts.Name = "IngestUploadOptions"
	for i := range ingestMethods {
		if ingestMethods[i].Name == "Upload" {
			ingestMethods[i].Options = ingestOpts
		}
	}
	ingestDoc := ingestPkg.Doc
	if ingestDoc == "" {
		ingestDoc = "Parallel streaming ingestion client coordinating presigned URLs and multi-part uploads"
	}

	// 4. Tokens
	tokensPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/tokens"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/tokens: %w", err)
	}
	tokensMethods, err := tokensPkg.ExtractMethods("Manager")
	if err != nil {
		return nil, fmt.Errorf("failed to extract tokens methods: %w", err)
	}
	tokensDoc := tokensPkg.Doc
	if tokensDoc == "" {
		tokensDoc = "Authentication and token manager with automatic silent renewal and token ingestion"
	}

	// 5. Downloader
	dlPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/downloader"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/downloader: %w", err)
	}
	dlMethods, err := dlPkg.ExtractMethods("Downloader")
	if err != nil {
		return nil, fmt.Errorf("failed to extract downloader methods: %w", err)
	}
	dlDoc := dlPkg.Doc
	if dlDoc == "" {
		dlDoc = "SQLite bundle cache downloader and versioned asset store"
	}

	// 6. Cache
	cachePkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/cache"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/cache: %w", err)
	}
	cacheMethods, err := cachePkg.ExtractMethods("Client")
	if err != nil {
		return nil, fmt.Errorf("failed to extract cache methods: %w", err)
	}
	cacheDoc := cachePkg.Doc
	if cacheDoc == "" {
		cacheDoc = "Local disk cache inspection and management"
	}

	// 7. Auth
	authPkg, err := ParsePackageDir(filepath.Join(p.repoRoot, "sdkgo/auth"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse sdkgo/auth: %w", err)
	}
	authMethods, err := authPkg.ExtractMethods("Client")
	if err != nil {
		return nil, fmt.Errorf("failed to extract auth methods: %w", err)
	}
	authDoc := authPkg.Doc
	if authDoc == "" {
		authDoc = "User authentication and session management client"
	}

	return []EngineGroupModel{
		{
			Name:     "infer",
			Doc:      inferDoc,
			Private:  true,
			Lowlevel: true,
			Methods:  inferMethods,
		},
		{
			Name:     "dash",
			Doc:      dashDoc,
			Private:  true,
			Lowlevel: true,
			Methods:  dashMethods,
		},
		{
			Name:     "auth",
			Doc:      authDoc,
			Private:  false,
			Lowlevel: false,
			Methods:  authMethods,
		},
		{
			Name:     "ingest",
			Doc:      ingestDoc,
			Private:  false,
			Lowlevel: false,
			Methods:  ingestMethods,
		},
		{
			Name:     "tokens",
			Doc:      tokensDoc,
			Private:  false,
			Lowlevel: false,
			Methods:  tokensMethods,
		},
		{
			Name:     "downloader",
			Doc:      dlDoc,
			Private:  true,
			Lowlevel: true,
			Methods:  dlMethods,
		},
		{
			Name:     "cache",
			Doc:      cacheDoc,
			Private:  true,
			Lowlevel: true,
			Methods:  cacheMethods,
		},
	}, nil
}
