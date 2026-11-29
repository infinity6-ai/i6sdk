package clipartitions

import (
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

// Resolve merges partitions from:
// 1. partitionsJson: inline JSON or @filepath
// 2. partitionsFlags: repeated "k=v&x=y" strings
// 3. Fallback: I6_CLI_PARTITIONS env var ("k=v&x=y")
func Resolve(partitionsFlags []string, partitionsJson string) (map[string]string, error) {
	result := make(map[string]string)

	// 1. Base from JSON if provided
	if trimmed := strings.TrimSpace(partitionsJson); trimmed != "" {
		if strings.HasPrefix(trimmed, "@") {
			content, err := os.ReadFile(strings.TrimPrefix(trimmed, "@"))
			if err != nil {
				return nil, fmt.Errorf("failed to read partitions file %q: %w", strings.TrimPrefix(trimmed, "@"), err)
			}
			trimmed = string(content)
		}
		var jsonMap map[string]any
		if err := json.Unmarshal([]byte(trimmed), &jsonMap); err != nil {
			return nil, fmt.Errorf("invalid --partitions-json: %w", err)
		}
		for k, v := range jsonMap {
			result[k] = fmt.Sprintf("%v", v)
		}
	}

	// 2. Overrides from repeated flags
	for _, flagVal := range partitionsFlags {
		mergeString(result, flagVal)
	}

	// 3. Fallback to I6_CLI_PARTITIONS if empty
	if len(result) == 0 {
		if envVal := strings.TrimSpace(os.Getenv("I6_CLI_PARTITIONS")); envVal != "" {
			mergeString(result, envVal)
		}
	}

	return result, nil
}

func mergeString(target map[string]string, input string) {
	parts := strings.Split(input, "&")
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p == "" {
			continue
		}
		kv := strings.SplitN(p, "=", 2)
		if len(kv) == 2 {
			k := strings.TrimSpace(kv[0])
			v := strings.TrimSpace(kv[1])
			if k != "" {
				target[k] = v
			}
		}
	}
}
