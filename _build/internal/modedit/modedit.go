package modedit

import (
	"fmt"
	"os"
	"strings"

	"golang.org/x/mod/modfile"
)

// SetDependencyVersionContent parses go.mod content, updates requirements matching modulePrefix
// to newVersion, and returns the formatted updated content.
func SetDependencyVersionContent(content []byte, modulePrefix, newVersion string) ([]byte, error) {
	if len(content) == 0 {
		return nil, fmt.Errorf("go.mod content cannot be empty")
	}

	prefix := strings.TrimSpace(modulePrefix)
	if prefix == "" {
		return nil, fmt.Errorf("module prefix is required")
	}

	targetVersion := strings.TrimSpace(newVersion)
	if targetVersion == "" {
		return nil, fmt.Errorf("target version is required")
	}

	f, err := modfile.Parse("go.mod", content, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to parse go.mod content: %w", err)
	}

	prefixClean := strings.TrimSuffix(prefix, "/")
	prefixWithSlash := prefixClean + "/"
	matchesPrefix := func(path string) bool {
		return path == prefixClean || strings.HasPrefix(path, prefixWithSlash)
	}

	for _, req := range f.Require {
		if req != nil && matchesPrefix(req.Mod.Path) {
			if err := f.AddRequire(req.Mod.Path, targetVersion); err != nil {
				return nil, fmt.Errorf("failed to set require version for %s: %w", req.Mod.Path, err)
			}
		}
	}

	for _, rep := range f.Replace {
		if rep != nil && rep.New.Version != "" && matchesPrefix(rep.New.Path) {
			if err := f.AddReplace(rep.Old.Path, rep.Old.Version, rep.New.Path, targetVersion); err != nil {
				return nil, fmt.Errorf("failed to set replace version for %s: %w", rep.Old.Path, err)
			}
		}
	}

	formatted, err := f.Format()
	if err != nil {
		return nil, fmt.Errorf("failed to format go.mod content: %w", err)
	}

	return formatted, nil
}

// SetDependencyVersion reads goModPath, updates all dependencies matching modulePrefix to newVersion,
// and atomically writes the updated file back to disk.
func SetDependencyVersion(goModPath, modulePrefix, newVersion string) error {
	data, err := os.ReadFile(goModPath)
	if err != nil {
		return fmt.Errorf("failed to read go.mod at %s: %w", goModPath, err)
	}

	updated, err := SetDependencyVersionContent(data, modulePrefix, newVersion)
	if err != nil {
		return fmt.Errorf("failed to update dependency version in %s: %w", goModPath, err)
	}

	if err := os.WriteFile(goModPath, updated, 0o644); err != nil {
		return fmt.Errorf("failed to write updated go.mod to %s: %w", goModPath, err)
	}

	return nil
}
