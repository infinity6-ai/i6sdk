package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/infinity6-ai/gox/brwjsz/brwclient"
	"github.com/infinity6-ai/gox/brwjsz/brwjsz"
	"github.com/infinity6-ai/gox/commonz/pathz"
	_ "modernc.org/sqlite"
)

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

	fs := flag.NewFlagSet("sdkweb-e2e", flag.ExitOnError)
	profileFlag := fs.String("profile", profileEnv, "Profile name")
	datasetFlag := fs.String("dataset", "dectest", "Dataset name")
	storeIdFlag := fs.String("store-id", "1", "Partition store_id")
	versionFlag := fs.String("version", "v1", "Partition version")
	paramsJsonFlag := fs.String("params-json", `{"skus": [{"sku_id": "748"}]}`, "Params JSON")
	formatFlag := fs.String("format", "json", "Output format")

	args := os.Args[1:]
	if len(args) > 0 && args[0] == "infer_test" {
		args = args[1:]
	}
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

	if err := b.Start(ctx); err != nil {
		fmt.Fprintf(os.Stderr, "Error: failed to start headless browser: %v\n", err)
		os.Exit(1)
	}

	client := b.Client()

	callJs := `async (profile, tokensJson, configJson, dataset, storeId, version, paramsJson) => {
		const { Sdk, sandboxConfig, stagingConfig, defaultConfig } = await import('/src/main/index.js');
		let cfg;
		if (profile === 'sandbox') cfg = sandboxConfig();
		else if (profile === 'staging') cfg = stagingConfig();
		else cfg = defaultConfig();

		const servUrls = { ...(cfg.urls || cfg.servUrls || {}) };
		try {
			const c = JSON.parse(configJson || '{}');
			if (c.decsuite_url) servUrls.decsuite = c.decsuite_url;
			if (c.tfinfer_url) servUrls.tfinfer = c.tfinfer_url;
			if (c.userz_url) servUrls.userz = c.userz_url;
		} catch (_) {}

		const sdk = new Sdk({
			...cfg,
			urls: servUrls,
			servUrls: servUrls,
		});

		try {
			const tokens = JSON.parse(tokensJson || '{}');
			for (const [key, valStr] of Object.entries(tokens)) {
				try {
					const valObj = JSON.parse(valStr);
					if (key === 'i6_user_user_token') {
						sdk.tokens().setUserToken(valObj);
					} else if (key.startsWith('i6_ds:')) {
						sdk.tokens().setDatasetToken(key.slice(6), valObj);
					}
				} catch (_) {}
			}
		} catch (_) {}

		let paramsObj = { skus: [{ sku_id: '748' }] };
		try {
			paramsObj = JSON.parse(paramsJson);
		} catch (_) {}

		const req = {
			input: { dataset },
			partitions: { store_id: storeId, version },
			params: paramsObj,
		};

		return await sdk.product.relevance.fashionFbtV1(req);
	}`

	result, err := brwclient.Call[any](
		ctx,
		client,
		callJs,
		profile,
		tokensJson,
		configJson,
		*datasetFlag,
		*storeIdFlag,
		*versionFlag,
		*paramsJsonFlag,
	)
	if err != nil {
		fmt.Fprintf(os.Stderr, "%v\n", err)
		os.Exit(1)
	}

	if *formatFlag == "json" {
		formatted, err := json.MarshalIndent(result, "", "  ")
		if err == nil {
			fmt.Println(string(formatted))
			return
		}
	}
	fmt.Printf("%v\n", result)
}
