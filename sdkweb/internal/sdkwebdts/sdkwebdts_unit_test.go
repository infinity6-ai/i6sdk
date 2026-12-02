package sdkwebdts_test

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkweb/internal/sdkwebdts"
	"github.com/stretchr/testify/require"
)

func TestUnitRead(t *testing.T) {
	type testScenario struct {
		dtsPath      string
		expectedJSON string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		sdk, err := sdkwebdts.Read(s.dtsPath, "")
		require.NoError(t, err)
		actualBytes, err := json.Marshal(sdk)
		require.NoError(t, err)

		expectedBytes, err := os.ReadFile(s.expectedJSON)
		require.NoError(t, err)

		require.JSONEq(t, string(expectedBytes), string(actualBytes))
	}

	t.Run("Fixture gives the expected docs", func(t *testing.T) {
		check(t, testScenario{
			dtsPath:      filepath.Join("testdata", "fixture.d.ts"),
			expectedJSON: filepath.Join("testdata", "expected.json"),
		})
	})
}

func TestUnitReadTypedefDocsFromSource(t *testing.T) {
	type testScenario struct {
		typedef     string
		summary     string
		description string
	}

	sdk, err := sdkwebdts.Read(filepath.Join("testdata", "src", "index.d.ts"), filepath.Join("testdata", "src"))
	require.NoError(t, err)

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		require.Equal(t, s.summary, sdk.Typedefs[s.typedef].Summary)
		require.Equal(t, s.description, sdk.Typedefs[s.typedef].Description)
	}

	t.Run("A typedef with no summary in the .d.ts takes the one of its @typedef comment", func(t *testing.T) {
		check(t, testScenario{typedef: "SampleOptions", summary: "Options of a sample run.", description: "Read by Infer#run."})
	})

	t.Run("A comment declaring two types documents neither", func(t *testing.T) {
		check(t, testScenario{typedef: "SampleResult"})
	})
}

func TestUnitExtract(t *testing.T) {
	type testScenario struct {
		dts     string
		want    sdkwebdts.Method // the first method of the module infer
		wantErr string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		sdk, err := sdkwebdts.Extract([]sdkwebdts.File{{
			Name:    "index.d.ts",
			Content: "export class I6Sdk {\n    infer(): Infer;\n}\n" + s.dts,
		}})
		if s.wantErr != "" {
			require.ErrorContains(t, err, s.wantErr)
			return
		}
		require.NoError(t, err)
		require.Len(t, sdk.Modules, 2)
		require.Equal(t, s.want, sdk.Modules[1].Methods[0])
	}

	t.Run("JSDoc links are kept, tag comments lose the indent of their next lines", func(t *testing.T) {
		check(t, testScenario{
			dts: `declare class Infer {
    /**
     * Runs the model. See {@link Infer#warmup}.
     *
     * More:
     *   - indented
     * @param {string} [name=x] - The name,
     *   on two lines.
     * @returns {Promise<void>} Nothing.
     */
    run(name?: string): Promise<void>;
}`,
			want: sdkwebdts.Method{
				Name:        "run",
				CallPath:    "sdk.infer().run",
				Summary:     "Runs the model. See {@link Infer#warmup}.",
				Description: "More:\n  - indented",
				Params:      []sdkwebdts.Field{{Name: "name", Type: "string", Optional: true, Doc: "The name,\non two lines."}},
				ReturnType:  "Promise<void>",
				ReturnDoc:   "Nothing.",
			},
		})
	})

	t.Run("Arrow types, generics and a destructured param", func(t *testing.T) {
		check(t, testScenario{
			dts: `declare class Infer {
    private _x;
    get state(): string;
    /**
     * Binds.
     * @param {Object} opts - The options.
     */
    bind({ evt, fn }: {
        evt: string;
        fn: (e: Array<() => void>) => Promise<Map<string, number>>;
    }, n?: number): () => void;
}`,
			want: sdkwebdts.Method{
				Name:     "bind",
				CallPath: "sdk.infer().bind",
				Summary:  "Binds.",
				Params: []sdkwebdts.Field{
					{Name: "opts", Type: "{\n        evt: string;\n        fn: (e: Array<() => void>) => Promise<Map<string, number>>;\n    }", Doc: "The options."},
					{Name: "n", Type: "number", Optional: true},
				},
				ReturnType: "() => void",
			},
		})
	})

	t.Run("What the scanner does not know stops it with the line", func(t *testing.T) {
		check(t, testScenario{
			dts:     "declare class Infer {\n    @log run(): void;\n}",
			wantErr: `index.d.ts: line 5: unexpected "@"`,
		})
	})
}
