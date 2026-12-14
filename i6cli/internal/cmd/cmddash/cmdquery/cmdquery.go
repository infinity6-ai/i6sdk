package cmdquery

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkgov2/dash"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// KnownQueryAliases maps short user-friendly names to canonical query IDs.
var KnownQueryAliases = map[string]string{
	"attached-revenue":                      "relevance-fashion-dash-attached-revenue",
	"coverage":                              "relevance-fashion-dash-coverage",
	"display-metrics-status":                "relevance-fashion-dash-display-metrics-status",
	"funnel":                                "relevance-fashion-dash-funnel",
	"impacted-metrics-by-showcase-category": "relevance-fashion-dash-impacted-metrics-by-showcase-category",
	"impacted-metrics-by-sku":               "relevance-fashion-dash-impacted-metrics-by-sku",
	"list-showcase-categories":              "relevance-fashion-dash-list-showcase-categories",
}

// CanonicalQueryName resolves a query alias or returns the normalized name.
func CanonicalQueryName(name string) string {
	lower := strings.ToLower(strings.TrimSpace(name))
	if canonical, ok := KnownQueryAliases[lower]; ok {
		return canonical
	}
	if !strings.HasPrefix(lower, "relevance-fashion-dash-") {
		candidate := "relevance-fashion-dash-" + lower
		for _, v := range KnownQueryAliases {
			if v == candidate {
				return candidate
			}
		}
	}
	return lower
}

// New constructs the 'query' command under 'i6 dash'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag        string
		partitionsFlags    []string
		partitionsJsonFlag string
		paramsFlag         string
		minMonthFlag       string
		maxMonthFlag       string
		tableFlag          string
	)

	cmd := &cobra.Command{
		Use:   "query <query-name>",
		Short: "Execute an analytical named query against the cached SQLite database",
		Long: `Downloads and caches the analytical SQLite database for the dataset/store and
executes pre-aggregated analytical named queries (e.g. funnel, coverage, display-metrics-status).`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			rawQueryName := args[0]
			queryName := CanonicalQueryName(rawQueryName)
			cleanQuery := strings.TrimPrefix(queryName, "product-")

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			targetDataset, err := cliconfig.ResolveDataset(datasetFlag, cfg, c)
			if err != nil {
				return err
			}

			partitionsMap, err := clipartitions.Resolve(partitionsFlags, partitionsJsonFlag)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, err)
			}

			var queryParams any
			if paramsFlag != "" {
				rawParams := paramsFlag
				if strings.HasPrefix(rawParams, "@") {
					content, err := os.ReadFile(strings.TrimPrefix(rawParams, "@"))
					if err != nil {
						return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to read params file: %w", err))
					}
					rawParams = string(content)
				}
				var parsed any
				if err := json.Unmarshal([]byte(rawParams), &parsed); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid params JSON: %w", err))
				}
				queryParams = parsed
			} else if minMonthFlag != "" || maxMonthFlag != "" {
				m := make(map[string]string)
				if minMonthFlag != "" {
					m["min_year_month"] = minMonthFlag
				}
				if maxMonthFlag != "" {
					m["max_year_month"] = maxMonthFlag
				}
				queryParams = m
			}
			if queryParams == nil {
				queryParams = map[string]any{}
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			resolvedTable := tableFlag
			if resolvedTable == "" {
				for _, fn := range sdkspecz.AllDashFuncs() {
					if fn.DashSpec().Id == queryName || fn.DashSpec().Id == cleanQuery {
						resolvedTable = fn.DashSpec().Table
						break
					}
				}
			}
			if resolvedTable == "" {
				for _, fn := range sdkspecz.Funcs() {
					if fn.SdkFuncSpec().Id == queryName || fn.SdkFuncSpec().Id == cleanQuery {
						resolvedTable = fn.SdkFuncSpec().Table
						break
					}
				}
			}
			if resolvedTable == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("table is required for query %q; specify --table", queryName))
			}

			opts := dash.RunOptions{
				Dataset:    targetDataset,
				DashName:   queryName,
				Table:      resolvedTable,
				Partitions: partitionsMap,
				Params:     queryParams,
			}

			rawBytes, err := cli.Dash().Run(c, opts)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("dash query %q failed: %w", queryName, err))
			}

			if len(rawBytes) == 0 {
				rawBytes = []byte("{}")
			}

			var parsedResult any
			if err := json.Unmarshal(rawBytes, &parsedResult); err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to parse query JSON output: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := formatQueryResult(parsedResult, rawBytes)

			logger.Debug(c, "dash-query-complete", map[string]any{
				"dataset":    targetDataset,
				"query_name": queryName,
				"bytes":      len(rawBytes),
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")
	cmd.Flags().StringVar(&tableFlag, "table", "", "Target table in data lake (default: results.relevance-fashion-store-dash)")
	cmd.Flags().StringArrayVar(&partitionsFlags, "partitions", nil, "Partition 'k=v&x=y' pairs (repeatable, or I6_CLI_PARTITIONS)")
	cmd.Flags().StringVar(&partitionsJsonFlag, "partitions-json", "", "Partition key-values as JSON string or @filepath")
	cmd.Flags().StringVar(&paramsFlag, "params", "", "Query parameters JSON string or @filepath")
	cmd.Flags().StringVar(&minMonthFlag, "min-month", "", "First year-month of period (e.g. 2026-07)")
	cmd.Flags().StringVar(&maxMonthFlag, "max-month", "", "Last year-month of period (e.g. 2026-11)")

	return cmd
}

func formatQueryResult(parsedResult any, rawBytes []byte) outfmt.Data {
	data := outfmt.Data{
		Raw:  string(rawBytes),
		JSON: parsedResult,
	}

	resMap, isMap := parsedResult.(map[string]any)
	if !isMap {
		data.Headers = []string{"Result"}
		data.Rows = [][]string{{fmt.Sprintf("%v", parsedResult)}}
		return data
	}

	var rowsSlice []any
	if r, ok := resMap["rows"].([]any); ok {
		rowsSlice = r
	} else if r, ok := resMap["results"].(map[string]any); ok {
		if rs, ok := r["rows"].([]any); ok {
			rowsSlice = rs
		}
	}

	if len(rowsSlice) > 0 {
		seenCols := make(map[string]bool)
		var headers []string
		for _, elem := range rowsSlice {
			if rowMap, ok := elem.(map[string]any); ok {
				var rowKeys []string
				for k := range rowMap {
					rowKeys = append(rowKeys, k)
				}
				sort.Strings(rowKeys)
				for _, k := range rowKeys {
					if !seenCols[k] {
						seenCols[k] = true
						headers = append(headers, k)
					}
				}
			}
		}

		var tableRows [][]string
		var quietIds []string
		for _, elem := range rowsSlice {
			if rowMap, ok := elem.(map[string]any); ok {
				row := make([]string, len(headers))
				for i, h := range headers {
					val := rowMap[h]
					if val == nil {
						row[i] = "-"
					} else {
						row[i] = fmt.Sprintf("%v", val)
					}
				}
				tableRows = append(tableRows, row)
				if len(row) > 0 {
					quietIds = append(quietIds, row[0])
				}
			}
		}

		displayHeaders := make([]string, len(headers))
		for i, h := range headers {
			displayHeaders[i] = strings.ToUpper(strings.ReplaceAll(h, "_", " "))
		}

		data.Headers = displayHeaders
		data.Rows = tableRows
		data.QuietId = quietIds
		return data
	}

	var propRows [][]string
	var keys []string
	for k := range resMap {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		propRows = append(propRows, []string{
			strings.ToUpper(strings.ReplaceAll(k, "_", " ")),
			fmt.Sprintf("%v", resMap[k]),
		})
	}
	data.Headers = []string{"Property", "Value"}
	data.Rows = propRows
	return data
}
