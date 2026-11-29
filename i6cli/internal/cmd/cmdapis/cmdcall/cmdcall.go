package cmdcall

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"reflect"
	"strings"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func findApi(id string) (apiz.Api, error) {
	for _, a := range apicollectionz.Apis() {
		if strings.EqualFold(a.ApiSpec().Id, id) {
			return a, nil
		}
	}
	for _, a := range apicollectionz.Apis() {
		if strings.HasSuffix(strings.ToLower(a.ApiSpec().Id), strings.ToLower(id)) {
			return a, nil
		}
	}
	return nil, fmt.Errorf("api %q not found", id)
}

func cloneApi(template apiz.Api) apiz.Api {
	val := reflect.ValueOf(template)
	if val.Kind() == reflect.Ptr {
		val = val.Elem()
	}
	newVal := reflect.New(val.Type())
	return newVal.Interface().(apiz.Api)
}

func parseKeyValuePairs(input string) map[string]any {
	res := make(map[string]any)
	if strings.TrimSpace(input) == "" {
		return res
	}

	if strings.HasPrefix(strings.TrimSpace(input), "{") {
		_ = json.Unmarshal([]byte(input), &res)
		return res
	}

	parts := strings.Split(input, ",")
	for _, p := range parts {
		kv := strings.SplitN(strings.TrimSpace(p), "=", 2)
		if len(kv) == 2 {
			res[strings.TrimSpace(kv[0])] = strings.TrimSpace(kv[1])
		}
	}
	return res
}

// New constructs the 'call' command under 'i6 apis'.
func New(ctx context.Context) *cobra.Command {
	var (
		datasetFlag string
		paramsFlag  string
		queryFlag   string
		bodyFlag    string
	)

	cmd := &cobra.Command{
		Use:   "call <api-id>",
		Short: "Directly invoke a platform RPC endpoint",
		Long: `Dynamically dispatches any registered HTTP API endpoint through the SDK invoker,
automatically resolving target service, path parameters, and authorization tokens.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			apiId := args[0]
			template, err := findApi(apiId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			api := cloneApi(template)
			spec := api.ApiSpec()
			refs := api.ApiDataRefs()

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			// 1. Populate Path Parameters
			pathParams := parseKeyValuePairs(paramsFlag)
			if strings.Contains(spec.Path, "{dataset}") {
				ds := datasetFlag
				if ds == "" {
					ds, err = cliconfig.ResolveDataset("", cfg, c)
					if err != nil {
						return err
					}
				}
				pathParams["dataset"] = ds
			}
			if len(pathParams) > 0 && refs.PathParams != nil {
				paramBytes, err := json.Marshal(pathParams)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid path parameters: %w", err))
				}
				if _, err := jsonz.Parse(paramBytes, refs.PathParams); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to populate path params: %w", err))
				}
			}

			// 2. Populate Query Parameters
			queryParams := parseKeyValuePairs(queryFlag)
			if len(queryParams) > 0 && refs.QueryParams != nil {
				queryBytes, err := json.Marshal(queryParams)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid query parameters: %w", err))
				}
				if _, err := jsonz.Parse(queryBytes, refs.QueryParams); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to populate query params: %w", err))
				}
			}

			// 3. Populate Request Body
			if bodyFlag != "" && refs.ReqBody != nil {
				rawBody := bodyFlag
				if strings.HasPrefix(rawBody, "@") {
					content, err := os.ReadFile(strings.TrimPrefix(rawBody, "@"))
					if err != nil {
						return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to read body file: %w", err))
					}
					rawBody = string(content)
				}
				if _, err := jsonz.Parse([]byte(rawBody), refs.ReqBody); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to populate request body: %w", err))
				}
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			code, err := cli.Apis().Invoker(c, api)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("api call %q failed: %w", spec.Id, err))
			}

			var respPayload any
			if refs.RespBody != nil {
				rawBytes, err := jsonz.FormatBytes(refs.RespBody)
				if err == nil && len(rawBytes) > 0 {
					_ = json.Unmarshal(rawBytes, &respPayload)
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				JSON: respPayload,
			}

			if respPayload == nil {
				data.Headers = []string{"Status", "Code"}
				data.Rows = [][]string{{"OK", fmt.Sprintf("%d", code)}}
			} else if resMap, ok := respPayload.(map[string]any); ok {
				var propRows [][]string
				for k, v := range resMap {
					propRows = append(propRows, []string{
						strings.ToUpper(strings.ReplaceAll(k, "_", " ")),
						fmt.Sprintf("%v", v),
					})
				}
				data.Headers = []string{"Property", "Value"}
				data.Rows = propRows
			}

			logger.Debug(c, "apis-call-complete", map[string]any{
				"api_id":      spec.Id,
				"status_code": code,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (for APIs with {dataset} in path)")
	cmd.Flags().StringVar(&paramsFlag, "params", "", "Path parameters as key=value,... or JSON")
	cmd.Flags().StringVar(&queryFlag, "query", "", "Query parameters as key=value,... or JSON")
	cmd.Flags().StringVar(&bodyFlag, "body", "", "Request payload JSON string or @filepath")

	return cmd
}
