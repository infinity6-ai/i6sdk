package ghpages

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"github.com/infinity6-ai/execllel/execz"
)

// Options holds parameters for publishing releases to the orphaned gh-pages branch.
type Options struct {
	RootDir   string
	DistDir   string
	RemoteURL string
	Version   string
	Channels  []string
	DryRun    bool
}

// CopyDir recursively copies a directory from src to dst.
func CopyDir(src, dst string) error {
	srcInfo, err := os.Stat(src)
	if err != nil {
		return fmt.Errorf("failed to stat source dir %s: %w", src, err)
	}

	if err := os.MkdirAll(dst, srcInfo.Mode()); err != nil {
		return fmt.Errorf("failed to create destination dir %s: %w", dst, err)
	}

	entries, err := os.ReadDir(src)
	if err != nil {
		return fmt.Errorf("failed to read source dir %s: %w", src, err)
	}

	for _, entry := range entries {
		srcPath := filepath.Join(src, entry.Name())
		dstPath := filepath.Join(dst, entry.Name())

		if entry.IsDir() {
			if err := CopyDir(srcPath, dstPath); err != nil {
				return err
			}
		} else {
			if err := CopyFile(srcPath, dstPath); err != nil {
				return err
			}
		}
	}
	return nil
}

// CopyFile copies a single file from src to dst.
func CopyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return fmt.Errorf("failed to open source file %s: %w", src, err)
	}
	defer in.Close()

	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return fmt.Errorf("failed to create parent dir for %s: %w", dst, err)
	}

	out, err := os.Create(dst)
	if err != nil {
		return fmt.Errorf("failed to create destination file %s: %w", dst, err)
	}
	defer out.Close()

	if _, err := io.Copy(out, in); err != nil {
		return fmt.Errorf("failed to copy data from %s to %s: %w", src, dst, err)
	}
	return nil
}

// Publish stages dist artifacts, generates directory indexes, and pushes updates to the gh-pages branch.
func Publish(opts Options) error {
	if opts.RootDir == "" {
		cwd, err := os.Getwd()
		if err != nil {
			return fmt.Errorf("failed to get current working directory: %w", err)
		}
		opts.RootDir = cwd
	}
	if opts.DistDir == "" {
		opts.DistDir = filepath.Join(opts.RootDir, "dist")
	}

	remoteURL := opts.RemoteURL
	if remoteURL == "" {
		res := execz.Cmd("git", "-C", opts.RootDir, "config", "--get", "remote.origin.url").CaptureStdoutOnly().Run()
		if res.IsSuccess() {
			remoteURL = strings.TrimSpace(res.StdoutString())
		}
	}
	if remoteURL == "" {
		return fmt.Errorf("no git remote.origin.url configured in repository at %s", opts.RootDir)
	}

	userName := "i6sdk-release"
	if res := execz.Cmd("git", "-C", opts.RootDir, "config", "user.name").CaptureStdoutOnly().Run(); res.IsSuccess() && len(strings.TrimSpace(res.StdoutString())) > 0 {
		userName = strings.TrimSpace(res.StdoutString())
	}

	userEmail := "release@infinity6.ai"
	if res := execz.Cmd("git", "-C", opts.RootDir, "config", "user.email").CaptureStdoutOnly().Run(); res.IsSuccess() && len(strings.TrimSpace(res.StdoutString())) > 0 {
		userEmail = strings.TrimSpace(res.StdoutString())
	}

	tmpDir, err := os.MkdirTemp("", "i6sdk-ghpages-*")
	if err != nil {
		return fmt.Errorf("failed to create temporary staging directory: %w", err)
	}
	defer os.RemoveAll(tmpDir)

	runGit := func(args ...string) error {
		res := execz.Cmd("git", args...).Dir(tmpDir).Env("GIT_SSH_COMMAND", "ssh").Capture().Run()
		if !res.IsSuccess() {
			return fmt.Errorf("git %s failed: %w (output: %s)", strings.Join(args, " "), res.Err, res.StdoutString()+" "+res.StderrString())
		}
		return nil
	}

	runGitStdout := func(args ...string) (string, error) {
		res := execz.Cmd("git", args...).Dir(tmpDir).Env("GIT_SSH_COMMAND", "ssh").Capture().Run()
		if !res.IsSuccess() {
			return "", fmt.Errorf("git %s failed: %w (output: %s)", strings.Join(args, " "), res.Err, res.StdoutString()+" "+res.StderrString())
		}
		return strings.TrimSpace(res.StdoutString()), nil
	}

	if err := runGit("init", "-q"); err != nil {
		return err
	}
	if err := runGit("config", "user.name", userName); err != nil {
		return err
	}
	if err := runGit("config", "user.email", userEmail); err != nil {
		return err
	}
	if err := runGit("remote", "add", "origin", remoteURL); err != nil {
		return err
	}

	fetchErr := runGit("fetch", "--depth", "1", "origin", "gh-pages:refs/heads/gh-pages")
	if fetchErr == nil {
		if err := runGit("checkout", "-q", "gh-pages"); err != nil {
			return err
		}
	} else {
		if err := runGit("checkout", "-q", "--orphan", "gh-pages"); err != nil {
			return err
		}
	}

	// 1. Write CNAME and .nojekyll
	cnamePath := filepath.Join(tmpDir, "CNAME")
	if err := os.WriteFile(cnamePath, []byte("sdk.lp.infinity6.ai\n"), 0o644); err != nil {
		return fmt.Errorf("failed to write CNAME: %w", err)
	}
	noJekyllPath := filepath.Join(tmpDir, ".nojekyll")
	if err := os.WriteFile(noJekyllPath, []byte(""), 0o644); err != nil {
		return fmt.Errorf("failed to write .nojekyll: %w", err)
	}

	// 2. Copy install.sh to root if available
	installCandidates := []string{
		filepath.Join(opts.RootDir, "i6cli", "install.sh"),
		filepath.Join(opts.RootDir, "install.sh"),
	}
	for _, ic := range installCandidates {
		if _, err := os.Stat(ic); err == nil {
			if err := CopyFile(ic, filepath.Join(tmpDir, "install.sh")); err != nil {
				return fmt.Errorf("failed copying install.sh to gh-pages: %w", err)
			}
			break
		}
	}

	// 3. Stage distribution artifacts into release/
	if _, err := os.Stat(opts.DistDir); err == nil {
		targetReleaseDir := filepath.Join(tmpDir, "release")

		// Purge i6 and sdkpy from gh-pages (only sdkweb and sdkdocs are served via gh-pages CDN)
		if err := os.RemoveAll(filepath.Join(targetReleaseDir, "i6")); err != nil && !os.IsNotExist(err) {
			return fmt.Errorf("failed purging release/i6: %w", err)
		}
		if err := os.RemoveAll(filepath.Join(targetReleaseDir, "sdkpy")); err != nil && !os.IsNotExist(err) {
			return fmt.Errorf("failed purging release/sdkpy: %w", err)
		}

		// Purge any lingering .tar.gz archives from sdkweb and sdkdocs in gh-pages
		for _, comp := range []string{"sdkweb", "sdkdocs"} {
			for _, ch := range []string{"latest", "edge"} {
				compChDir := filepath.Join(targetReleaseDir, comp, ch)
				if entries, err := os.ReadDir(compChDir); err == nil {
					for _, e := range entries {
						if !e.IsDir() && strings.HasSuffix(e.Name(), ".tar.gz") {
							if err := os.Remove(filepath.Join(compChDir, e.Name())); err != nil && !os.IsNotExist(err) {
								return fmt.Errorf("failed removing .tar.gz from %s: %w", compChDir, err)
							}
						}
					}
				}
			}
		}

		// Remove any legacy versioned directories across all components (only latest and edge are permitted in gh-pages)
		if compEntries, err := os.ReadDir(targetReleaseDir); err == nil {
			for _, ce := range compEntries {
				if !ce.IsDir() {
					continue
				}
				compDir := filepath.Join(targetReleaseDir, ce.Name())
				if subEntries, err := os.ReadDir(compDir); err == nil {
					for _, se := range subEntries {
						if se.IsDir() && strings.HasPrefix(se.Name(), "v") {
							if err := os.RemoveAll(filepath.Join(compDir, se.Name())); err != nil && !os.IsNotExist(err) {
								return fmt.Errorf("failed removing legacy version dir %s: %w", se.Name(), err)
							}
						}
					}
				}
			}
		}

		// For each component/target directory in DistDir, clean destination first to prevent stale file accumulation
		distComps, err := os.ReadDir(opts.DistDir)
		if err == nil {
			for _, dc := range distComps {
				if !dc.IsDir() {
					continue
				}
				distSubDir := filepath.Join(opts.DistDir, dc.Name())
				targets, err := os.ReadDir(distSubDir)
				if err != nil {
					continue
				}
				for _, tg := range targets {
					if !tg.IsDir() {
						continue
					}
					if err := os.RemoveAll(filepath.Join(targetReleaseDir, dc.Name(), tg.Name())); err != nil && !os.IsNotExist(err) {
						return fmt.Errorf("failed clearing target channel dir: %w", err)
					}
				}
			}
		}

		if err := CopyDir(opts.DistDir, targetReleaseDir); err != nil {
			return fmt.Errorf("failed staging dist artifacts into release/: %w", err)
		}

		// Purge any lingering .tar.gz archives from sdkweb and sdkdocs in gh-pages
		for _, comp := range []string{"sdkweb", "sdkdocs"} {
			for _, ch := range []string{"latest", "edge"} {
				compChDir := filepath.Join(targetReleaseDir, comp, ch)
				if entries, err := os.ReadDir(compChDir); err == nil {
					for _, e := range entries {
						if !e.IsDir() && strings.HasSuffix(e.Name(), ".tar.gz") {
							if err := os.Remove(filepath.Join(compChDir, e.Name())); err != nil && !os.IsNotExist(err) {
								return fmt.Errorf("failed removing .tar.gz from %s: %w", compChDir, err)
							}
						}
					}
				}
			}
		}

		// Purge any legacy root /sdkdocs tree and write backwards-compatible redirect to /release/sdkdocs/latest/
		rootDocsDir := filepath.Join(tmpDir, "sdkdocs")
		_ = os.RemoveAll(rootDocsDir)
		if err := os.MkdirAll(rootDocsDir, 0o755); err != nil {
			return fmt.Errorf("failed creating root sdkdocs redirect dir: %w", err)
		}
		redirectHtml := `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Redirecting to Infinity6 SDK Documentation...</title>
  <link rel="canonical" href="https://sdk.lp.infinity6.ai/release/sdkdocs/latest/">
  <meta http-equiv="refresh" content="0; url=/release/sdkdocs/latest/">
</head>
<body>
  <p>Redirecting to <a href="/release/sdkdocs/latest/">/release/sdkdocs/latest/</a>...</p>
</body>
</html>
`
		if err := os.WriteFile(filepath.Join(rootDocsDir, "index.html"), []byte(redirectHtml), 0o644); err != nil {
			return fmt.Errorf("failed writing sdkdocs redirect index: %w", err)
		}
	}

	// 4. Generate directory indexes across release/
	if err := GenerateIndexes(tmpDir, opts.RootDir); err != nil {
		return fmt.Errorf("failed generating directory indexes: %w", err)
	}

	// 5. Create single orphaned commit with zero parents & Push
	if err := runGit("add", "-A"); err != nil {
		return err
	}

	treeHash, err := runGitStdout("write-tree")
	if err != nil {
		return fmt.Errorf("failed to write git tree: %w", err)
	}

	commitMsg := fmt.Sprintf("publish release assets: %s %s", opts.Version, strings.Join(opts.Channels, " "))
	commitHash, err := runGitStdout("commit-tree", treeHash, "-m", strings.TrimSpace(commitMsg))
	if err != nil {
		return fmt.Errorf("failed to create 0-parent orphaned commit: %w", err)
	}

	if err := runGit("update-ref", "refs/heads/gh-pages", commitHash); err != nil {
		return fmt.Errorf("failed to update gh-pages ref: %w", err)
	}

	if !opts.DryRun {
		if err := runGit("push", "-f", "origin", "gh-pages:refs/heads/gh-pages"); err != nil {
			return fmt.Errorf("failed to force push to origin gh-pages: %w", err)
		}
	}

	return nil
}
