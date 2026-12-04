// Package forgedocnav builds the navigation of the docs site: every API and function page,
// grouped by kind (APIs, Functions) and then by group, in the order sdkspecz lists them.
package forgedocnav

import (
	"fmt"
	"html"
	"strings"
)

const Base = "/sdkdocs"

type Item struct {
	Id      string
	Href    string
	Summary string
}

type Group struct {
	Name  string
	Items []Item
}

type Section struct {
	Title  string
	Groups []Group
}

type Nav struct {
	Sections []Section
}

// Add appends an item to the group of a section, creating both in first-seen order.
func (n *Nav) Add(section, group string, item Item) {
	si := -1
	for i := range n.Sections {
		if n.Sections[i].Title == section {
			si = i
			break
		}
	}
	if si < 0 {
		n.Sections = append(n.Sections, Section{Title: section})
		si = len(n.Sections) - 1
	}
	s := &n.Sections[si]

	gi := -1
	for i := range s.Groups {
		if s.Groups[i].Name == group {
			gi = i
			break
		}
	}
	if gi < 0 {
		s.Groups = append(s.Groups, Group{Name: group})
		gi = len(s.Groups) - 1
	}
	s.Groups[gi].Items = append(s.Groups[gi].Items, item)
}

// ApiHref is the served path of an API page.
func ApiHref(group, id string) string {
	return fmt.Sprintf("%s/docapis/%s/%s.html", Base, group, id)
}

// FuncHref is the served path of a function page.
func FuncHref(group, id string) string {
	return fmt.Sprintf("%s/docfuncs/%s/%s.html", Base, group, id)
}

// IndexHref is the served path of the index page.
func IndexHref() string {
	return Base + "/index.html"
}

// RenderSidebar renders the sidebar, marking the link to active (an href) as current.
func (n Nav) RenderSidebar(active string) string {
	var sb strings.Builder
	sb.WriteString("<nav class=\"sidebar\">\n")
	sb.WriteString(fmt.Sprintf("  <a class=\"home\" href=\"%s\">Infinity6 SDK</a>\n", html.EscapeString(IndexHref())))
	for _, s := range n.Sections {
		sb.WriteString(fmt.Sprintf("  <h2>%s</h2>\n", html.EscapeString(s.Title)))
		for _, g := range s.Groups {
			sb.WriteString(fmt.Sprintf("  <h3>%s</h3>\n", html.EscapeString(g.Name)))
			sb.WriteString("  <ul>\n")
			for _, it := range g.Items {
				class := ""
				if it.Href == active {
					class = " class=\"active\""
				}
				sb.WriteString(fmt.Sprintf("    <li><a%s href=\"%s\">%s</a></li>\n", class, html.EscapeString(it.Href), html.EscapeString(it.Id)))
			}
			sb.WriteString("  </ul>\n")
		}
	}
	sb.WriteString("</nav>")
	return sb.String()
}
