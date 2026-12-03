package sdkwebdts

import (
	"fmt"
	"strings"
)

// fileDecls are the declarations of a file the docs need.
type fileDecls struct {
	classes []*classDecl
	types   []*typeDecl
}

type classDecl struct {
	name    string
	doc     jsDoc
	methods []methodDecl
}

type methodDecl struct {
	name       string
	doc        jsDoc
	params     []paramDecl
	returnType string // "" when it has none
}

type paramDecl struct {
	name     string // a destructured param is its pattern: "{ a, b }"
	typ      string
	optional bool
}

// typeDecl is a type alias or an interface. Properties are listed when it
// is an object type.
type typeDecl struct {
	name       string
	doc        jsDoc
	text       string // the whole declaration
	properties []propDecl
}

type propDecl struct {
	name     string
	typ      string
	optional bool
	doc      jsDoc
}

// scanner reads the source text of a declaration file. Type texts are kept
// as written, like the TypeScript compiler's getText().
type scanner struct {
	src string
	pos int
}

func parseFile(src string) (decls fileDecls, err error) {
	defer func() {
		if r := recover(); r != nil {
			perr, ok := r.(parseError)
			if !ok {
				panic(r)
			}
			err = perr
		}
	}()
	s := &scanner{src: src}
	for {
		doc := s.skipTrivia()
		if s.pos >= len(s.src) {
			return decls, nil
		}
		s.statement(doc, &decls)
	}
}

// parseError is how the scanner stops on what it does not know; parseFile
// returns it.
type parseError struct {
	msg string
}

func (e parseError) Error() string { return e.msg }

func (s *scanner) fail(format string, args ...any) {
	line := strings.Count(s.src[:min(s.pos, len(s.src))], "\n") + 1
	panic(parseError{msg: fmt.Sprintf("line %d: %s", line, fmt.Sprintf(format, args...))})
}

var declModifiers = map[string]bool{"export": true, "declare": true, "default": true, "abstract": true}

// statement reads a top-level statement: classes, type aliases and
// interfaces are kept, the rest is skipped.
func (s *scanner) statement(doc jsDoc, decls *fileDecls) {
	start := s.pos
	word := s.peekWord()
	for declModifiers[word] {
		s.pos += len(word)
		s.skipTrivia()
		word = s.peekWord()
	}
	switch word {
	case "class":
		s.pos += len(word)
		decls.classes = append(decls.classes, s.class(doc))
	case "type":
		s.pos += len(word)
		s.skipTrivia()
		td := &typeDecl{name: s.word(), doc: doc}
		s.skipTrivia()
		s.skipTypeParams()
		s.expect('=')
		s.skipTrivia()
		typStart := s.pos
		end := s.scanTo(";")
		if props, ok := typeLiteral(s.src[typStart:end]); ok {
			td.properties = props
		}
		s.pos = end + 1
		td.text = s.src[start:s.pos]
		decls.types = append(decls.types, td)
	case "interface":
		s.pos += len(word)
		s.skipTrivia()
		td := &typeDecl{name: s.word(), doc: doc}
		bodyStart := s.scanTo("{")
		bodyEnd := s.matching(bodyStart)
		td.properties = (&scanner{src: s.src[bodyStart+1 : bodyEnd]}).members()
		s.pos = bodyEnd + 1
		td.text = s.src[start:s.pos]
		decls.types = append(decls.types, td)
	case "namespace", "module", "global", "enum":
		s.pos = s.matching(s.scanTo("{")) + 1
	default:
		// function, const, import, export { ... }: up to their ";".
		end := s.scanTo(";")
		s.pos = end + 1
	}
}

var memberModifiers = map[string]bool{
	"public": true, "private": true, "protected": true, "static": true, "readonly": true,
	"abstract": true, "declare": true, "override": true, "async": true, "accessor": true,
}

// class reads a class from its name to its closing brace: its methods.
// Constructors, properties and accessors are skipped.
func (s *scanner) class(doc jsDoc) *classDecl {
	s.skipTrivia()
	c := &classDecl{name: s.word(), doc: doc}
	bodyStart := s.scanTo("{")
	bodyEnd := s.matching(bodyStart)
	body := &scanner{src: s.src[:bodyEnd], pos: bodyStart + 1}
	for {
		mdoc := body.skipTrivia()
		if body.pos >= bodyEnd {
			break
		}
		if body.src[body.pos] == ';' {
			body.pos++
			continue
		}
		body.skipModifiers()
		if w := body.peekWord(); (w == "get" || w == "set") && body.nameFollows(len(w)) {
			body.pos = body.scanTo(";") + 1 // accessor
			continue
		}
		name := body.memberName()
		body.skipTrivia()
		if body.peek() == '?' {
			body.pos++
			body.skipTrivia()
		}
		if c := body.peek(); (c != '(' && c != '<') || name == "constructor" {
			body.pos = body.scanTo(";") + 1 // property or constructor
			continue
		}
		m := methodDecl{name: name, doc: mdoc}
		body.skipTypeParams()
		open := body.pos
		body.expect('(')
		close := body.matching(open)
		m.params = params(body.src[open+1 : close])
		body.pos = close + 1
		body.skipTrivia()
		if body.peek() == ':' {
			body.pos++
			body.skipTrivia()
			typStart := body.pos
			end := body.scanTo(";")
			m.returnType = strings.TrimSpace(body.src[typStart:end])
			body.pos = end
		}
		body.skipTrivia()
		body.expect(';')
		c.methods = append(c.methods, m)
	}
	s.pos = bodyEnd + 1
	return c
}

// params reads the text between the parens of a method.
func params(text string) []paramDecl {
	var out []paramDecl
	s := &scanner{src: text}
	for {
		s.skipTrivia()
		if s.pos >= len(s.src) {
			return out
		}
		s.skipModifiers()
		if strings.HasPrefix(s.src[s.pos:], "...") {
			s.pos += 3
		}
		var p paramDecl
		switch s.peek() {
		case '{', '[':
			end := s.matching(s.pos)
			p.name = s.src[s.pos : end+1]
			s.pos = end + 1
		default:
			if p.name = s.word(); p.name == "" {
				s.fail("unexpected %q", string(s.peek()))
			}
		}
		s.skipTrivia()
		if s.peek() == '?' {
			p.optional = true
			s.pos++
			s.skipTrivia()
		}
		if s.peek() == ':' {
			s.pos++
			s.skipTrivia()
			typStart := s.pos
			end := s.scanToOrEnd(",=")
			p.typ = strings.TrimSpace(s.src[typStart:end])
			s.pos = end
		}
		if s.peek() == '=' {
			p.optional = true
			s.pos = s.scanToOrEnd(",")
		}
		out = append(out, p)
		if s.peek() == ',' {
			s.pos++
		}
	}
}

// typeLiteral reads the properties of a type that is an object type, {...}
// and nothing else.
func typeLiteral(typ string) ([]propDecl, bool) {
	typ = strings.TrimSpace(typ)
	if !strings.HasPrefix(typ, "{") {
		return nil, false
	}
	s := &scanner{src: typ}
	end := s.matching(0)
	if end != len(typ)-1 {
		return nil, false
	}
	return (&scanner{src: typ[1:end]}).members(), true
}

// members reads the members of an object type or an interface body: the
// properties. Index, call and method signatures are skipped.
func (s *scanner) members() []propDecl {
	props := []propDecl{}
	for {
		doc := s.skipTrivia()
		if s.pos >= len(s.src) {
			return props
		}
		if c := s.peek(); c == ';' || c == ',' {
			s.pos++
			continue
		}
		if s.peekWord() == "readonly" && s.nameFollows(len("readonly")) {
			s.pos += len("readonly")
			s.skipTrivia()
		}
		if c := s.peek(); c == '[' || c == '(' || c == '<' || (s.peekWord() == "new" && s.parenFollows(len("new"))) {
			s.pos = s.scanToOrEnd(";,") // index, call or construct signature
			continue
		}
		p := propDecl{name: s.memberName(), doc: doc}
		s.skipTrivia()
		if s.peek() == '?' {
			p.optional = true
			s.pos++
			s.skipTrivia()
		}
		switch s.peek() {
		case '(', '<':
			s.pos = s.scanToOrEnd(";,") // method signature
			continue
		case ':':
			s.pos++
			s.skipTrivia()
			typStart := s.pos
			end := s.scanToOrEnd(";,")
			p.typ = strings.TrimSpace(s.src[typStart:end])
			s.pos = end
		}
		props = append(props, p)
	}
}

// memberName reads a property or method name: an identifier, #private, a
// string or a number, as written.
func (s *scanner) memberName() string {
	start := s.pos
	switch c := s.peek(); {
	case c == '#':
		s.pos++
		s.word()
	case c == '"' || c == '\'':
		s.skipString()
	case c == '[':
		s.pos = s.matching(s.pos) + 1
	default:
		if s.word() == "" {
			s.fail("unexpected %q", string(c))
		}
	}
	return s.src[start:s.pos]
}

func (s *scanner) skipModifiers() {
	for {
		w := s.peekWord()
		if !memberModifiers[w] || !s.nameFollows(len(w)) {
			return
		}
		s.pos += len(w)
		s.skipTrivia()
	}
}

// nameFollows tells whether a name follows the word of length n at pos, so
// the word is a modifier and not itself the name.
func (s *scanner) nameFollows(n int) bool {
	t := &scanner{src: s.src, pos: s.pos + n}
	t.skipTrivia()
	c := t.peek()
	return c == '#' || c == '"' || c == '\'' || c == '[' || isIdentStart(c)
}

func (s *scanner) parenFollows(n int) bool {
	t := &scanner{src: s.src, pos: s.pos + n}
	t.skipTrivia()
	return t.peek() == '(' || t.peek() == '<'
}

func (s *scanner) skipTypeParams() {
	s.skipTrivia()
	if s.peek() == '<' {
		s.pos = s.matching(s.pos) + 1
		s.skipTrivia()
	}
}

func (s *scanner) expect(c byte) {
	s.skipTrivia()
	if s.peek() != c {
		s.fail("expected %q", string(c))
	}
	s.pos++
}

func (s *scanner) peek() byte {
	if s.pos >= len(s.src) {
		return 0
	}
	return s.src[s.pos]
}

func (s *scanner) peekWord() string {
	end := s.pos
	for end < len(s.src) && isIdentPart(s.src[end]) {
		end++
	}
	if end == s.pos || !isIdentStart(s.src[s.pos]) {
		return ""
	}
	return s.src[s.pos:end]
}

func (s *scanner) word() string {
	w := s.peekWord()
	s.pos += len(w)
	return w
}

func isIdentStart(c byte) bool {
	return c == '_' || c == '$' || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c >= 0x80
}

func isIdentPart(c byte) bool {
	return isIdentStart(c) || (c >= '0' && c <= '9')
}

// skipTrivia skips spaces and comments, and returns the last JSDoc comment
// it skipped: the doc of what follows.
func (s *scanner) skipTrivia() jsDoc {
	var doc jsDoc
	for s.pos < len(s.src) {
		switch {
		case strings.ContainsRune(" \t\r\n", rune(s.src[s.pos])):
			s.pos++
		case strings.HasPrefix(s.src[s.pos:], "//"):
			end := strings.IndexByte(s.src[s.pos:], '\n')
			if end < 0 {
				s.pos = len(s.src)
			} else {
				s.pos += end + 1
			}
		case strings.HasPrefix(s.src[s.pos:], "/*"):
			end := strings.Index(s.src[s.pos+2:], "*/")
			if end < 0 {
				s.fail("unterminated comment")
			}
			comment := s.src[s.pos : s.pos+2+end+2]
			if strings.HasPrefix(comment, "/**") && comment != "/**/" {
				doc = parseJSDoc(comment[3 : len(comment)-2])
			}
			s.pos += len(comment)
		default:
			return doc
		}
	}
	return doc
}

func (s *scanner) skipString() {
	quote := s.src[s.pos]
	for i := s.pos + 1; i < len(s.src); i++ {
		switch s.src[i] {
		case '\\':
			i++
		case quote:
			s.pos = i + 1
			return
		}
	}
	s.fail("unterminated string")
}

// scanTo returns the position of the first of stops outside brackets,
// strings and comments, from pos. The > of an arrow (=>) closes nothing.
func (s *scanner) scanTo(stops string) int {
	depth := 0
	t := &scanner{src: s.src, pos: s.pos}
	for t.pos < len(t.src) {
		c := t.src[t.pos]
		arrow := c == '>' && t.pos > 0 && t.src[t.pos-1] == '='
		if depth == 0 && !arrow && strings.IndexByte(stops, c) >= 0 {
			return t.pos
		}
		switch {
		case c == '"' || c == '\'' || c == '`':
			t.skipString()
			continue
		case strings.HasPrefix(t.src[t.pos:], "//") || strings.HasPrefix(t.src[t.pos:], "/*"):
			t.skipTrivia()
			continue
		case c == '(' || c == '[' || c == '{' || c == '<':
			depth++
		case c == ')' || c == ']' || c == '}' || (c == '>' && !arrow):
			if depth == 0 {
				s.pos = t.pos
				s.fail("unexpected %q", string(c))
			}
			depth--
		}
		t.pos++
	}
	s.pos = len(s.src)
	s.fail("expected one of %q", stops)
	return 0
}

// scanToOrEnd is scanTo, or the end of the text when no stop is found:
// the last param of a method, or the last member of an object type.
func (s *scanner) scanToOrEnd(stops string) int {
	t := &scanner{src: s.src + string(stops[0]), pos: s.pos}
	return t.scanTo(stops)
}

// matching returns the position of the bracket closing the one at open.
func (s *scanner) matching(open int) int {
	t := &scanner{src: s.src, pos: open + 1}
	closer := map[byte]string{'(': ")", '[': "]", '{': "}", '<': ">"}[s.src[open]]
	return t.scanTo(closer)
}
