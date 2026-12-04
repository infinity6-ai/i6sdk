package forgedocbundle

import (
	"html"
	"strings"

	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
)

// Sitemap lists the index and every API and function page as sitemap.xml, with their public
// (canonical) URLs. The URLs start with forgedocnav.PublicBaseUrl, a placeholder replaced on publishing.
func Sitemap(nav forgedocnav.Nav) string {
	var sb strings.Builder
	sb.WriteString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
	sb.WriteString("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n")
	add := func(href string) {
		sb.WriteString("  <url>\n    <loc>" + html.EscapeString(forgedocnav.CanonicalUrl(href)) + "</loc>\n  </url>\n")
	}
	add(forgedocnav.IndexHref())
	for _, s := range nav.Sections {
		for _, g := range s.Groups {
			for _, it := range g.Items {
				add(it.Href)
			}
		}
	}
	sb.WriteString("</urlset>\n")
	return sb.String()
}
