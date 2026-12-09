package tasks

import (
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execz"
)

// copyFile copies a single file from src to dst.
func copyFile(src, dst string) error {
	data, err := os.ReadFile(src)
	if err != nil {
		return fmt.Errorf("failed to read %s: %w", src, err)
	}
	if err := os.WriteFile(dst, data, 0o644); err != nil {
		return fmt.Errorf("failed to write %s: %w", dst, err)
	}
	return nil
}

// copyDirFiles copies non-directory entries directly within srcDir to destDir.
func copyDirFiles(srcDir, destDir string) error {
	if err := os.MkdirAll(destDir, 0o755); err != nil {
		return fmt.Errorf("failed to create destination dir %s: %w", destDir, err)
	}
	entries, err := os.ReadDir(srcDir)
	if err != nil {
		return fmt.Errorf("failed to read source dir %s: %w", srcDir, err)
	}
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		srcPath := filepath.Join(srcDir, entry.Name())
		destPath := filepath.Join(destDir, entry.Name())
		data, err := os.ReadFile(srcPath)
		if err != nil {
			return fmt.Errorf("failed to read file %s: %w", srcPath, err)
		}
		if err := os.WriteFile(destPath, data, 0o644); err != nil {
			return fmt.Errorf("failed to write file %s: %w", destPath, err)
		}
	}
	return nil
}

// copyDirAll recursively copies all files and subdirectories from src to dst.
func copyDirAll(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, info.Mode())
		}
		return copyFile(path, target)
	})
}

// getGitCommit retrieves the short git commit hash or "unknown".
func getGitCommit(repoDir string) string {
	res := execz.Cmd("git", "rev-parse", "--short", "HEAD").Dir(repoDir).CaptureStdoutOnly().Run()
	if !res.IsSuccess() {
		return "unknown"
	}
	return strings.TrimSpace(res.StdoutString())
}

// sha256Checksum computes the hex-encoded SHA-256 checksum of a file.
func sha256Checksum(filePath string) (string, error) {
	f, err := os.Open(filePath)
	if err != nil {
		return "", fmt.Errorf("failed to open file for sha256 %s: %w", filePath, err)
	}
	defer f.Close()

	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", fmt.Errorf("failed to compute sha256 for %s: %w", filePath, err)
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

// writeBase64 writes the base64-encoded representation of srcPath to destPath.
func writeBase64(srcPath, destPath string) error {
	data, err := os.ReadFile(srcPath)
	if err != nil {
		return fmt.Errorf("failed to read file for base64 %s: %w", srcPath, err)
	}
	encoded := base64.StdEncoding.EncodeToString(data) + "\n"
	if err := os.WriteFile(destPath, []byte(encoded), 0o644); err != nil {
		return fmt.Errorf("failed to write base64 destination %s: %w", destPath, err)
	}
	return nil
}
