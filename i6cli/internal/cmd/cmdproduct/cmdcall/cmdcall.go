package cmdcall

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strings"

	"github.com/google/uuid"
	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clifuncs"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/dashfuncz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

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

// New constructs the 'call' command under 'i6 funcs'.
func New(ctx context.Context) *cobra.Command {
	return NewCallCmd(ctx, "")
}

// NewCallCmd constructs the 'call' command optionally pre-bound to a specific function ID.
func NewCallCmd(ctx context.Context, defaultFuncId string) *cobra.Command {
	var (
		datasetFlag        string
		partitionsFlags    []string
		partitionsJsonFlag string
		inputFlag          string
		paramsFlag         string
		reqJsonFlag        string
	)

	useStr := "call <func-id>"
	if defaultFuncId != "" {
		useStr = "call"
	}

	cmd := &cobra.Command{
		Use:           useStr,
		Short:         "Execute a universal SDK function dynamically",
		Long:          `Runs a registered client_query or client_infer function dynamically, dispatching execution to the correct local cached bundles.`,
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			if reqJsonFlag != "" {
				if inputFlag != "" || paramsFlag != "" || len(partitionsFlags) > 0 || partitionsJsonFlag != "" {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("--req-json is mutually exclusive with --input, --params, --partitions, and --partitions-json"))
				}
			}

			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			funcId := defaultFuncId
			if len(args) > 0 {
				funcId = args[0]
			}
			if funcId == "" {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("function id or alias is required (e.g. 'relevance/fashion-fbt', 'relevance/fashion-dash-funnel')"))
			}

			fnTemplate, err := clifuncs.Resolve(funcId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			var targetDataset string
			needsDataset := fnTemplate.Type != "client_auth" && fnTemplate.Id != "tokens-access"
			if needsDataset {
				ds, err := cliconfig.ResolveDataset(datasetFlag, cfg, c)
				if err != nil && reqJsonFlag == "" {
					return err
				}
				targetDataset = ds
			} else if datasetFlag != "" {
				ds, _ := cliconfig.ResolveDataset(datasetFlag, cfg, c)
				targetDataset = ds
			}

			var inputMap map[string]any
			var partitionsMap map[string]any

			if reqJsonFlag != "" {
				if inputFlag != "" || len(partitionsFlags) > 0 || partitionsJsonFlag != "" {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("--req-json is mutually exclusive with --input, --partitions, and --partitions-json"))
				}
				reqMap, err := readJsonOrFile(reqJsonFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid --req-json: %w", err))
				}
				if inp, ok := reqMap["input"].(map[string]any); ok {
					inputMap = inp
				} else {
					inputMap = make(map[string]any)
				}
				if part, ok := reqMap["partitions"].(map[string]any); ok {
					partitionsMap = part
				} else {
					partitionsMap = make(map[string]any)
				}
				if p, ok := reqMap["params"]; ok {
					if inputMap["params"] == nil {
						inputMap["params"] = p
					}
				}
				if _, hasInp := reqMap["input"]; !hasInp {
					if _, hasPart := reqMap["partitions"]; !hasPart {
						if len(reqMap) > 0 {
							inputMap = reqMap
						}
					}
				}
			} else {
				// 1. Build input parameters block
				rawInput := inputFlag

				inputMap = make(map[string]any)
				if rawInput != "" {
					raw := rawInput
					if strings.HasPrefix(raw, "@") {
						content, err := os.ReadFile(strings.TrimPrefix(raw, "@"))
						if err != nil {
							return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to read input file: %w", err))
						}
						raw = string(content)
					}
					var parsed any
					if err := json.Unmarshal([]byte(raw), &parsed); err != nil {
						return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid input JSON: %w", err))
					}
					if m, ok := parsed.(map[string]any); ok {
						for k, v := range m {
							inputMap[k] = v
						}
					} else {
						inputMap["params"] = parsed
					}
				}

				if paramsFlag != "" {
					raw := paramsFlag
					if strings.HasPrefix(raw, "@") {
						content, err := os.ReadFile(strings.TrimPrefix(raw, "@"))
						if err != nil {
							return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to read params file: %w", err))
						}
						raw = string(content)
					}
					var parsed any
					if err := json.Unmarshal([]byte(raw), &parsed); err != nil {
						return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid params JSON: %w", err))
					}
					inputMap["params"] = parsed
				}

				// 2. Build partitions block
				resolvedPartitions, err := clipartitions.Resolve(partitionsFlags, partitionsJsonFlag)
				if err != nil {
					return exitcode.Wrap(exitcode.Usage, err)
				}
				partitionsMap = make(map[string]any, len(resolvedPartitions))
				for k, v := range resolvedPartitions {
					partitionsMap[k] = v
				}
			}

			if (inputMap["dataset"] == nil || inputMap["dataset"] == "") && targetDataset != "" {
				inputMap["dataset"] = targetDataset
			}

			if fnTemplate.Kind == clifuncs.KindInfer {
				paramsObj, _ := inputMap["params"].(map[string]any)
				if paramsObj == nil {
					paramsObj = make(map[string]any)
					inputMap["params"] = paramsObj
				}
				if _, ok := paramsObj["user_id"]; !ok {
					paramsObj["user_id"] = "u-anon-" + uuid.New().String()[:8]
				}
				if _, ok := paramsObj["session_id"]; !ok {
					paramsObj["session_id"] = "s-anon-" + uuid.New().String()[:8]
				}
			}

			// 3. Assemble JSON envelope {"req": {"input": {...}, "params": {...}, "partitions": {...}}}
			envelopeReq := map[string]any{
				"input":      inputMap,
				"partitions": partitionsMap,
			}
			if inputMap["params"] != nil {
				envelopeReq["params"] = inputMap["params"]
			}
			envelope := map[string]any{
				"req": envelopeReq,
			}
			envelopeBytes, err := json.Marshal(envelope)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to marshal request envelope: %w", err))
			}

			// 4. Instantiate typed function and load envelope
			fnInstance := fnTemplate.NewInstance()
			if err := json.Unmarshal(envelopeBytes, fnInstance); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to unmarshal request into function %q: %w", funcId, err))
			}

			cli, err := cliconfig.NewClient(profile, c)
			if err != nil {
				return err
			}

			var code int
			switch fnTemplate.Kind {
			case clifuncs.KindDash:
				dashFn, ok := fnInstance.(dashfuncz.DashFunc)
				if !ok {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("function %q does not implement DashFunc", funcId))
				}
				code, err = cli.Dash().Execute(c, dashFn)
			case clifuncs.KindInfer:
				inferFn, ok := fnInstance.(inferfuncz.InferFunc)
				if !ok {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("function %q does not implement InferFunc", funcId))
				}
				if targetDataset != "" {
					c = sdkspecz.WithDataset(c, targetDataset)
				}
				code, err = cli.Infer().Execute(c, inferFn)
			default:
				return exitcode.Wrap(exitcode.General, fmt.Errorf("unsupported function kind %q", fnTemplate.Kind))
			}

			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("function execution failed: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatJSON)
			if err != nil {
				return err
			}

			// Re-serialize the fully executed function to extract resp.output
			resultBytes, err := json.Marshal(fnInstance)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to serialize execution result: %w", err))
			}

			var fullMap map[string]any
			_ = json.Unmarshal(resultBytes, &fullMap)

			var output any
			if resp, ok := fullMap["resp"].(map[string]any); ok {
				if out, ok := resp["output"]; ok {
					output = out
				}
			}
			if output == nil {
				output = fullMap
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows: [][]string{
					{"Status", "success"},
					{"Result", "Execution completed (use --format json for full output)"},
				},
				JSON: output,
			}

			logger.Debug(c, "funcs-run-complete", map[string]any{
				"dataset": targetDataset,
				"func_id": fnTemplate.Id,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")
	cmd.Flags().StringArrayVar(&partitionsFlags, "partitions", nil, "Partition 'k=v&x=y' pairs (repeatable, or I6_CLI_PARTITIONS)")
	cmd.Flags().StringVar(&partitionsJsonFlag, "partitions-json", "", "Partition key-values as JSON string or @filepath")
	cmd.Flags().StringVar(&inputFlag, "input", "", "Function input JSON string or @filepath")
	cmd.Flags().StringVar(&paramsFlag, "params", "", "Function params JSON string or @filepath")
	cmd.Flags().StringVar(&reqJsonFlag, "req-json", "", "Complete composite request JSON string, @filepath, or @- for stdin")

	return cmd
}
