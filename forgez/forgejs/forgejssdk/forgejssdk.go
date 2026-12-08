package forgejssdk

import (
	"fmt"
	"strings"

	"github.com/infinity6-ai/i6sdk/mold/moldsdk"
)

// WriteConfig generates JavaScript JSDoc typedefs, presets, and engine options from SdkModel.
func WriteConfig(model *moldsdk.SdkModel) string {
	var b strings.Builder
	b.WriteString(" //\n // Sdk Configuration & Presets\n //\n\n")

	// 1. UrlConfig JSDoc
	b.WriteString("/**\n")
	b.WriteString(" * Base service URLs for decsuite, tfinfer, and userz.\n")
	b.WriteString(" * @typedef {Object} UrlConfig\n")
	for _, f := range model.Config.UrlFields {
		doc := f.Doc
		if doc == "" {
			doc = fmt.Sprintf("Base URL for %s service", f.JsonName)
		}
		b.WriteString(fmt.Sprintf(" * @property {string} [%s] - %s\n", f.JsonName, doc))
	}
	b.WriteString(" */\n\n")

	// 2. SdkConfig JSDoc
	b.WriteString("/**\n")
	b.WriteString(" * Configuration options for Infinity6 SDK client.\n")
	b.WriteString(" * @typedef {Object} SdkConfig\n")
	for _, f := range model.Config.Fields {
		jsType := mapGoTypeToJs(f.Type)
		doc := f.Doc
		if doc == "" {
			doc = f.Name
		}
		b.WriteString(fmt.Sprintf(" * @property {%s} [%s] - %s\n", jsType, f.JsonName, doc))
	}
	b.WriteString(" */\n\n")

	// 3. Preset functions
	for _, presetName := range []string{"default", "sandbox", "staging"} {
		presetUrls := model.Config.Presets[presetName]
		funcName := fmt.Sprintf("%sConfig", presetName)
		b.WriteString("/**\n")
		b.WriteString(fmt.Sprintf(" * Returns the %s configuration preset.\n", presetName))
		b.WriteString(" * @returns {SdkConfig}\n")
		b.WriteString(" */\n")
		b.WriteString(fmt.Sprintf("export function %s() {\n", funcName))
		b.WriteString("  return {\n")
		b.WriteString("    urls: {\n")
		b.WriteString(fmt.Sprintf("      decsuite: %q,\n", presetUrls["decsuite"]))
		b.WriteString(fmt.Sprintf("      tfinfer: %q,\n", presetUrls["tfinfer"]))
		b.WriteString(fmt.Sprintf("      userz: %q,\n", presetUrls["userz"]))
		b.WriteString("    },\n")
		b.WriteString("  };\n")
		b.WriteString("}\n\n")
	}

	// 4. Engine Options JSDoc
	b.WriteString(" //\n // Engine Options\n //\n\n")
	written := map[string]bool{} // methods can share an options type; write each typedef once
	for _, engine := range model.Engines {
		for _, m := range engine.Methods {
			if m.Options == nil || written[m.Options.Name] {
				continue
			}
			written[m.Options.Name] = true
			opts := m.Options
			b.WriteString("/**\n")
			if opts.Doc != "" {
				b.WriteString(fmt.Sprintf(" * %s\n", opts.Doc))
			}
			b.WriteString(fmt.Sprintf(" * @typedef {Object} %s\n", opts.Name))
			for _, f := range opts.Fields {
				jsType := mapGoTypeToJs(f.Type)
				nameStr := f.JsonName
				if !f.Required {
					nameStr = fmt.Sprintf("[%s]", nameStr)
				}
				docStr := f.Doc
				if docStr != "" {
					b.WriteString(fmt.Sprintf(" * @property {%s} %s - %s\n", jsType, nameStr, docStr))
				} else {
					b.WriteString(fmt.Sprintf(" * @property {%s} %s\n", jsType, nameStr))
				}
			}
			b.WriteString(" */\n\n")
		}
	}

	return b.String()
}

func mapGoTypeToJs(goType string) string {
	switch goType {
	case "string":
		return "string"
	case "int", "int32", "int64", "float32", "float64":
		return "number"
	case "bool":
		return "boolean"
	case "any", "interface{}":
		return "*"
	case "map[string]string":
		return "Record<string, string>"
	case "map[string]any", "map[string]interface{}":
		return "Record<string, *>"
	case "[]string":
		return "Array<string>"
	case "UrlConfig":
		return "UrlConfig"
	case "func":
		return "Function"
	default:
		if strings.HasPrefix(goType, "[]") {
			return fmt.Sprintf("Array<%s>", mapGoTypeToJs(strings.TrimPrefix(goType, "[]")))
		}
		if strings.HasPrefix(goType, "map[string]") {
			return fmt.Sprintf("Record<string, %s>", mapGoTypeToJs(strings.TrimPrefix(goType, "map[string]")))
		}
		if strings.HasPrefix(goType, "*") {
			return mapGoTypeToJs(strings.TrimPrefix(goType, "*"))
		}
		return "*"
	}
}
