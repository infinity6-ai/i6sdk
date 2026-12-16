package forgedocfields_test

import (
	"context"
	"testing"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/forgez/forgedoc/forgedocfields"
	"github.com/infinity6-ai/i6sdk/forgez/forgejs/forgejsschema"
	"github.com/infinity6-ai/i6sdk/forgez/forgesample"
	"github.com/infinity6-ai/i6sdk/forgez/forgesdkfunc"
	"github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
	"github.com/stretchr/testify/require"
)

func obj(name string, props ...typeastz.Tuple) *typeastz.Typedef {
	return &typeastz.Typedef{
		Head:       &typeastz.Tuple{Typ: typeastz.TypObject, JsonTyp: typeastz.JsonTypObject, Name: name},
		Properties: typeastz.NewTuples(props),
	}
}

func alias(name, typ, summary string) *typeastz.Typedef {
	return &typeastz.Typedef{Head: &typeastz.Tuple{Typ: typ, Name: name, Summary: summary}}
}

func field(name, typ, summary string) typeastz.Tuple {
	return typeastz.Tuple{Name: name, Typ: typ, Summary: summary}
}

func index(tds ...*typeastz.Typedef) map[string]*typeastz.Typedef {
	all := typeastz.NewTypedefs(tds)
	return forgesample.IndexTypedefs(&all)
}

func TestUnitFlatten(t *testing.T) {
	type testScenario struct {
		typ         string
		tdfs        map[string]*typeastz.Typedef
		wantRows    []forgedocfields.Row
		wantGaps    int
		wantMissing []string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		var c forgedocfields.Collector
		rows := c.Flatten("test", s.typ, s.tdfs)
		require.Equal(t, s.wantRows, rows)
		require.Len(t, c.Gaps, s.wantGaps)
		if s.wantGaps == 0 {
			require.NoError(t, c.Err())
		} else {
			require.Error(t, c.Err())
		}
		require.Equal(t, s.wantMissing, c.MissingSummaries)
	}

	t.Run("Nested object and array of objects use dotted list paths", func(t *testing.T) {
		check(t, testScenario{
			typ: "Root",
			tdfs: index(
				obj("Root",
					field("store", "Store", "The store."),
					field("skus", "Array<Sku>", "SKUs."),
					field("tags", "string[]", "Tags."),
				),
				obj("Store", field("id", "string", "Store id.")),
				obj("Sku", field("sku_id", "string", "SKU id.")),
			),
			wantRows: []forgedocfields.Row{
				{Path: "store", Type: "object", Summary: "The store."},
				{Path: "store.id", Type: "string", Summary: "Store id."},
				{Path: "skus", Type: "Array<object>", Summary: "SKUs."},
				{Path: "skus[].sku_id", Type: "string", Summary: "SKU id."},
				{Path: "tags", Type: "Array<string>", Summary: "Tags."},
			},
		})
	})

	t.Run("Aliases, time, any, unions, embedded and records resolve to plain types", func(t *testing.T) {
		check(t, testScenario{
			typ: "Root",
			tdfs: index(
				obj("Root",
					field("grant", "Grant", ""),
					field("at", typeastz.TypTime, "When."),
					field("raw", "any", "Raw."),
					field("kind", `"a" | "b"`, "Kind."),
					field("doc", "i6JsonEmbedded<Doc>", "Doc."),
					field("labels", "Record<LabelsKey, LabelsValue>", "Labels."),
					field("byid", "Record<string, Doc>", "By id."),
				),
				alias("Grant", "1 | 2 | 4 | 8 | number", "Permission bitmask."),
				alias("LabelsKey", "string", ""),
				alias("LabelsValue", "string", ""),
				obj("Doc", field("n", "number", "N.")),
			),
			wantRows: []forgedocfields.Row{
				{Path: "grant", Type: "1 | 2 | 4 | 8 | number", Summary: "Permission bitmask."},
				{Path: "at", Type: "time", Summary: "When."},
				{Path: "raw", Type: "any", Summary: "Raw."},
				{Path: "kind", Type: `"a" | "b"`, Summary: "Kind."},
				{Path: "doc", Type: "object", Summary: "Doc."},
				{Path: "doc.n", Type: "number", Summary: "N."},
				{Path: "labels", Type: "Record<string, string>", Summary: "Labels."},
				{Path: "byid", Type: "Record<string, object>", Summary: "By id."},
				{Path: "byid.<key>.n", Type: "number", Summary: "N."},
			},
		})
	})

	t.Run("Array root gives a [] row and [].child rows", func(t *testing.T) {
		check(t, testScenario{
			typ:  "Array<Item>",
			tdfs: index(obj("Item", field("id", "string", "Id."))),
			wantRows: []forgedocfields.Row{
				{Path: "[]", Type: "Array<object>"},
				{Path: "[].id", Type: "string", Summary: "Id."},
			},
		})
	})

	t.Run("Self reference stops expanding", func(t *testing.T) {
		check(t, testScenario{
			typ:  "Node",
			tdfs: index(obj("Node", field("id", "string", "Id."), field("children", "Array<Node>", "Children."))),
			wantRows: []forgedocfields.Row{
				{Path: "id", Type: "string", Summary: "Id."},
				{Path: "children", Type: "Array<object>", Summary: "Children."},
			},
		})
	})

	t.Run("Unknown type is a gap", func(t *testing.T) {
		check(t, testScenario{
			typ:  "Root",
			tdfs: index(obj("Root", field("x", "NotInModel", "X."), field("y", "Array<AlsoMissing>", "Y."))),
			wantRows: []forgedocfields.Row{
				{Path: "x", Type: "NotInModel", Summary: "X."},
				{Path: "y", Type: "Array<AlsoMissing>", Summary: "Y."},
			},
			wantGaps: 2,
		})
	})

	t.Run("Empty and placeholder summaries are missing, not gaps", func(t *testing.T) {
		check(t, testScenario{
			typ:  "Root",
			tdfs: index(obj("Root", field("a", "string", ""), field("b", "string", "Missing Summary"))),
			wantRows: []forgedocfields.Row{
				{Path: "a", Type: "string"},
				{Path: "b", Type: "string"},
			},
			wantMissing: []string{"test: a", "test: b"},
		})
	})
}

func TestUnitFlattenModel(t *testing.T) {
	ctx := context.Background()
	schemaParser := forgejsschema.NewSdk()

	t.Run("Relevance fashion FBT input and output", func(t *testing.T) {
		fn := forgesdkfunc.New(schemaParser).ParseInferFunc(ctx, &relevancefashioninferfbt.Func{})
		tdfs := forgesample.IndexTypedefs(&fn.Typedefs)
		var c forgedocfields.Collector

		input := c.Flatten("fbt input", fn.Req.Input.Head.Typ, tdfs)
		require.Contains(t, input, forgedocfields.Row{Path: "dataset", Type: "string", Summary: "Dataset identifier."})

		params := c.Flatten("fbt params", fn.Req.Params.Head.Typ, tdfs)
		require.Contains(t, params, forgedocfields.Row{Path: "skus", Type: "Array<object>", Summary: "Target SKUs to find matches for."})
		require.Contains(t, params, forgedocfields.Row{Path: "skus[].sku_id", Type: "string", Summary: "SKU identifier."})

		output := c.Flatten("fbt output", fn.Resp.Output.Head.Typ, tdfs)
		require.Contains(t, output, forgedocfields.Row{Path: "pre_select.results[].skus[].sku_id", Type: "string", Summary: "SKU identifier."})
		require.Contains(t, output, forgedocfields.Row{Path: "post_select.selected_sku_ids", Type: "Array<string>", Summary: "Selected SKU IDs displayed to the user."})
		require.NoError(t, c.Err())
	})

	t.Run("Dataset list response resolves Grant alias", func(t *testing.T) {
		api := apispecz.New(schemaParser).ParseApi(ctx, &dszapidatasetlist.Api{})
		tdfs := forgesample.IndexTypedefs(&api.Typedefs)
		var c forgedocfields.Collector

		rows := c.Flatten("dataset list resp", api.Resp.Payload.Head.Typ, tdfs)
		require.NotEmpty(t, rows)
		found := false
		for _, r := range rows {
			require.NotContains(t, r.Type, "apiDataset", "internal type name leaked in %s", r.Path)
			if r.Type == "1 | 2 | 4 | 8 | number" {
				found = true
			}
		}
		require.True(t, found, "expected a Grant field")
		require.NoError(t, c.Err())
	})
}
