package cmdcall

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"reflect"
	"strings"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func findApi(id string) (apiz.Api, error) {
	if strings.Contains(id, "/") {
		parts := strings.SplitN(id, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, a := range sdkspecz.Apis() {
			spec := a.ApiSpec()
			if sdkspecz.ApiGroup(spec.Id) == grp {
				if strings.EqualFold(spec.Id, action) ||
					strings.HasSuffix(strings.ToLower(spec.Id), action) ||
					strings.EqualFold(strings.TrimPrefix(strings.TrimPrefix(spec.Id, grp+"-"), "dsz-"), action) {
					return a, nil
				}
			}
		}
	}
	for _, a := range sdkspecz.Apis() {
		if strings.EqualFold(a.ApiSpec().Id, id) {
			return a, nil
		}
	}
	for _, a := range sdkspecz.Apis() {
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

// readJsonOrFile reads inline JSON string, @filepath content, or @- stdin into a map.
func readJsonOrFile(input string) (map[string]any, error) {
	res := make(map[string]any)
	trimmed := strings.TrimSpace(input)
	if trimmed == "" {
		return res, nil
	}
	if trimmed == "@-" {
		content, err := io.ReadAll(os.Stdin)
		if err != nil {
			return nil, fmt.Errorf("failed to read from stdin: %w", err)
		}
		trimmed = string(content)
	} else if strings.HasPrefix(trimmed, "@") {
		content, err := os.ReadFile(strings.TrimPrefix(trimmed, "@"))
		if err != nil {
			return nil, fmt.Errorf("failed to read file %q: %w", strings.TrimPrefix(trimmed, "@"), err)
		}
		trimmed = string(content)
	}
	if err := json.Unmarshal([]byte(trimmed), &res); err != nil {
		return nil, fmt.Errorf("invalid JSON: %w", err)
	}
	return res, nil
}

// mergeAmpersandPairs parses a list of "k=v&x=y" strings and merges into target.
func mergeAmpersandPairs(target map[string]any, items []string) {
	for _, item := range items {
		parts := strings.Split(item, "&")
		for _, p := range parts {
			p = strings.TrimSpace(p)
			if p == "" {
				continue
			}
			kv := strings.SplitN(p, "=", 2)
			if len(kv) == 2 {
				k := strings.TrimSpace(kv[0])
				v := strings.TrimSpace(kv[1])
				target[k] = v
			}
		}
	}
}

// New constructs the 'call' command under 'i6 apis'.
func New(ctx context.Context) *cobra.Command {
	return NewCallCmd(ctx, "")
}

// NewCallCmd constructs the 'call' command optionally pre-bound to a specific API ID.
func NewCallCmd(ctx context.Context, defaultApiId string) *cobra.Command {
	var (
		datasetFlag     string
		paramsFlags     []string
		paramsJsonFlag  string
		queryFlags      []string
		queryJsonFlag   string
		headersFlags    []string
		headersJsonFlag string
		bodyFlag        string
		reqJsonFlag     string
	)

	useStr := "call <api-id>"
	if defaultApiId != "" {
		useStr = "call"
	}

	cmd := &cobra.Command{
		Use:   useStr,
		Short: "Directly invoke a platform RPC endpoint",
		Long: `Dynamically dispatches any registered HTTP API endpoint through the SDK invoker,
automatically resolving target service, path parameters, and authorization tokens.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			apiId := defaultApiId
			if len(args) > 0 {
				apiId = args[0]
			}
			if apiId == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("api id is required"))
			}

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

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			var pathParams map[string]any
			var queryParams map[string]any
			var headersParams map[string]any
			var rawBody string

			if reqJsonFlag != "" {
				if len(paramsFlags) > 0 || paramsJsonFlag != "" || len(queryFlags) > 0 || queryJsonFlag != "" || len(headersFlags) > 0 || headersJsonFlag != "" || bodyFlag != "" {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("--req-json is mutually exclusive with --params, --params-json, --query, --query-json, --headers, --headers-json, and --body"))
				}
				reqMap, err := readJsonOrFile(reqJsonFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid --req-json: %w", err))
				}
				if p, ok := reqMap["params"].(map[string]any); ok {
					pathParams = p
				} else {
					pathParams = make(map[string]any)
				}
				if q, ok := reqMap["query"].(map[string]any); ok {
					queryParams = q
				} else {
					queryParams = make(map[string]any)
				}
				if h, ok := reqMap["headers"].(map[string]any); ok {
					headersParams = h
				} else {
					headersParams = make(map[string]any)
				}
				if b, ok := reqMap["payload"]; ok {
					bBytes, _ := json.Marshal(b)
					rawBody = string(bBytes)
				} else if b, ok := reqMap["body"]; ok {
					bBytes, _ := json.Marshal(b)
					rawBody = string(bBytes)
				} else if _, hasP := reqMap["params"]; !hasP {
					if _, hasQ := reqMap["query"]; !hasQ {
						if _, hasH := reqMap["headers"]; !hasH {
							if len(reqMap) > 0 {
								bBytes, _ := json.Marshal(reqMap)
								rawBody = string(bBytes)
							}
						}
					}
				}
			} else {
				// 1. Build and merge Path Parameters
				var err error
				pathParams, err = readJsonOrFile(paramsJsonFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid --params-json: %w", err))
				}
				mergeAmpersandPairs(pathParams, paramsFlags)

				// 2. Build and merge Query Parameters
				queryParams, err = readJsonOrFile(queryJsonFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid --query-json: %w", err))
				}
				mergeAmpersandPairs(queryParams, queryFlags)

				// 3. Build and merge Request Headers
				headersParams, err = readJsonOrFile(headersJsonFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid --headers-json: %w", err))
				}
				mergeAmpersandPairs(headersParams, headersFlags)

				// 4. Populate Request Body
				rawBody = bodyFlag
			}

			if strings.Contains(spec.Path, "{dataset}") && pathParams["dataset"] == nil {
				ds, err := cliconfig.ResolveDataset(datasetFlag, cfg, c)
				if err != nil {
					return err
				}
				pathParams["dataset"] = ds
			}
			if (strings.Contains(spec.Path, "{userId}") || strings.Contains(spec.Path, "{user_id}")) &&
				pathParams["userId"] == nil && pathParams["user_id"] == nil {
				ut, err := cli.Tokens().GetUserToken(c)
				if err == nil && ut != nil && ut.UserId != "" {
					pathParams["userId"] = ut.UserId
					pathParams["user_id"] = ut.UserId
				}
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

			if len(queryParams) > 0 && refs.QueryParams != nil {
				queryBytes, err := json.Marshal(queryParams)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid query parameters: %w", err))
				}
				if _, err := jsonz.Parse(queryBytes, refs.QueryParams); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to populate query params: %w", err))
				}
			}

			if len(headersParams) > 0 && refs.ReqHeaders != nil {
				headersBytes, err := json.Marshal(headersParams)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid headers: %w", err))
				}
				if _, err := jsonz.Parse(headersBytes, refs.ReqHeaders); err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to populate headers: %w", err))
				}
			}

			if rawBody != "" && refs.ReqBody != nil {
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
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatJSON)
			if err != nil {
				return err
			}

			data := outfmt.Data{
				JSON: respPayload,
			}

			if respPayload == nil {
				statusText := http.StatusText(code)
				if statusText == "" {
					statusText = "OK"
				}
				data.Headers = []string{"Status", "Code"}
				data.Rows = [][]string{{statusText, fmt.Sprintf("%d", code)}}
				resultMap := map[string]any{
					"status": statusText,
					"code":   code,
				}
				if refs.RespHeaders != nil {
					hBytes, _ := jsonz.FormatBytes(refs.RespHeaders)
					if len(hBytes) > 0 && string(hBytes) != "null" {
						var headerMap map[string]any
						if err := json.Unmarshal(hBytes, &headerMap); err == nil {
							for k, v := range headerMap {
								if str, ok := v.(string); ok && str != "" {
									resultMap[k] = v
									data.Headers = append(data.Headers, strings.ToUpper(strings.ReplaceAll(k, "_", " ")))
									data.Rows[0] = append(data.Rows[0], fmt.Sprintf("%v", v))
								}
							}
						}
					}
				}
				data.JSON = resultMap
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

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")
	cmd.Flags().StringArrayVar(&paramsFlags, "params", nil, "Path parameters as 'k=v&x=y' (repeatable)")
	cmd.Flags().StringVar(&paramsJsonFlag, "params-json", "", "Path parameters as JSON string or @filepath")
	cmd.Flags().StringArrayVar(&queryFlags, "query", nil, "Query parameters as 'k=v&x=y' (repeatable)")
	cmd.Flags().StringVar(&queryJsonFlag, "query-json", "", "Query parameters as JSON string or @filepath")
	cmd.Flags().StringArrayVar(&headersFlags, "headers", nil, "Request headers as 'k=v&x=y' (repeatable)")
	cmd.Flags().StringVar(&headersJsonFlag, "headers-json", "", "Request headers as JSON string or @filepath")
	cmd.Flags().StringVar(&bodyFlag, "body", "", "Request payload JSON string or @filepath")
	cmd.Flags().StringVar(&reqJsonFlag, "req-json", "", "Complete composite request JSON string, @filepath, or @- for stdin")

	return cmd
}
