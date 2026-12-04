package forgedocsnippet_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocsnippet"
	"github.com/stretchr/testify/require"
)

func TestUnitRenderSection(t *testing.T) {
	got := forgedocsnippet.RenderSection("code-sample", "Code Sample", forgedocsnippet.Snippets{
		Js: "const a = \"<x>\" && 1;\n",
		Py: "print('</pre>')\n",
	})
	require.Equal(t, `  <section id="code-sample" class="code-sample">
    <h2>Code Sample</h2>
    <div class="code-box-wrapper">
      <div class="code-box-header lang-tabs">
        <button type="button" data-lang="javascript">JavaScript</button>
        <button type="button" data-lang="python">Python</button>
        <button type="button" class="copy">Copy</button>
      </div>
      <div class="code-editor"></div>
      <pre data-lang="javascript"><code>const a = &#34;&lt;x&gt;&#34; &amp;&amp; 1;
</code></pre>
      <pre data-lang="python"><code>print(&#39;&lt;/pre&gt;&#39;)
</code></pre>
    </div>
  </section>
`, got)
}
