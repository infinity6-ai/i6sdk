package forgedocnav_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocnav"
	"github.com/stretchr/testify/require"
)

func TestUnitNavAdd(t *testing.T) {
	var n forgedocnav.Nav
	n.Add("APIs", "user", forgedocnav.Item{Id: "u1"})
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "d1"})
	n.Add("Functions", "auth", forgedocnav.Item{Id: "f1"})
	n.Add("APIs", "user", forgedocnav.Item{Id: "u2"})

	require.Equal(t, []forgedocnav.Section{
		{Title: "APIs", Groups: []forgedocnav.Group{
			{Name: "user", Items: []forgedocnav.Item{{Id: "u1"}, {Id: "u2"}}},
			{Name: "dataset", Items: []forgedocnav.Item{{Id: "d1"}}},
		}},
		{Title: "Functions", Groups: []forgedocnav.Group{
			{Name: "auth", Items: []forgedocnav.Item{{Id: "f1"}}},
		}},
	}, n.Sections)
}

func TestUnitRenderSidebar(t *testing.T) {
	var n forgedocnav.Nav
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "dataset-list", Href: forgedocnav.ApiHref("dataset", "dataset-list"), Method: "get"})
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "dataset-create", Href: forgedocnav.ApiHref("dataset", "dataset-create"), Method: "POST"})
	n.Add("Functions", "auth", forgedocnav.Item{Id: "auth-me", Href: forgedocnav.FuncHref("auth", "auth-me")})
	n.Add("Functions", "custom", forgedocnav.Item{Id: "x", Href: forgedocnav.FuncHref("custom", "x")})

	type testScenario struct {
		active string
		want   []string
		avoid  []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		out := n.RenderSidebar(s.active)
		for _, w := range s.want {
			require.Contains(t, out, w)
		}
		for _, a := range s.avoid {
			require.NotContains(t, out, a)
		}
	}

	t.Run("lists sections, groups with icon and count, and links with badges", func(t *testing.T) {
		check(t, testScenario{
			want: []string{
				`<nav id="sidebar" aria-label="Documentation">`,
				`<a class="nav-group-btn" href="index.html">`,
				`<span class="nav-group-label">Overview</span>`,
				`<p class="nav-title">APIs</p>`,
				`<details class="nav-group">`,
				`<ellipse cx="12" cy="5" rx="9" ry="3"/>`, // database icon on dataset
				`<span class="nav-group-label">Dataset</span><span class="nav-count">2</span>`,
				`<a class="nav-sublink" href="docapis/dataset/dataset-list.html" title="dataset-list"><span class="badge badge-get">GET</span><span class="nav-label">dataset-<wbr>list</span></a>`,
				`<span class="badge badge-post">POST</span>`,
				`<p class="nav-title">Functions</p>`,
				`<a class="nav-sublink" href="docfuncs/auth/auth-me.html" title="auth-me"><span class="nav-label">auth-<wbr>me</span></a>`,
				`<span class="nav-group-label">Custom</span><span class="nav-count">1</span>`,
			},
			avoid: []string{"active", " open"},
		})
	})

	t.Run("marks the active link and opens its group", func(t *testing.T) {
		out := n.RenderSidebar(forgedocnav.FuncHref("auth", "auth-me"))
		require.Equal(t, 1, strings.Count(out, "nav-sublink active"))
		require.Equal(t, 1, strings.Count(out, "<details class=\"nav-group\" open>"))
		check(t, testScenario{
			active: forgedocnav.FuncHref("auth", "auth-me"),
			want: []string{
				`<summary class="nav-group-btn active">`,
				`<a class="nav-sublink active" href="docfuncs/auth/auth-me.html"`,
			},
		})
	})

	t.Run("supports rootRel prefix for subpages", func(t *testing.T) {
		outSub := n.RenderSidebar(forgedocnav.FuncHref("auth", "auth-me"), "../../")
		require.Contains(t, outSub, `<a class="nav-group-btn" href="../../index.html">`)
		require.Contains(t, outSub, `<a class="nav-sublink active" href="../../docfuncs/auth/auth-me.html"`)
	})
}

func TestUnitRenderSidebarIndexActive(t *testing.T) {
	var n forgedocnav.Nav
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "dataset-list", Href: forgedocnav.ApiHref("dataset", "dataset-list")})
	out := n.RenderSidebar(forgedocnav.IndexHref())
	require.Contains(t, out, `<a class="nav-group-btn active" href="index.html">`)
	require.Equal(t, 1, strings.Count(out, "active"))
}

func TestUnitRenderIndex(t *testing.T) {
	var n forgedocnav.Nav
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "dataset-list", Href: forgedocnav.ApiHref("dataset", "dataset-list"), Summary: "Lists <datasets>."})
	n.Add("APIs", "user", forgedocnav.Item{Id: "user-me", Href: forgedocnav.ApiHref("user", "user-me"), Summary: "Current user."})
	n.Add("Functions", "auth", forgedocnav.Item{Id: "auth-me", Href: forgedocnav.FuncHref("auth", "auth-me"), Summary: "Signed-in user."})

	out := n.RenderIndex()
	require.Equal(t, 3, strings.Count(out, "<table"), "one table per group")
	for _, w := range []string{
		`<article class="index">`,
		`<section id="index-apis">`,
		`<h2>APIs</h2>`,
		`<h3>dataset</h3>`,
		`<a href="docapis/dataset/dataset-list.html"><code>dataset-list</code></a>`,
		`<td>Lists &lt;datasets&gt;.</td>`,
		`<h3>user</h3>`,
		`<section id="index-functions">`,
		`<h2>Functions</h2>`,
		`<a href="docfuncs/auth/auth-me.html"><code>auth-me</code></a>`,
	} {
		require.Contains(t, out, w)
	}
}
