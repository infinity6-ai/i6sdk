package tasks

import (
	"context"
	"errors"
	"fmt"
	"sync"

	"github.com/infinity6-ai/execllel/execllel"
	"github.com/infinity6-ai/i6sdk/_build/internal/versioninc"
)

// BundleDist builds all distribution packages (CLI cross-compiled binaries,
// Python SDK wheel & sdist, Web SDK esbuild bundle & declaration bundle,
// and Documentation site bundle) concurrently in parallel and stages them
// into dist/ ready for GitHub Pages synchronization.
func BundleDist(r *execllel.Runner, repoDir string, version string, isEdge bool) {
	if repoDir == "" {
		repoDir = "."
	}
	if version == "" {
		version = versioninc.MustCurrentVersion(repoDir)
	}

	opts := execllel.Options{}
	if r != nil && r.Capture() != nil {
		opts.PrefixedOutput = true
	}

	var (
		wg   sync.WaitGroup
		errs = make([]error, 4)
	)

	wg.Add(4)

	go func() {
		defer wg.Done()
		defer func() {
			if rec := recover(); rec != nil {
				if err, ok := rec.(error); ok {
					errs[0] = err
				} else {
					errs[0] = fmt.Errorf("bundle i6cli failed: %v", rec)
				}
			}
		}()
		rCli := execllel.New(context.Background(), opts)
		defer func() { _ = rCli.Close() }()
		BundleCli(rCli, repoDir, version, isEdge)
	}()

	go func() {
		defer wg.Done()
		defer func() {
			if rec := recover(); rec != nil {
				if err, ok := rec.(error); ok {
					errs[1] = err
				} else {
					errs[1] = fmt.Errorf("bundle sdkpy failed: %v", rec)
				}
			}
		}()
		rPy := execllel.New(context.Background(), opts)
		defer func() { _ = rPy.Close() }()
		BundleSdkPy(rPy, repoDir, version, isEdge)
	}()

	go func() {
		defer wg.Done()
		defer func() {
			if rec := recover(); rec != nil {
				if err, ok := rec.(error); ok {
					errs[2] = err
				} else {
					errs[2] = fmt.Errorf("bundle sdkweb failed: %v", rec)
				}
			}
		}()
		rWeb := execllel.New(context.Background(), opts)
		defer func() { _ = rWeb.Close() }()
		BundleSdkWeb(rWeb, repoDir, version, isEdge)
	}()

	go func() {
		defer wg.Done()
		defer func() {
			if rec := recover(); rec != nil {
				if err, ok := rec.(error); ok {
					errs[3] = err
				} else {
					errs[3] = fmt.Errorf("bundle sdkdocs failed: %v", rec)
				}
			}
		}()
		rDocs := execllel.New(context.Background(), opts)
		defer func() { _ = rDocs.Close() }()
		BundleSdkDocs(rDocs, repoDir, version, isEdge)
	}()

	wg.Wait()

	var combined []error
	for _, err := range errs {
		if err != nil {
			combined = append(combined, err)
		}
	}
	if len(combined) > 0 {
		panic(errors.Join(combined...))
	}
}
