package dash

import (
	"fmt"
	"sort"
	"strings"
)

// PartitionPath builds a canonical hive partition path (e.g. k1=v1/k2=v2) from a partitions map.
func PartitionPath(partitions map[string]string) string {
	if len(partitions) == 0 {
		return ""
	}
	keys := make([]string, 0, len(partitions))
	for k := range partitions {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	parts := make([]string, len(keys))
	for i, k := range keys {
		parts[i] = fmt.Sprintf("%s=%s", k, partitions[k])
	}
	return strings.Join(parts, "/")
}

// PartitionsKey builds a deterministic cache partition key from a partitions map.
func PartitionsKey(partitions map[string]string) string {
	if len(partitions) == 0 {
		return "default"
	}
	keys := make([]string, 0, len(partitions))
	for k := range partitions {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	parts := make([]string, len(keys))
	for i, k := range keys {
		parts[i] = fmt.Sprintf("%s_%s", k, partitions[k])
	}
	return strings.Join(parts, "-")
}
