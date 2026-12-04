// Package forgedocfields flattens typeastz typedefs into documentation rows.
// Nested fields become dotted paths (`skus[].sku_id`), and internal typedef names are
// replaced by plain types (`object`, `Array<object>`, `string`, ...).
//
// Data comes only from the forge model. A type that the model cannot resolve is a gap:
// gaps are collected and returned by Err so the build fails. Missing summaries are only
// collected as warnings.
package forgedocfields

import (
	"errors"
	"fmt"
	"html"
	"strings"

	"github.com/infinity6-ai/gox/schemaz/typeastz"
)

type Row struct {
	Path    string
	Type    string
	Summary string
}

// Collector flattens types and remembers every gap and missing summary it meets.
type Collector struct {
	Gaps             []string
	MissingSummaries []string
}

// Flatten returns the rows of every field reachable from typ. The root itself produces no
// row: an object root gives its properties, an array root gives a `[]` row and `[].child` rows.
// where names the place being documented, for gap and warning messages.
func (c *Collector) Flatten(where string, typ string, tdfs map[string]*typeastz.Typedef) []Row {
	var rows []Row
	c.expand(&rows, where, "", typ, tdfs, map[string]bool{})
	return rows
}

// Type returns the type shown to readers for typ, recording a gap when the model cannot resolve it.
func (c *Collector) Type(where string, typ string, tdfs map[string]*typeastz.Typedef) string {
	return c.display(where, "(root)", typ, tdfs, map[string]bool{})
}

// RenderTable renders rows as a Name / Type / Description table.
func RenderTable(rows []Row) string {
	var sb strings.Builder
	sb.WriteString("    <table class=\"fields\">\n")
	sb.WriteString("      <thead>\n        <tr>\n          <th>Name</th>\n          <th>Type</th>\n          <th>Description</th>\n        </tr>\n      </thead>\n")
	sb.WriteString("      <tbody>\n")
	for _, r := range rows {
		sb.WriteString("        <tr>\n")
		sb.WriteString(fmt.Sprintf("          <td><code>%s</code></td>\n", html.EscapeString(r.Path)))
		sb.WriteString(fmt.Sprintf("          <td><code>%s</code></td>\n", html.EscapeString(r.Type)))
		sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(r.Summary)))
		sb.WriteString("        </tr>\n")
	}
	sb.WriteString("      </tbody>\n")
	sb.WriteString("    </table>\n")
	return sb.String()
}

// Err returns an error listing every gap, or nil when there is none.
func (c *Collector) Err() error {
	if len(c.Gaps) == 0 {
		return nil
	}
	return errors.New("doc model gaps:\n  " + strings.Join(c.Gaps, "\n  "))
}

func (c *Collector) expand(rows *[]Row, where, prefix, typ string, tdfs map[string]*typeastz.Typedef, visited map[string]bool) {
	typ = strings.TrimSpace(typ)

	if inner, ok := unwrap(typ, "i6JsonEmbedded<"); ok {
		c.expand(rows, where, prefix, inner, tdfs, visited)
		return
	}
	if elem, ok := arrayElem(typ); ok {
		path := prefix + "[]"
		if prefix == "" {
			*rows = append(*rows, Row{Path: path, Type: c.display(where, path, typ, tdfs, map[string]bool{})})
		}
		c.expand(rows, where, path, elem, tdfs, visited)
		return
	}
	if _, val, ok := recordKV(typ); ok {
		c.expand(rows, where, join(prefix, "<key>"), val, tdfs, visited)
		return
	}

	td, ok := tdfs[typ]
	if !ok || td == nil || visited[typ] {
		return
	}
	if td.Properties == nil {
		if td.Head != nil && td.Head.Typ != typ {
			visited[typ] = true
			c.expand(rows, where, prefix, td.Head.Typ, tdfs, visited)
			delete(visited, typ)
		}
		return
	}

	visited[typ] = true
	defer delete(visited, typ)
	for _, p := range td.Properties.All() {
		path := join(prefix, p.Name)
		*rows = append(*rows, Row{
			Path:    path,
			Type:    c.display(where, path, p.Typ, tdfs, map[string]bool{}),
			Summary: c.summary(where, path, p, tdfs),
		})
		c.expand(rows, where, path, p.Typ, tdfs, visited)
	}
}

// display turns a model type into the type shown to readers.
func (c *Collector) display(where, path, typ string, tdfs map[string]*typeastz.Typedef, seen map[string]bool) string {
	typ = strings.TrimSpace(typ)
	switch typ {
	case typeastz.TypString, typeastz.TypNumber, typeastz.TypBoolean, typeastz.TypObject:
		return typ
	case typeastz.TypAny, "any":
		return "any"
	case typeastz.TypTime:
		return "time"
	}
	if inner, ok := unwrap(typ, "i6JsonEmbedded<"); ok {
		return c.display(where, path, inner, tdfs, seen)
	}
	if elem, ok := arrayElem(typ); ok {
		return "Array<" + c.display(where, path, elem, tdfs, seen) + ">"
	}
	if key, val, ok := recordKV(typ); ok {
		return "Record<" + c.display(where, path, key, tdfs, seen) + ", " + c.display(where, path, val, tdfs, seen) + ">"
	}
	if td, ok := tdfs[typ]; ok && td != nil {
		if td.Properties != nil || td.Head == nil || td.Head.Typ == typeastz.TypObject || seen[typ] {
			return "object"
		}
		seen[typ] = true
		return c.display(where, path, td.Head.Typ, tdfs, seen)
	}
	if isLiteralUnion(typ) {
		return typ
	}
	c.Gaps = append(c.Gaps, fmt.Sprintf("%s: %s: unknown type %q", where, path, typ))
	return typ
}

// summary returns the field summary, falling back to the summary of an alias typedef.
func (c *Collector) summary(where, path string, p typeastz.Tuple, tdfs map[string]*typeastz.Typedef) string {
	if isSummary(p.Summary) {
		return p.Summary
	}
	if td, ok := tdfs[strings.TrimSpace(p.Typ)]; ok && td != nil && td.Properties == nil && td.Head != nil && isSummary(td.Head.Summary) {
		return td.Head.Summary
	}
	c.MissingSummaries = append(c.MissingSummaries, fmt.Sprintf("%s: %s", where, path))
	return ""
}

func isSummary(s string) bool {
	s = strings.TrimSpace(s)
	return s != "" && !strings.EqualFold(s, "missing summary")
}

func join(prefix, name string) string {
	if prefix == "" {
		return name
	}
	return prefix + "." + name
}

func unwrap(typ, open string) (string, bool) {
	if strings.HasPrefix(typ, open) && strings.HasSuffix(typ, ">") {
		return strings.TrimSpace(typ[len(open) : len(typ)-1]), true
	}
	return "", false
}

func arrayElem(typ string) (string, bool) {
	if inner, ok := unwrap(typ, "Array<"); ok {
		return inner, true
	}
	if strings.HasSuffix(typ, "[]") {
		return strings.TrimSpace(strings.TrimSuffix(typ, "[]")), true
	}
	return "", false
}

// recordKV splits `Record<K, V>` at the top-level comma.
func recordKV(typ string) (string, string, bool) {
	inner, ok := unwrap(typ, "Record<")
	if !ok {
		return "", "", false
	}
	depth := 0
	for i, r := range inner {
		switch r {
		case '<':
			depth++
		case '>':
			depth--
		case ',':
			if depth == 0 {
				return strings.TrimSpace(inner[:i]), strings.TrimSpace(inner[i+1:]), true
			}
		}
	}
	return "", "", false
}

// isLiteralUnion accepts unions of basic types and literals, such as `1 | 2 | 4 | 8 | number`.
func isLiteralUnion(typ string) bool {
	if !strings.Contains(typ, "|") {
		return false
	}
	for _, part := range strings.Split(typ, "|") {
		part = strings.TrimSpace(part)
		switch {
		case part == typeastz.TypString || part == typeastz.TypNumber || part == typeastz.TypBoolean:
		case isNumberLiteral(part):
		case len(part) >= 2 && (part[0] == '"' || part[0] == '\'') && part[len(part)-1] == part[0]:
		default:
			return false
		}
	}
	return true
}

func isNumberLiteral(s string) bool {
	if s == "" {
		return false
	}
	for _, r := range s {
		if (r < '0' || r > '9') && r != '-' && r != '+' && r != '.' {
			return false
		}
	}
	return true
}
