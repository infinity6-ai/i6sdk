package sdkwebdocs

import (
	"fmt"
	"html"
	"regexp"
	"strings"
)

var (
	reCodeBlock  = regexp.MustCompile("(?s)```(?:[a-zA-Z0-9_-]+)?\\n?(.*?)```")
	reInlineCode = regexp.MustCompile("`([^`]+)`")
	reBold       = regexp.MustCompile(`\*\*([^*]+)\*\*`)
	reJsDocLink  = regexp.MustCompile(`\{@link\s+([^}]+)\}`)
	reBullet     = regexp.MustCompile(`^[-*]\s+`)
	reNumber     = regexp.MustCompile(`^\d+\.\s+`)
)

// RenderMarkdown renders the subset of Markdown used in SDK JSDocs into safe
// HTML: paragraphs, lists, code blocks, inline code, bold and {@link X}.
// Text is escaped first, so it cannot inject raw HTML.
func RenderMarkdown(input string, linkResolver func(target string) string) string {
	input = strings.TrimSpace(input)
	var out []string
	last := 0
	for _, m := range reCodeBlock.FindAllStringSubmatchIndex(input, -1) {
		out = append(out, renderBlocks(input[last:m[0]], linkResolver)...)
		out = append(out, "<pre><code>"+html.EscapeString(strings.TrimRight(input[m[2]:m[3]], "\n"))+"</code></pre>")
		last = m[1]
	}
	out = append(out, renderBlocks(input[last:], linkResolver)...)
	return strings.Join(out, "\n")
}

// renderBlocks renders text without code blocks: blocks are split by blank
// lines, and a block whose lines all start with a list mark is a list.
func renderBlocks(text string, linkResolver func(string) string) []string {
	var out []string
	for _, block := range strings.Split(text, "\n\n") {
		block = strings.TrimSpace(block)
		if block == "" {
			continue
		}
		lines := strings.Split(block, "\n")
		tag, mark := listOf(lines)
		if tag == "" {
			out = append(out, "<p>"+renderInline(block, linkResolver)+"</p>")
			continue
		}
		items := make([]string, len(lines))
		for i, l := range lines {
			items[i] = "<li>" + renderInline(mark.ReplaceAllString(strings.TrimSpace(l), ""), linkResolver) + "</li>"
		}
		out = append(out, "<"+tag+">\n"+strings.Join(items, "\n")+"\n</"+tag+">")
	}
	return out
}

// listOf is "ul" or "ol" and its item mark when every line is a list item.
func listOf(lines []string) (string, *regexp.Regexp) {
	for _, l := range []struct {
		tag  string
		mark *regexp.Regexp
	}{{"ul", reBullet}, {"ol", reNumber}} {
		all := true
		for _, line := range lines {
			all = all && l.mark.MatchString(strings.TrimSpace(line))
		}
		if all {
			return l.tag, l.mark
		}
	}
	return "", nil
}

func renderInline(text string, linkResolver func(target string) string) string {
	s := html.EscapeString(text)
	s = reInlineCode.ReplaceAllString(s, "<code>$1</code>")
	s = reBold.ReplaceAllString(s, "<strong>$1</strong>")
	return reJsDocLink.ReplaceAllStringFunc(s, func(match string) string {
		target := html.UnescapeString(strings.TrimSpace(reJsDocLink.FindStringSubmatch(match)[1]))
		href := target
		if linkResolver != nil {
			href = linkResolver(target)
		}
		if href == "" {
			return "<code>" + html.EscapeString(target) + "</code>" // nothing to link to
		}
		return fmt.Sprintf(`<a href="%s">%s</a>`, html.EscapeString(href), html.EscapeString(target))
	})
}
