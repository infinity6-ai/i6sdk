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
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "dataset-list", Href: forgedocnav.ApiHref("dataset", "dataset-list")})
	n.Add("Functions", "auth", forgedocnav.Item{Id: "auth-me", Href: forgedocnav.FuncHref("auth", "auth-me")})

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

	t.Run("Lists sections, groups and links", func(t *testing.T) {
		check(t, testScenario{
			want: []string{
				`<nav class="sidebar">`,
				`<a class="home" href="/sdkdocs/index.html">`,
				`<h2>APIs</h2>`,
				`<h3>dataset</h3>`,
				`<a href="/sdkdocs/docapis/dataset/dataset-list.html">dataset-list</a>`,
				`<h2>Functions</h2>`,
				`<a href="/sdkdocs/docfuncs/auth/auth-me.html">auth-me</a>`,
			},
			avoid: []string{"active"},
		})
	})

	t.Run("Marks only the active link", func(t *testing.T) {
		out := n.RenderSidebar(forgedocnav.FuncHref("auth", "auth-me"))
		require.Equal(t, 1, strings.Count(out, `class="active"`))
		check(t, testScenario{
			active: forgedocnav.FuncHref("auth", "auth-me"),
			want:   []string{`<a class="active" href="/sdkdocs/docfuncs/auth/auth-me.html">auth-me</a>`},
		})
	})
}

func TestUnitRenderSidebarIndexActive(t *testing.T) {
	var n forgedocnav.Nav
	n.Add("APIs", "dataset", forgedocnav.Item{Id: "dataset-list", Href: forgedocnav.ApiHref("dataset", "dataset-list")})
	out := n.RenderSidebar(forgedocnav.IndexHref())
	require.Contains(t, out, `<a class="home active" href="/sdkdocs/index.html">`)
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
		`<h2>APIs</h2>`,
		`<h3>dataset</h3>`,
		`<a href="/sdkdocs/docapis/dataset/dataset-list.html"><code>dataset-list</code></a>`,
		`<td>Lists &lt;datasets&gt;.</td>`,
		`<h3>user</h3>`,
		`<h2>Functions</h2>`,
		`<a href="/sdkdocs/docfuncs/auth/auth-me.html"><code>auth-me</code></a>`,
	} {
		require.Contains(t, out, w)
	}
}
