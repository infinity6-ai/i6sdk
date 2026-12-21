package clicallback

import (
	"context"
	"encoding/json"
	"fmt"
	"os"

	"github.com/infinity6-ai/execllel/execz"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
)

// Run executes cmdArgs passing input file and output file as the final two arguments:
// [cmd] [cmdArgs[1:]...] <input-file> <output-file>
// It serializes inputData to <input-file>, executes the process, and unmarshals <output-file> into outputTarget.
func Run(ctx context.Context, cmdArgs []string, inputData any, outputTarget any) error {
	if len(cmdArgs) == 0 {
		return fmt.Errorf("callback command cannot be empty")
	}

	inTmp, err := os.CreateTemp("", "i6infer-in-*.json")
	if err != nil {
		return fmt.Errorf("failed to create input temp file: %w", err)
	}
	defer os.Remove(inTmp.Name())

	outTmp, err := os.CreateTemp("", "i6infer-out-*.json")
	if err != nil {
		return fmt.Errorf("failed to create output temp file: %w", err)
	}
	defer os.Remove(outTmp.Name())

	inputBytes, err := json.MarshalIndent(inputData, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal callback input data: %w", err)
	}
	if err := os.WriteFile(inTmp.Name(), inputBytes, 0o600); err != nil {
		return fmt.Errorf("failed to write callback input file: %w", err)
	}

	args := append(append([]string{}, cmdArgs[1:]...), inTmp.Name(), outTmp.Name())
	res := execz.Cmd(cmdArgs[0], args...).Capture().Exec(ctx)
	if !res.IsSuccess() {
		errMsg := res.StderrString()
		if errMsg == "" && res.Err != nil {
			errMsg = res.Err.Error()
		}
		return fmt.Errorf("callback command %q failed with exit code %d: %s", cmdArgs[0], res.Status, errMsg)
	}

	outBytes, err := os.ReadFile(outTmp.Name())
	if err != nil {
		return fmt.Errorf("failed to read callback output file: %w", err)
	}

	if len(outBytes) > 0 && outputTarget != nil {
		if err := json.Unmarshal(outBytes, outputTarget); err != nil {
			return fmt.Errorf("failed to parse callback output JSON: %w", err)
		}
	}

	return nil
}

// MakeInferCallback creates an infer.InferCallback that delegates execution to the external command.
func MakeInferCallback(cmdArgs []string, onComplete ...func(postSelect map[string]any)) infer.InferCallback {
	return func(ctx context.Context, params, preSelect, postSelect any) error {
		input := map[string]any{
			"params":     params,
			"pre_select": preSelect,
		}
		var rawMap map[string]any
		if err := Run(ctx, cmdArgs, input, &rawMap); err != nil {
			return err
		}
		rawBytes, err := json.Marshal(rawMap)
		if err != nil {
			return fmt.Errorf("failed to serialize callback output: %w", err)
		}
		if err := json.Unmarshal(rawBytes, postSelect); err != nil {
			return fmt.Errorf("failed to unmarshal callback output into post_select: %w", err)
		}
		for _, cb := range onComplete {
			if cb != nil {
				cb(rawMap)
			}
		}
		return nil
	}
}
