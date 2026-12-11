package ghpages

import (
	_ "embed"
	"fmt"
	"html"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

//go:embed landing.html
var defaultLandingHTML string

// FormatSize formats a file size into bytes, KB, or MB.
func FormatSize(sizeBytes int64) string {
	if sizeBytes >= 1024*1024 {
		return fmt.Sprintf("%.1f MB", float64(sizeBytes)/(1024*1024))
	}
	if sizeBytes >= 1024 {
		return fmt.Sprintf("%.1f KB", float64(sizeBytes)/1024)
	}
	return fmt.Sprintf("%d B", sizeBytes)
}

// GetLandingHTML returns the content of landing.html, or embedded default landing page.
func GetLandingHTML(rootDir string) string {
	candidates := []string{
		filepath.Join(rootDir, "landing.html"),
		filepath.Join(rootDir, ".github", "landing.html"),
	}
	for _, c := range candidates {
		data, err := os.ReadFile(c)
		if err == nil && len(data) > 0 {
			return string(data)
		}
	}

	return defaultLandingHTML
}

// GenerateIndexes recursively builds static index.html directory listings under stagingDir/release
// and places the root landing.html at stagingDir/index.html.
func GenerateIndexes(stagingDir, rootDir string) error {
	absStaging, err := filepath.Abs(stagingDir)
	if err != nil {
		return fmt.Errorf("failed to resolve staging dir %s: %w", stagingDir, err)
	}

	releaseDir := filepath.Join(absStaging, "release")
	if _, err := os.Stat(releaseDir); os.IsNotExist(err) {
		// Nothing in release to index yet
		return nil
	}

	// 1. Root landing page
	rootIndex := filepath.Join(absStaging, "index.html")
	if err := os.WriteFile(rootIndex, []byte(GetLandingHTML(rootDir)), 0o644); err != nil {
		return fmt.Errorf("failed to write root landing index at %s: %w", rootIndex, err)
	}

	// 2. Walk release directory and create index.html in every folder
	err = filepath.Walk(releaseDir, func(currentPath string, info os.FileInfo, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if !info.IsDir() {
			return nil
		}

		relFromRelease, relErr := filepath.Rel(releaseDir, currentPath)
		if relErr != nil {
			return fmt.Errorf("failed to determine relative path from release: %w", relErr)
		}
		relFromRelease = filepath.ToSlash(relFromRelease)

		// If this directory is inside sdkdocs/latest or sdkdocs/edge, skip index.html generation
		// because sdkdocs contains its own full documentation website with index.html.
		if relFromRelease == "sdkdocs/latest" || strings.HasPrefix(relFromRelease, "sdkdocs/latest/") ||
			relFromRelease == "sdkdocs/edge" || strings.HasPrefix(relFromRelease, "sdkdocs/edge/") {
			return filepath.SkipDir
		}

		entries, readErr := os.ReadDir(currentPath)
		if readErr != nil {
			return fmt.Errorf("failed to read dir %s: %w", currentPath, readErr)
		}

		relFromStaging, relErr := filepath.Rel(absStaging, currentPath)
		if relErr != nil {
			return fmt.Errorf("failed to determine relative path from staging: %w", relErr)
		}
		relFromStaging = filepath.ToSlash(relFromStaging)

		parts := strings.Split(strings.Trim(relFromStaging, "/"), "/")
		totalParts := len(parts)

		// Breadcrumbs navigation
		breadcrumbs := []string{fmt.Sprintf(`<a href="%s">/</a>`, strings.Repeat("../", totalParts))}
		for i, part := range parts {
			up := totalParts - 1 - i
			if up == 0 {
				breadcrumbs = append(breadcrumbs, fmt.Sprintf("<span>%s</span>", html.EscapeString(part)))
			} else {
				breadcrumbs = append(breadcrumbs, fmt.Sprintf(`<a href="%s">%s</a>`, strings.Repeat("../", up), html.EscapeString(part)))
			}
		}
		bcHTML := strings.Join(breadcrumbs, " / ") + " /"

		// Collect visible subdirs and files
		var subdirs []string
		var files []os.DirEntry
		for _, e := range entries {
			name := e.Name()
			if strings.HasPrefix(name, ".") || name == "index.html" {
				continue
			}
			if e.IsDir() {
				subdirs = append(subdirs, name)
			} else {
				files = append(files, e)
			}
		}
		sort.Strings(subdirs)
		sort.Slice(files, func(i, j int) bool {
			return files[i].Name() < files[j].Name()
		})

		var rows []string
		if currentPath != releaseDir {
			rows = append(rows, `<tr><td>📁 <a href="../">../</a></td><td>-</td></tr>`)
		}
		for _, d := range subdirs {
			rows = append(rows, fmt.Sprintf(`<tr><td>📁 <a href="%s/">%s/</a></td><td>-</td></tr>`, html.EscapeString(d), html.EscapeString(d)))
		}
		for _, f := range files {
			fi, fErr := f.Info()
			sizeStr := "-"
			if fErr == nil {
				sizeStr = FormatSize(fi.Size())
			}
			rows = append(rows, fmt.Sprintf(`<tr><td>📄 <a href="%s">%s</a></td><td>%s</td></tr>`, html.EscapeString(f.Name()), html.EscapeString(f.Name()), sizeStr))
		}

		pageHTML := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Index of /%s/</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, monospace;
      padding: 24px;
      max-width: 900px;
      margin: 0 auto;
      background: #fafafa;
      color: #24292f;
    }
    h1 {
      font-size: 1.25rem;
      border-bottom: 1px solid #d0d7de;
      padding-bottom: 8px;
      margin-bottom: 16px;
    }
    a { color: #0969da; text-decoration: none; }
    a:hover { text-decoration: underline; }
    table { width: 100%%; border-collapse: collapse; font-size: 14px; }
    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #eaeef2; }
    th { background: #f6f8fa; }
    td:last-child { text-align: right; color: #57606a; }
  </style>
</head>
<body>
  <h1>%s</h1>
  <table>
    <thead>
      <tr><th>Name</th><th style="text-align: right;">Size</th></tr>
    </thead>
    <tbody>
%s
    </tbody>
  </table>
</body>
</html>
`, html.EscapeString(relFromStaging), bcHTML, strings.Join(rows, "\n"))

		indexPath := filepath.Join(currentPath, "index.html")
		if err := os.WriteFile(indexPath, []byte(pageHTML), 0o644); err != nil {
			return fmt.Errorf("failed to write index.html at %s: %w", indexPath, err)
		}

		return nil
	})

	if err != nil {
		return fmt.Errorf("failed walking release directory: %w", err)
	}

	return nil
}
