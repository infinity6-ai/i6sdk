package sdkwebdts

import (
	"regexp"
	"strings"
)

// jsDoc is a JSDoc comment: its text, split in a summary (the first
// paragraph, on one line) and a description (the rest), and its tags.
type jsDoc struct {
	summary     string
	description string
	tags        []jsDocTag
}

// jsDocTag is a block tag: @param {Type} name comment, @returns {Type}
// comment, ... name is set for @param and @typedef only.
type jsDocTag struct {
	tag     string
	name    string
	comment string
}

// tag finds the first tag named tag; with a name, the one for that name.
func (d jsDoc) tag(tag, name string) (jsDocTag, bool) {
	for _, t := range d.tags {
		if t.tag == tag && (name == "" || t.name == name) {
			return t, true
		}
	}
	return jsDocTag{}, false
}

var (
	reParagraphs = regexp.MustCompile(`\n\s*\n`)
	reTagStart   = regexp.MustCompile(`^@([A-Za-z]+)`)
	reGoTag      = regexp.MustCompile(`^\[Go: [^\]]*\]\s*`)
	reDashLead   = regexp.MustCompile(`^-\s+`)
)

// parseJSDoc parses the text between /** and */. Each line loses its
// leading " * "; a line starting with @ starts a tag, the lines after it are
// its comment.
func parseJSDoc(raw string) jsDoc {
	var text []string
	var tags []jsDocTag
	var tagLines []string
	flush := func() {
		if tagLines != nil {
			tags = append(tags, parseTag(tagLines))
			tagLines = nil
		}
	}
	for i, line := range strings.Split(raw, "\n") {
		line = strings.TrimRight(line, "\r")
		if i == 0 {
			line = strings.TrimLeft(line, " \t")
		} else {
			line = strings.TrimLeft(line, " \t")
			if strings.HasPrefix(line, "*") {
				line = strings.TrimPrefix(line[1:], " ")
			}
		}
		if strings.HasPrefix(strings.TrimLeft(line, " \t"), "@") {
			flush()
			tagLines = []string{strings.TrimLeft(line, " \t")}
			continue
		}
		if tagLines != nil {
			tagLines = append(tagLines, line)
		} else {
			text = append(text, line)
		}
	}
	flush()

	var doc jsDoc
	doc.tags = tags
	if full := commentText(strings.Join(text, "\n")); full != "" {
		parts := reParagraphs.Split(full, -1)
		doc.summary = strings.TrimSpace(strings.ReplaceAll(parts[0], "\n", " "))
		if len(parts) > 1 {
			doc.description = strings.TrimSpace(strings.Join(parts[1:], "\n\n"))
		}
	}
	return doc
}

// parseTag parses the lines of a tag: @tag, then for @param and @returns an
// optional {Type}, then for @param the name ([name=default] when optional),
// then the comment.
func parseTag(lines []string) jsDocTag {
	first := lines[0]
	m := reTagStart.FindStringSubmatch(first)
	if m == nil {
		return jsDocTag{comment: commentText(strings.Join(lines, "\n"))}
	}
	t := jsDocTag{tag: m[1]}
	// The lines after the first lose their indent, as the TypeScript
	// compiler reads tag comments.
	more := make([]string, len(lines)-1)
	for i, l := range lines[1:] {
		more[i] = strings.TrimLeft(l, " \t")
	}
	rest := strings.Join(append([]string{first[len(m[0]):]}, more...), "\n")
	switch t.tag {
	case "param", "arg", "argument", "returns", "return", "typedef":
		rest = strings.TrimLeft(rest, " \t\n")
		if strings.HasPrefix(rest, "{") {
			rest = rest[closingBrace(rest)+1:]
		}
	}
	if t.tag == "param" || t.tag == "arg" || t.tag == "argument" {
		rest = strings.TrimLeft(rest, " \t\n")
		if strings.HasPrefix(rest, "[") {
			end := strings.IndexByte(rest, ']')
			if end < 0 {
				end = len(rest) - 1
			}
			name, _, _ := strings.Cut(rest[1:end], "=")
			t.name = strings.TrimSpace(name)
			rest = rest[end+1:]
		} else {
			end := 0
			for end < len(rest) && (isIdentPart(rest[end]) || rest[end] == '.') {
				end++
			}
			t.name = rest[:end]
			rest = rest[end:]
		}
	}
	if t.tag == "typedef" {
		rest = strings.TrimLeft(rest, " \t\n")
		end := 0
		for end < len(rest) && isIdentPart(rest[end]) {
			end++
		}
		t.name = rest[:end]
		rest = rest[end:]
	}
	t.comment = commentText(rest)
	return t
}

// closingBrace is the position of the } closing the { at the start of s.
func closingBrace(s string) int {
	depth := 0
	for i := 0; i < len(s); i++ {
		switch s[i] {
		case '{':
			depth++
		case '}':
			depth--
			if depth == 0 {
				return i
			}
		}
	}
	return len(s) - 1
}

// commentText is the text of a comment or tag, trimmed: without a leading
// "- " (as in "@param name - comment"), and without the [Go: pkg.Type] tag,
// which names the Go source type for SDK maintainers and means nothing to
// web users.
func commentText(s string) string {
	s = strings.TrimSpace(s)
	s = reDashLead.ReplaceAllString(s, "")
	return reGoTag.ReplaceAllString(s, "")
}
