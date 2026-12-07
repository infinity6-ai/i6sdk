package forgejsschema

import (
	"context"
	"strings"

	"github.com/infinity6-ai/gox/fsz/fsz"
	"github.com/infinity6-ai/gox/schemaz/schemamold"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
)

func NewSdk() *schemamold.Parser {
	return schemamold.New().
		AddKnownType(fsz.FileStat{}, typeastz.TypFileStat)
}

// WriteModuleTypedefs returns the JSDoc typedefs of typedefs, with Services and ServiceOptions
// imported from main, the relative path to src/main (for example "../").
func WriteModuleTypedefs(ctx context.Context, typedefs typeastz.Typedefs, main string) string {
	var b strings.Builder
	b.WriteString("/**\n")
	b.WriteString(" * @typedef {import(\"" + main + "services/services.js\").Services} Services\n")
	b.WriteString(" */\n")
	b.WriteString("\n")
	b.WriteString("/**\n")
	b.WriteString(" * @typedef {import(\"" + main + "invoker/invoker.js\").ServiceOptions} ServiceOptions\n")
	b.WriteString(" */\n")
	b.WriteString("\n")
	b.WriteString("/**\n")
	b.WriteString(" * @template T\n")
	b.WriteString(" * @typedef {T} i6JsonEmbedded\n")
	b.WriteString(" */\n")
	b.WriteString("\n")

	if tdfs := schemamold.FormatTypedefs(&typedefs); tdfs != "" {
		b.WriteString(strings.TrimSuffix(tdfs, "\n"))
		b.WriteString("\n")
	}

	return b.String()
}

func WriteTypedefs(ctx context.Context, typedefs typeastz.Typedefs) string {
	return WriteModuleTypedefs(ctx, typedefs, "../")
}
