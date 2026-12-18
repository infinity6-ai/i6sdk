// Package forgedocnav builds the navigation of the docs site: every API and function page,
// grouped by kind (APIs, Functions) and then by group, in the order sdkspecz lists them.
package forgedocnav

import (
	"fmt"
	"html"
	"strings"
)

// PublicBaseUrl is a placeholder for the public URL of the docs root,
// without a trailing slash. It is replaced when the site is published.
const PublicBaseUrl = "__i6_docsbaseurl__"

// CanonicalUrl is the public URL of a served path (an href relative to the docs root).
func CanonicalUrl(href string) string {
	return PublicBaseUrl + "/" + strings.TrimPrefix(href, "/")
}

// SiteName is the name of the docs site, used at the end of page titles.
const SiteName = "infinity6 SDK Reference"

// Item is one page in the navigation.
type Item struct {
	Id      string
	Href    string
	Summary string
	// Method is the HTTP method of an API page, shown as a badge; empty for function pages.
	Method   string
	Lowlevel bool
}

// Group is a product group of a section (dataset, relevance, ...).
type Group struct {
	Name  string
	Items []Item
}

// Section is a kind of page: APIs or Functions.
type Section struct {
	Title  string
	Groups []Group
}

// Nav is the whole navigation, in first-seen order.
type Nav struct {
	Sections []Section
}

// lucideIcons are the Lucide icons (ISC license) the sidebar uses, as the inner SVG of a
// 24x24 stroke icon. They are the icons of the feat/superdoc docs (stack.infinity6.ai).
var lucideIcons = map[string]string{
	"braces":           `<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>`,
	"chevron-down":     `<path d="m6 9 6 6 6-6"/>`,
	"file-code-corner": `<path d="M4 12.15V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-3.35"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="m5 16-3 3 3 3"/><path d="m9 22 3-3-3-3"/>`,
	"upload":           `<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>`,
	"sparkles":         `<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>`,
	"chart-line":       `<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>`,
	"tags":             `<path d="M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z"/><path d="M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193"/><circle cx="10.5" cy="6.5" r=".5" fill="currentColor"/>`,
	"database":         `<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>`,
	"workflow":         `<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>`,
	"box":              `<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>`,
	"user":             `<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`,
	"target":           `<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>`,
	"hazard":           `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`,
	"download":         `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`,
	"hard-drive":       `<line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/>`,
}

// groupIcons are the sidebar icons of the API and function groups. A group not listed gets braces.
var groupIcons = map[string]string{
	"dataset":    "database",
	"ingest":     "upload",
	"pipe":       "workflow",
	"tf":         "box",
	"user":       "user",
	"auth":       "file-code-corner",
	"dash":       "chart-line",
	"infer":      "sparkles",
	"lowlevel":   "hazard",
	"downloader": "download",
	"cache":      "hard-drive",
	"relevance":  "target",
	"tokens":     "tags",
}

// icon renders a Lucide icon; an unknown name renders nothing.
func icon(name string) string {
	paths, ok := lucideIcons[name]
	if !ok {
		return ""
	}
	return `<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` + paths + `</svg>`
}

// groupIcon renders the sidebar icon of a group.
func groupIcon(group string) string {
	if name, ok := groupIcons[group]; ok {
		return icon(name)
	}
	return icon("braces")
}

// wordBreaks escapes an id and lets it wrap after its hyphens.
func wordBreaks(id string) string {
	return strings.ReplaceAll(html.EscapeString(id), "-", "-<wbr>")
}

// sectionId is the element id of a section on the index page (APIs -> index-apis).
func sectionId(title string) string {
	return "index-" + strings.ToLower(strings.ReplaceAll(title, " ", "-"))
}

// capitalize upper-cases the first letter of a group name for display ("dataset" -> "Dataset").
func capitalize(name string) string {
	r := []rune(name)
	if len(r) == 0 {
		return name
	}
	return strings.ToUpper(string(r[0])) + string(r[1:])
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

// ApiHref is the served path of an API page relative to the docs root.
func ApiHref(group, id string) string {
	return fmt.Sprintf("docapis/%s/%s.html", group, id)
}

// FuncHref is the served path of a function page relative to the docs root.
func FuncHref(group, id string) string {
	return fmt.Sprintf("docfuncs/%s/%s.html", group, id)
}

// ServiceHref is the served path of a platform service method page relative to the docs root.
func ServiceHref(group, id string) string {
	return fmt.Sprintf("docservices/%s/%s.html", group, id)
}

// EngineHref is the served path of a low-level engine method page relative to the docs root.
func EngineHref(group, id string) string {
	return fmt.Sprintf("doclowlevel/%s/%s.html", group, id)
}

// IndexHref is the served path of the index page relative to the docs root.
func IndexHref() string {
	return "index.html"
}

// RenderSidebar renders the sidebar, marking the link to active (an href) as current.
// rootRel is the optional relative prefix to the docs root (e.g. "" for root or "../../" for subpages).
// Each section lists its groups as collapsible <details>, open when they hold the active page,
// with the group icon, the item count and one link per item (with its HTTP method badge on APIs).
func (n Nav) RenderSidebar(active string, rootRel ...string) string {
	rel := ""
	if len(rootRel) > 0 {
		rel = rootRel[0]
	}
	var sb strings.Builder
	sb.WriteString("<nav id=\"sidebar\" aria-label=\"Documentation\">\n")
	homeClass := "nav-group-btn"
	if active == IndexHref() {
		homeClass += " active"
	}
	sb.WriteString("  <div class=\"nav-section nav-home\">\n")
	fmt.Fprintf(&sb, "    <a class=\"%s\" href=\"%s%s\">%s<span class=\"nav-group-label\">Overview</span></a>\n", homeClass, rel, html.EscapeString(IndexHref()), icon("braces"))
	sb.WriteString("  </div>\n")
	for _, s := range n.Sections {
		sb.WriteString("  <div class=\"nav-section\">\n")
		fmt.Fprintf(&sb, "    <p class=\"nav-title\">%s</p>\n", html.EscapeString(s.Title))
		for _, g := range s.Groups {
			current := false
			for _, it := range g.Items {
				if it.Href == active {
					current = true
				}
			}
			open, btnClass := "", "nav-group-btn"
			if current {
				open, btnClass = " open", "nav-group-btn active"
			}
			fmt.Fprintf(&sb, "    <details class=\"nav-group\"%s>\n", open)
			fmt.Fprintf(&sb, "      <summary class=\"%s\">%s<span class=\"nav-group-label\">%s</span><span class=\"nav-count\">%d</span>%s</summary>\n",
				btnClass, groupIcon(g.Name), html.EscapeString(capitalize(g.Name)), len(g.Items), icon("chevron-down"))
			sb.WriteString("      <div class=\"nav-sublist\">\n")
			for _, it := range g.Items {
				class := "nav-sublink"
				if it.Href == active {
					class += " active"
				}
				badge := ""
				if it.Lowlevel {
					badge = `<span class="nav-badge-hazard" title="Lowlevel: No backwards compatibility guarantee">` + icon("hazard") + `</span>`
				} else if it.Method != "" {
					m := strings.ToUpper(it.Method)
					badge = fmt.Sprintf("<span class=\"badge badge-%s\">%s</span>", html.EscapeString(strings.ToLower(m)), html.EscapeString(m))
				}
				fmt.Fprintf(&sb, "        <a class=\"%s\" href=\"%s%s\" title=\"%s\">%s<span class=\"nav-label\">%s</span></a>\n",
					class, rel, html.EscapeString(it.Href), html.EscapeString(it.Id), badge, wordBreaks(it.Id))
			}
			sb.WriteString("      </div>\n")
			sb.WriteString("    </details>\n")
		}
		sb.WriteString("  </div>\n")
	}
	sb.WriteString("</nav>")
	return sb.String()
}

// RenderIndex renders one table per group (id linked to its page, and summary), under a
// heading per section.
func (n Nav) RenderIndex(rootRel ...string) string {
	rel := ""
	if len(rootRel) > 0 {
		rel = rootRel[0]
	}
	var sb strings.Builder
	sb.WriteString("<article class=\"index\">\n")
	for _, s := range n.Sections {
		sb.WriteString(fmt.Sprintf("  <section id=\"%s\">\n    <h2>%s</h2>\n", html.EscapeString(sectionId(s.Title)), html.EscapeString(s.Title)))
		for _, g := range s.Groups {
			sb.WriteString(fmt.Sprintf("    <h3>%s</h3>\n", html.EscapeString(g.Name)))
			sb.WriteString("    <table class=\"fields\">\n")
			sb.WriteString("      <thead>\n        <tr>\n          <th>Name</th>\n          <th>Description</th>\n        </tr>\n      </thead>\n")
			sb.WriteString("      <tbody>\n")
			for _, it := range g.Items {
				badge := ""
				if it.Lowlevel {
					badge = ` <span class="badge badge-lowlevel">LOWLEVEL</span>`
				}
				sb.WriteString("        <tr>\n")
				sb.WriteString(fmt.Sprintf("          <td><a href=\"%s%s\"><code>%s</code></a>%s</td>\n", rel, html.EscapeString(it.Href), html.EscapeString(it.Id), badge))
				sb.WriteString(fmt.Sprintf("          <td>%s</td>\n", html.EscapeString(it.Summary)))
				sb.WriteString("        </tr>\n")
			}
			sb.WriteString("      </tbody>\n")
			sb.WriteString("    </table>\n")
		}
		sb.WriteString("  </section>\n")
	}
	sb.WriteString("</article>")
	return sb.String()
}
