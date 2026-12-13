package comps

import (
	"fmt"
	"os"
	"path/filepath"
)

// Comp defines a monorepo component and its direct internal dependencies.
type Comp struct {
	Name string
	Deps []string
}

// registry defines all 15 components in topological dependency order.
var registry = []Comp{
	{Name: "versionz"},
	{Name: "sdkcorez", Deps: []string{"versionz"}},
	{Name: "apiuserz", Deps: []string{"sdkcorez", "versionz"}},
	{Name: "apidatasetz", Deps: []string{"sdkcorez", "versionz"}},
	{Name: "apiingestz", Deps: []string{"sdkcorez", "versionz"}},
	{Name: "apipipez", Deps: []string{"sdkcorez", "versionz"}},
	{Name: "apitfz", Deps: []string{"sdkcorez", "versionz"}},
	{Name: "sdkspecz", Deps: []string{"apidatasetz", "apiingestz", "apipipez", "apitfz", "apiuserz", "sdkcorez", "versionz"}},
	{Name: "forgez", Deps: []string{"sdkspecz", "apidatasetz", "apiuserz", "sdkcorez", "versionz"}},
	{Name: "sdkgo", Deps: []string{"sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apitfz", "apiuserz", "versionz"}},
	{Name: "sdkgov2", Deps: []string{"sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apitfz", "apiuserz", "versionz"}},
	{Name: "i6cli", Deps: []string{"sdkgov2", "sdkgo", "forgez", "sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apipipez", "apitfz", "apiuserz", "versionz"}},
	{Name: "sdkweb", Deps: []string{"forgez", "sdkspecz", "versionz"}},
	{Name: "sdkpy", Deps: []string{"forgez", "sdkspecz", "versionz"}},
	{Name: "sdkdocs", Deps: []string{"forgez", "versionz"}},
}

// All returns a copy of all registered components.
func All() []Comp {
	result := make([]Comp, len(registry))
	copy(result, registry)
	return result
}

// Names returns the names of all registered components in order.
func Names() []string {
	names := make([]string, len(registry))
	for i, c := range registry {
		names[i] = c.Name
	}
	return names
}

// Find looks up a component by name.
func Find(name string) (Comp, bool) {
	for _, c := range registry {
		if c.Name == name {
			return c, true
		}
	}
	return Comp{}, false
}

// MustFind returns a component by name or panics if not found.
func MustFind(name string) Comp {
	c, ok := Find(name)
	if !ok {
		panic(fmt.Errorf("component not found: %s", name))
	}
	return c
}

// HasTestScript returns true if the component directory contains a cmd_unit_test.sh script.
func HasTestScript(repoDir, compName string) bool {
	if repoDir == "" {
		repoDir = "."
	}
	scriptPath := filepath.Join(repoDir, compName, "cmd_unit_test.sh")
	info, err := os.Stat(scriptPath)
	return err == nil && !info.IsDir()
}

// HasBundle returns true if the component builds standalone distributable release artifacts.
func HasBundle(compName string) bool {
	switch compName {
	case "sdkpy", "sdkweb", "i6cli", "sdkdocs":
		return true
	default:
		return false
	}
}

// HasWebTest returns true if the component has browser-based TestWeb tests.
func HasWebTest(compName string) bool {
	switch compName {
	case "sdkweb", "sdkdocs":
		return true
	default:
		return false
	}
}

// ValidateGraph verifies that a list of components forms a valid DAG with no cycles
// and no missing dependencies.
func ValidateGraph(comps []Comp) error {
	compMap := make(map[string]Comp, len(comps))
	for _, c := range comps {
		if _, exists := compMap[c.Name]; exists {
			return fmt.Errorf("duplicate component name: %s", c.Name)
		}
		compMap[c.Name] = c
	}

	for _, c := range comps {
		for _, dep := range c.Deps {
			if _, exists := compMap[dep]; !exists {
				return fmt.Errorf("component %q has unknown dependency %q", c.Name, dep)
			}
		}
	}

	// Cycle detection using DFS state: 0 = unvisited, 1 = visiting, 2 = visited
	visited := make(map[string]int, len(comps))
	var visit func(name string) error
	visit = func(name string) error {
		state := visited[name]
		if state == 1 {
			return fmt.Errorf("dependency cycle detected at component %q", name)
		}
		if state == 2 {
			return nil
		}

		visited[name] = 1
		for _, dep := range compMap[name].Deps {
			if err := visit(dep); err != nil {
				return err
			}
		}
		visited[name] = 2
		return nil
	}

	for _, c := range comps {
		if visited[c.Name] == 0 {
			if err := visit(c.Name); err != nil {
				return err
			}
		}
	}

	return nil
}

// ValidateDirs verifies that every registered component has a directory on disk with a go.mod file.
func ValidateDirs(repoDir string, comps []Comp) error {
	if repoDir == "" {
		repoDir = "."
	}
	for _, c := range comps {
		compDir := filepath.Join(repoDir, c.Name)
		info, err := os.Stat(compDir)
		if err != nil || !info.IsDir() {
			return fmt.Errorf("component directory missing for %s at %s: %w", c.Name, compDir, err)
		}
		goMod := filepath.Join(compDir, "go.mod")
		if _, err := os.Stat(goMod); err != nil {
			return fmt.Errorf("go.mod missing for component %s at %s: %w", c.Name, goMod, err)
		}
	}
	return nil
}
