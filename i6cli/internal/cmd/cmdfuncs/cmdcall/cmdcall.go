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
	"github.com/infinity6-ai/i6sdk/i6cli/internal/clipartitions"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

func resolveFuncId(query string) (sdkfuncz.Func, error) {
	funcs := sdkspecz.Funcs()
	if strings.Contains(query, "/") {
		parts := strings.SplitN(query, "/", 2)
		grp, action := strings.ToLower(parts[0]), strings.ToLower(parts[1])
		for _, fn := range funcs {
			id := fn.SdkFuncSpec().Id
			if sdkspecz.FuncGroup(id) == grp {
				cleanAction := strings.TrimPrefix(strings.TrimPrefix(id, "product-"), grp+"-")
				if strings.EqualFold(id, action) ||
					strings.EqualFold(cleanAction, action) ||
					strings.HasSuffix(strings.ToLower(id), action) {
					return fn, nil
				}
			}
		}
	}
	for _, fn := range funcs {
		if fn.SdkFuncSpec().Id == query {
			return fn, nil
		}
	}
	var matches []sdkfuncz.Func
	for _, fn := range funcs {
		if strings.HasSuffix(fn.SdkFuncSpec().Id, query) {
			matches = append(matches, fn)
		}
	}
	if len(matches) == 1 {
		return matches[0], nil
	}
	if len(matches) > 1 {
		var ids []string
		for _, m := range matches {
			ids = append(ids, m.SdkFuncSpec().Id)
		}
		return nil, fmt.Errorf("ambiguous function alias %q, matches: %s", query, strings.Join(ids, ", "))
	}
	return nil, fmt.Errorf("function %q not found", query)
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
				if inputFlag != "" || len(partitionsFlags) > 0 || partitionsJsonFlag != "" {
					return exitcode.Wrap(exitcode.Usage, fmt.Errorf("--req-json is mutually exclusive with --input, --partitions, and --partitions-json"))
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
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("function id or alias is required (e.g. 'relevance/fashion-fbt', 'infer/run')"))
			}

			fnTemplate, err := resolveFuncId(funcId)
			if err != nil {
				return exitcode.Wrap(exitcode.NotFound, err)
			}

			profile, _ := cmd.Flags().GetString("profile")
			cfg, err := cliconfig.ResolveConfig(profile, c)
			if err != nil {
				return err
			}

			var targetDataset string
			needsDataset := fnTemplate.SdkFuncSpec().Typ != sdkfuncz.TypClientAuth && fnTemplate.SdkFuncSpec().Id != "tokens-access"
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

			if fnTemplate.SdkFuncSpec().Typ == sdkfuncz.TypClientInfer {
				if _, ok := inputMap["user_id"]; !ok {
					inputMap["user_id"] = "u-anon-" + uuid.New().String()[:8]
				}
				if _, ok := inputMap["session_id"]; !ok {
					inputMap["session_id"] = "s-anon-" + uuid.New().String()[:8]
				}
			}

			// 3. Assemble JSON envelope {"req": {"input": {...}, "partitions": {...}}}
			envelope := map[string]any{
				"req": map[string]any{
					"input":      inputMap,
					"partitions": partitionsMap,
				},
			}
			envelopeBytes, err := json.Marshal(envelope)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to marshal request envelope: %w", err))
			}

			// 4. Instantiate typed function and load envelope
			fnType := fmt.Sprintf("%T", fnTemplate)
			_ = fnType // just to see types if debugging needed
			// Let's rely on JSON unmarshal against the empty template, but since it's an interface,
			// we need to get a new instance of the concrete type!
			// Actually, sdkspecz.SdkFunc returns a new instance every time in List().
			// Wait, List() returns new instances! So fnTemplate is already a fresh pointer!
			fn := fnTemplate
			if err := json.Unmarshal(envelopeBytes, fn); err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("failed to unmarshal request into function %q: %w", funcId, err))
			}

			cli, err := cliconfig.NewLegacyClient(profile, c)
			if err != nil {
				return err
			}

			if cli.Funcs() == nil || cli.Funcs().Invoker == nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("sdk func invoker is not configured in client"))
			}

			code, err := cli.Funcs().Invoker(c, fn)
			if err != nil {
				return exitcode.Wrap(exitcode.FromHttpStatus(code), fmt.Errorf("function execution failed: %w", err))
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatJSON)
			if err != nil {
				return err
			}

			// Re-serialize the fully executed function to extract resp.output
			resultBytes, err := json.Marshal(fn)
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
				"func_id": fn.SdkFuncSpec().Id,
			})

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetFlag, "dataset", "", "Target dataset identifier (or default_dataset)")
	cmd.Flags().StringArrayVar(&partitionsFlags, "partitions", nil, "Partition 'k=v&x=y' pairs (repeatable, or I6_CLI_PARTITIONS)")
	cmd.Flags().StringVar(&partitionsJsonFlag, "partitions-json", "", "Partition key-values as JSON string or @filepath")
	cmd.Flags().StringVar(&inputFlag, "input", "", "Function input JSON string or @filepath")
	cmd.Flags().StringVar(&reqJsonFlag, "req-json", "", "Complete composite request JSON string, @filepath, or @- for stdin")

	return cmd
}
