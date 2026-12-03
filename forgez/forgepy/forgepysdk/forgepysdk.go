package forgepysdk

import (
	"fmt"
	"strings"

	"github.com/infinity6-ai/gox/commonz/stringz/camelz"
	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
)

// WriteConfig generates Python TypedDict schemas, presets, and engine options from SdkModel.
func WriteConfig(model *moldsdk.SdkModel) string {
	var b strings.Builder
	b.WriteString("\"\"\"Generated Infinity6 Sdk configuration, presets, and engine options.\"\"\"\n\n")
	b.WriteString("from __future__ import annotations\n\n")
	b.WriteString("from typing import Any, Callable, Dict, List, Optional, TypedDict, Union\n\n\n")

	// 1. UrlConfig TypedDict
	b.WriteString("class UrlConfig(TypedDict, total=False):\n")
	b.WriteString("    \"\"\"Base service URLs for decsuite, tfinfer, and userz.\"\"\"\n")
	for _, f := range model.Config.UrlFields {
		doc := f.Doc
		if doc == "" {
			doc = fmt.Sprintf("Base URL for %s service", f.JsonName)
		}
		b.WriteString(fmt.Sprintf("    %s: str  # %s\n", f.JsonName, doc))
	}
	b.WriteString("\n\n")

	// 2. SdkConfig TypedDict
	b.WriteString("class SdkConfig(TypedDict, total=False):\n")
	b.WriteString("    \"\"\"Configuration options for Infinity6 SDK client.\"\"\"\n")
	for _, f := range model.Config.Fields {
		pyType := mapGoTypeToPy(f.Type)
		doc := f.Doc
		if doc != "" {
			b.WriteString(fmt.Sprintf("    # %s\n", doc))
		}
		b.WriteString(fmt.Sprintf("    %s: Optional[%s]\n", f.JsonName, pyType))
	}
	b.WriteString("\n\n")

	// 3. Environment Presets functions
	for _, presetName := range []string{"default", "sandbox", "staging"} {
		presetUrls := model.Config.Presets[presetName]
		funcName := fmt.Sprintf("%s_config", presetName)
		b.WriteString(fmt.Sprintf("def %s() -> SdkConfig:\n", funcName))
		b.WriteString(fmt.Sprintf("    \"\"\"Returns the %s configuration preset.\"\"\"\n", presetName))
		b.WriteString("    return {\n")
		b.WriteString("        \"urls\": {\n")
		b.WriteString(fmt.Sprintf("            \"decsuite\": %q,\n", presetUrls["decsuite"]))
		b.WriteString(fmt.Sprintf("            \"tfinfer\": %q,\n", presetUrls["tfinfer"]))
		b.WriteString(fmt.Sprintf("            \"userz\": %q,\n", presetUrls["userz"]))
		b.WriteString("        },\n")
		b.WriteString("    }\n\n\n")
	}

	// 4. Engine Options TypedDicts
	for _, engine := range model.Engines {
		for _, m := range engine.Methods {
			if m.Options == nil {
				continue
			}
			opts := m.Options
			b.WriteString(fmt.Sprintf("class %s(TypedDict, total=False):\n", opts.Name))
			if opts.Doc != "" {
				b.WriteString(fmt.Sprintf("    \"\"\"%s\"\"\"\n", strings.ReplaceAll(opts.Doc, "\"\"\"", "\\\"\\\"\\\"")))
			}
			for _, f := range opts.Fields {
				pyType := mapGoTypeToPy(f.Type)
				if !f.Required {
					pyType = fmt.Sprintf("Optional[%s]", pyType)
				}
				if f.Doc != "" {
					b.WriteString(fmt.Sprintf("    # %s\n", f.Doc))
				}
				b.WriteString(fmt.Sprintf("    %s: %s\n", f.JsonName, pyType))
			}
			b.WriteString("\n\n")
		}
	}

	return b.String()
}

// WriteSdk generates the root Sdk Python container delegating to all functional capability groups.
func WriteSdk(model *moldsdk.SdkModel) string {
	var b strings.Builder
	b.WriteString("\"\"\"Generated Infinity6 root Sdk client container.\"\"\"\n\n")
	b.WriteString("from __future__ import annotations\n\n")
	b.WriteString("from typing import Any, Dict, Optional, Union\n\n")
	b.WriteString("from ..config import I6SdkConfig\n")
	b.WriteString("from ..services import I6Client\n")
	b.WriteString("from .config import SdkConfig, default_config\n\n\n")

	b.WriteString("class Sdk(I6Client):\n")
	b.WriteString("    \"\"\"Unified Infinity6 SDK Client organizing all capabilities into functional groups.\"\"\"\n\n")
	b.WriteString("    def __init__(self, config: Optional[Union[SdkConfig, Dict[str, Any], I6SdkConfig]] = None) -> None:\n")
	b.WriteString("        if isinstance(config, I6SdkConfig):\n")
	b.WriteString("            super().__init__(config)\n")
	b.WriteString("            return\n\n")
	b.WriteString("        cfg = config if config is not None else default_config()\n")
	b.WriteString("        urls = cfg.get(\"urls\") if isinstance(cfg, dict) else None\n")
	b.WriteString("        serv_urls = {\n")
	b.WriteString(fmt.Sprintf("            \"decsuite\": urls.get(\"decsuite\", %q) if urls else %q,\n", model.Config.Presets["default"]["decsuite"], model.Config.Presets["default"]["decsuite"]))
	b.WriteString(fmt.Sprintf("            \"tfinfer\": urls.get(\"tfinfer\", %q) if urls else %q,\n", model.Config.Presets["default"]["tfinfer"], model.Config.Presets["default"]["tfinfer"]))
	b.WriteString(fmt.Sprintf("            \"userz\": urls.get(\"userz\", %q) if urls else %q,\n", model.Config.Presets["default"]["userz"], model.Config.Presets["default"]["userz"]))
	b.WriteString("        }\n")
	b.WriteString("        cache_dir = cfg.get(\"cache_url\") if isinstance(cfg, dict) else None\n")
	b.WriteString("        super().__init__(I6SdkConfig(serv_urls=serv_urls, cache_dir=cache_dir))\n")
	b.WriteString("        self._sdk_config = cfg\n\n")

	// Relevance workflow group accessor
	for _, wf := range model.Workflows {
		b.WriteString(fmt.Sprintf("    @property\n    def %s(self):\n", wf.Name))
		b.WriteString(fmt.Sprintf("        \"\"\"Returns the %s capability group.\"\"\"\n", camelz.P(wf.Name).P()))
		b.WriteString(fmt.Sprintf("        return self.funcs.%s\n\n", wf.Name))
	}

	return b.String()
}

func mapGoTypeToPy(goType string) string {
	switch goType {
	case "string":
		return "str"
	case "int", "int32", "int64":
		return "int"
	case "float32", "float64":
		return "float"
	case "bool":
		return "bool"
	case "any", "interface{}":
		return "Any"
	case "map[string]string":
		return "Dict[str, str]"
	case "map[string]any", "map[string]interface{}":
		return "Dict[str, Any]"
	case "[]string":
		return "List[str]"
	case "UrlConfig":
		return "UrlConfig"
	case "func":
		return "Callable[..., Any]"
	default:
		if strings.HasPrefix(goType, "[]") {
			return fmt.Sprintf("List[%s]", mapGoTypeToPy(strings.TrimPrefix(goType, "[]")))
		}
		if strings.HasPrefix(goType, "map[string]") {
			return fmt.Sprintf("Dict[str, %s]", mapGoTypeToPy(strings.TrimPrefix(goType, "map[string]")))
		}
		if strings.HasPrefix(goType, "*") {
			return mapGoTypeToPy(strings.TrimPrefix(goType, "*"))
		}
		return "Any"
	}
}
