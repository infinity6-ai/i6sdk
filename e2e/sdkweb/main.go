package main

import (
	"context"
	"database/sql"
	_ "embed"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/infinity6-ai/gox/brwjsz/brwclient"
	"github.com/infinity6-ai/gox/brwjsz/brwjsz"
	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/gox/httpz/httpzserver"
	_ "modernc.org/sqlite"
)

//go:embed src/infer.js
var inferJs string

//go:embed src/dash.js
var dashJs string

func resolveProfileDir(profile string) (string, error) {
	baseDir := os.Getenv("I6_CONFIG_DIR")
	if baseDir == "" {
		baseDir = os.Getenv("I6_CLI_CONFIG_DIR")
	}
	if baseDir == "" {
		home, err := os.UserHomeDir()
		if err != nil {
			return "", err
		}
		baseDir = filepath.Join(home, ".config", "i6")
	}
	return filepath.Join(baseDir, profile), nil
}

func findRepoRoot() string {
	dir, err := os.Getwd()
	if err != nil {
		return "."
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "sdkweb", "package.json")); err == nil {
			return dir
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return "."
		}
		dir = parent
	}
}

func loadTokens(profileDir string) string {
	tokensDbPath := filepath.Join(profileDir, "tokens.db")
	if _, err := os.Stat(tokensDbPath); err != nil {
		return "{}"
	}
	db, err := sql.Open("sqlite", tokensDbPath)
	if err != nil {
		return "{}"
	}
	defer db.Close()

	rows, err := db.Query("SELECT key, value FROM tokens")
	if err != nil {
		return "{}"
	}
	defer rows.Close()

	tokensMap := make(map[string]string)
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err == nil {
			tokensMap[k] = v
		}
	}
	b, err := json.Marshal(tokensMap)
	if err != nil {
		return "{}"
	}
	return string(b)
}

func loadConfig(profileDir string) string {
	cfgPath := filepath.Join(profileDir, "config.json")
	data, err := os.ReadFile(cfgPath)
	if err != nil {
		return "{}"
	}
	return string(data)
}

func main() {
	profileEnv := os.Getenv("I6_CLI_CONFIG_PROFILE")
	if profileEnv == "" {
		profileEnv = "sandbox"
	}

	command := "infer_test"
	args := os.Args[1:]
	if len(args) > 0 && !strings.HasPrefix(args[0], "-") {
		command = args[0]
		args = args[1:]
	}

	defaultParams := `{"skus": [{"sku_id": "748"}]}`
	if command == "dash_test" {
		defaultParams = `{"min_year_month": "2026-01", "max_year_month": "2026-12"}`
	}

	fs := flag.NewFlagSet("sdkweb-e2e", flag.ExitOnError)
	profileFlag := fs.String("profile", profileEnv, "Profile name")
	datasetFlag := fs.String("dataset", "dectest", "Dataset name")
	storeIdFlag := fs.String("store-id", "1", "Partition store_id")
	versionFlag := fs.String("version", "v1", "Partition version")
	queryFlag := fs.String("query", "all", "Specific dash query or 'all'")
	paramsJsonFlag := fs.String("params-json", defaultParams, "Params JSON")
	formatFlag := fs.String("format", "compact", "Output format")

	_ = fs.Parse(args)

	profile := *profileFlag
	ctx, cancel := context.WithTimeout(context.Background(), 35*time.Second)
	defer cancel()

	repoRoot := findRepoRoot()
	sdkWebDir := filepath.Join(repoRoot, "sdkweb")

	profileDir, err := resolveProfileDir(profile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error: failed to resolve profile dir for %s: %v\n", profile, err)
		os.Exit(1)
	}

	tokensJson := loadTokens(profileDir)
	configJson := loadConfig(profileDir)

	opts := brwjsz.Options{
		Site: &brwjsz.Site{
			Disk: pathz.MustParse(sdkWebDir),
		},
	}
	opts.Chrome("", true, "")

	b := brwjsz.New(ctx, opts)
	defer b.Close()

	// Live HTTP request logging endpoint
	b.Server().AddHandler("POST", "/api/e2e/log", func(ctx context.Context, resp httpzserver.Resp, req *httpzrequest.Req, params map[string]string) {
		body, _ := io.ReadAll(req.Body)
		var logEvt struct {
			Method string `json:"method"`
			URL    string `json:"url"`
			Status int    `json:"status"`
			Ms     int    `json:"ms"`
			Error  string `json:"error"`
		}
		if err := json.Unmarshal(body, &logEvt); err == nil {
			if logEvt.Status > 0 {
				fmt.Fprintf(os.Stderr, "  <-- [%d] %s (%dms)\n", logEvt.Status, logEvt.URL, logEvt.Ms)
			} else if logEvt.Error != "" {
				fmt.Fprintf(os.Stderr, "  xxx [ERR] %s: %s (%dms)\n", logEvt.URL, logEvt.Error, logEvt.Ms)
			} else {
				fmt.Fprintf(os.Stderr, "  --> [%s] %s\n", logEvt.Method, logEvt.URL)
			}
		}
		w := resp(http.StatusOK, nil)
		_, _ = w.Write([]byte(`{"ok":true}`))
	})

	if err := b.Start(ctx); err != nil {
		fmt.Fprintf(os.Stderr, "Error: failed to start headless browser: %v\n", err)
		os.Exit(1)
	}

	client := b.Client()

	var callWrapper string
	var callArgs []any

	if command == "dash_test" {
		callWrapper = fmt.Sprintf(`async (...args) => {
		%s
		return await runDash(...args);
	}`, dashJs)
		callArgs = []any{
			profile,
			tokensJson,
			configJson,
			*datasetFlag,
			*storeIdFlag,
			*queryFlag,
			*paramsJsonFlag,
		}
	} else {
		callWrapper = fmt.Sprintf(`async (...args) => {
		%s
		return await runInfer(...args);
	}`, inferJs)
		callArgs = []any{
			profile,
			tokensJson,
			configJson,
			*datasetFlag,
			*storeIdFlag,
			*versionFlag,
			*paramsJsonFlag,
		}
	}

	result, err := brwclient.Call[any](
		ctx,
		client,
		callWrapper,
		callArgs...,
	)
	if err != nil {
		fmt.Fprintf(os.Stderr, "%v\n", err)
		os.Exit(1)
	}

	if *formatFlag == "pretty" {
		formatted, err := json.MarshalIndent(result, "", "  ")
		if err == nil {
			fmt.Println(string(formatted))
			return
		}
	} else {
		compact, err := json.Marshal(result)
		if err == nil {
			fmt.Println(string(compact))
			return
		}
	}
	fmt.Printf("%v\n", result)
}
