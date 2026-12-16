package clifuncs

import (
	"fmt"
	"reflect"
	"strings"

	"github.com/infinity6-ai/gox/schemaz/schemaz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// FuncKind discriminates between analytical queries and ML inference pipelines.
type FuncKind string

const (
	KindDash  FuncKind = "dash"
	KindInfer FuncKind = "infer"
)

// CliFunc provides a normalized catalog descriptor for SDK workflow functions.
type CliFunc struct {
	Id       string
	Group    string
	Type     string // "client_query", "client_infer", "client_auth", etc.
	Version  string
	EventApi string
	Table    string
	Summary  string
	Kind     FuncKind
	Raw      any
}

// NewInstance allocates and returns a clean, zeroed pointer to the concrete function struct.
func (f *CliFunc) NewInstance() any {
	if f.Raw == nil {
		return nil
	}
	t := reflect.TypeOf(f.Raw)
	if t.Kind() == reflect.Ptr {
		return reflect.New(t.Elem()).Interface()
	}
	return reflect.New(t).Interface()
}

// DataRefs returns the available schema nodes for this function.
func (f *CliFunc) DataRefs() (input, partitions, preSelect, postSelect, output *schemaz.Schema) {
	switch v := f.Raw.(type) {
	case dashfuncz.DashFunc:
		refs := v.DashDataRefs()
		if refs != nil {
			return refs.Input, refs.Partitions, nil, nil, refs.Output
		}
	case inferfuncz.InferFunc:
		refs := v.InferDataRefs()
		if refs != nil {
			return refs.Params, refs.Partitions, refs.PreSelect, refs.PostSelect, nil
		}
	}
	return nil, nil, nil, nil, nil
}

// All returns all registered workflow functions across modern domain contracts.
func All() []*CliFunc {
	var res []*CliFunc

	// 1. DashFuncs
	for _, fn := range sdkspecz.AllDashFuncs() {
		spec := fn.DashSpec()
		if spec.Id == "" {
			panic("clifuncs: dash func has empty id")
		}
		if spec.Version == "" {
			panic(fmt.Sprintf("clifuncs: dash func %s has empty version", spec.Id))
		}
		grp := sdkspecz.DashFuncGroup(spec.Id)
		if grp == "" {
			panic(fmt.Sprintf("clifuncs: dash func %s has empty group", spec.Id))
		}
		summary := ""
		if refs := fn.DashDataRefs(); refs != nil && refs.Output != nil && refs.Output.Desc != nil {
			summary = refs.Output.Desc.Summary
		}
		cf := &CliFunc{
			Id:      spec.Id,
			Group:   grp,
			Type:    string(sdkfuncz.TypClientQuery),
			Version: spec.Version,
			Table:   spec.Table,
			Summary: summary,
			Kind:    KindDash,
			Raw:     fn,
		}
		res = append(res, cf)
	}

	// 2. InferFuncs
	for _, fn := range sdkspecz.AllInferFuncs() {
		spec := fn.InferSpec()
		if spec.ModelId == "" {
			panic("clifuncs: infer func has empty model id")
		}
		if spec.Version == "" {
			panic(fmt.Sprintf("clifuncs: infer func %s has empty version", spec.ModelId))
		}
		grp := sdkspecz.InferFuncGroup(spec.ModelId)
		if grp == "" {
			panic(fmt.Sprintf("clifuncs: infer func %s has empty group", spec.ModelId))
		}
		table := spec.EventTable.String()
		eventApi := ""
		if table != "" {
			eventApi = "ingest-stream-" + table
		}
		summary := ""
		if refs := fn.InferDataRefs(); refs != nil && refs.PostSelect != nil && refs.PostSelect.Desc != nil {
			summary = refs.PostSelect.Desc.Summary
		}
		cf := &CliFunc{
			Id:       spec.ModelId,
			Group:    grp,
			Type:     string(sdkfuncz.TypClientInfer),
			Version:  spec.Version,
			EventApi: eventApi,
			Table:    table,
			Summary:  summary,
			Kind:     KindInfer,
			Raw:      fn,
		}
		res = append(res, cf)
	}

	return res
}

// Groups returns all registered functions organized by domain group name.
func Groups() map[string][]*CliFunc {
	funcs := All()
	groups := make(map[string][]*CliFunc)
	for _, fn := range funcs {
		groups[fn.Group] = append(groups[fn.Group], fn)
	}
	return groups
}

// Resolve looks up a function by exact ID, prefix/suffix alias, or group/action syntax.
func Resolve(query string) (*CliFunc, error) {
	funcs := All()
	if strings.Contains(query, "/") {
		parts := strings.SplitN(query, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, fn := range funcs {
			if strings.EqualFold(fn.Group, grp) {
				cleanAction := strings.TrimPrefix(strings.TrimPrefix(fn.Id, "product-"), grp+"-")
				if strings.EqualFold(fn.Id, action) ||
					strings.EqualFold(cleanAction, action) ||
					strings.HasSuffix(strings.ToLower(fn.Id), action) {
					return fn, nil
				}
			}
		}
	}
	for _, fn := range funcs {
		if strings.EqualFold(fn.Id, query) {
			return fn, nil
		}
	}
	var matches []*CliFunc
	for _, fn := range funcs {
		if strings.HasSuffix(strings.ToLower(fn.Id), strings.ToLower(query)) {
			matches = append(matches, fn)
		}
	}
	if len(matches) == 1 {
		return matches[0], nil
	}
	if len(matches) > 1 {
		var ids []string
		for _, m := range matches {
			ids = append(ids, m.Id)
		}
		return nil, fmt.Errorf("ambiguous function alias %q, matches: %s", query, strings.Join(ids, ", "))
	}
	return nil, fmt.Errorf("function %q not found", query)
}
