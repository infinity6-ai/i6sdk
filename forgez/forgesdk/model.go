package forgesdk

import (
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
)

// SdkModel is the unified language-agnostic representation of the Infinity6 SDK.
type SdkModel struct {
	Version    string                  `json:"version"`
	Config     ConfigModel             `json:"config"`
	Engines    []EngineGroupModel      `json:"engines"`
	Workflows  []WorkflowGroupModel    `json:"workflows"`
	Apis       []ApiGroupModel         `json:"apis"`
	DashFuncs  []*forgesdkfunc.SdkFunc `json:"dash_funcs,omitempty"`
	InferFuncs []*forgesdkfunc.SdkFunc `json:"infer_funcs,omitempty"`
}

// ConfigModel defines the SdkConfig and UrlConfig schemas with default environment presets.
type ConfigModel struct {
	Fields    []FieldModel                 `json:"fields"`
	UrlFields []FieldModel                 `json:"url_fields"`
	Presets   map[string]map[string]string `json:"presets"`
}

// FieldModel describes a configuration, option, or parameter field.
type FieldModel struct {
	Name     string `json:"name"`
	JsonName string `json:"json_name"`
	Type     string `json:"type"`
	Required bool   `json:"required"`
	Doc      string `json:"doc,omitempty"`
}

// EngineGroupModel describes a core hand-written engine group (Infer, Dash, Ingest, Tokens).
type EngineGroupModel struct {
	Name     string              `json:"name"`
	Doc      string              `json:"doc,omitempty"`
	Private  bool                `json:"private,omitempty"`
	Lowlevel bool                `json:"lowlevel,omitempty"`
	Methods  []EngineMethodModel `json:"methods"`
}

// EngineMethodModel describes a public method on an engine client.
type EngineMethodModel struct {
	Name       string        `json:"name"`
	CamelName  string        `json:"camel_name"`
	Doc        string        `json:"doc,omitempty"`
	Params     []FieldModel  `json:"params,omitempty"`
	ReturnType string        `json:"return_type"`
	Options    *OptionsModel `json:"options,omitempty"`
}

// OptionsModel describes an options struct used by an engine method (e.g. InferRunOptions).
type OptionsModel struct {
	Name   string       `json:"name"`
	Doc    string       `json:"doc,omitempty"`
	Fields []FieldModel `json:"fields"`
}

// WorkflowGroupModel describes a product workflow group (e.g. Relevance).
type WorkflowGroupModel struct {
	Name     string                  `json:"name"`
	Doc      string                  `json:"doc,omitempty"`
	Funcs    []*forgesdkfunc.SdkFunc `json:"funcs"`
	Typedefs typeastz.Typedefs       `json:"typedefs"`
}

// ApiGroupModel describes a raw HTTP API group (e.g. User, Dataset, Ingest, Pipe, Tf).
type ApiGroupModel struct {
	Name    string         `json:"name"`
	Doc     string         `json:"doc,omitempty"`
	Methods []ApiMethodDef `json:"methods"`
}

// ApiMethodDef describes a single API endpoint method within an API group.
type ApiMethodDef struct {
	Name       string `json:"name"`
	Path       string `json:"path"`
	HttpMethod string `json:"http_method"`
	Doc        string `json:"doc,omitempty"`
	ReqType    string `json:"req_type,omitempty"`
	RespType   string `json:"resp_type,omitempty"`
}
