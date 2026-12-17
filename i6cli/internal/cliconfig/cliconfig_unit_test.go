package cliconfig_test

import (
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitResolveProfile(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		flagVal string
		propVal string
		want    string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		rev, err := cliconfig.PropConfigProfile.Set(ctx, "%s", s.propVal)
		require.NoError(t, err)
		defer rev.Close()

		got := cliconfig.ResolveProfile(s.flagVal, ctx)
		require.Equal(t, s.want, got)
	}

	t.Run("Flag takes highest precedence", func(t *testing.T) {
		check(t, testScenario{
			flagVal: "custom-profile",
			propVal: "env-profile",
			want:    "custom-profile",
		})
	})

	t.Run("Config property used when flag is empty", func(t *testing.T) {
		check(t, testScenario{
			flagVal: "",
			propVal: "env-profile",
			want:    "env-profile",
		})
	})

	t.Run("Default main profile used when flag and prop are empty", func(t *testing.T) {
		check(t, testScenario{
			flagVal: "",
			propVal: "",
			want:    cliconfig.DefaultProfile,
		})
	})
}

func TestUnitResolveBaseConfigDir(t *testing.T) {
	ctx := t.Context()

	t.Run("Uses PropConfigDir when set", func(t *testing.T) {
		tmpDir := t.TempDir()
		rev, err := cliconfig.PropConfigDir.Set(ctx, "%s", tmpDir)
		require.NoError(t, err)
		defer rev.Close()

		baseDir, err := cliconfig.ResolveBaseConfigDir(ctx)
		require.NoError(t, err)
		require.Equal(t, tmpDir, baseDir)
	})

	t.Run("Falls back to home directory when prop is unset", func(t *testing.T) {
		rev, err := cliconfig.PropConfigDir.Set(ctx, "")
		require.NoError(t, err)
		defer rev.Close()

		baseDir, err := cliconfig.ResolveBaseConfigDir(ctx)
		require.NoError(t, err)
		require.Contains(t, baseDir, filepath.Join(".config", "i6"))
	})
}

func TestUnitEnsureProfileDirAndSqliteUrl(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()
	rev, err := cliconfig.PropConfigDir.Set(ctx, "%s", tmpDir)
	require.NoError(t, err)
	defer rev.Close()

	profile := "test-worker"
	pDir, err := cliconfig.EnsureProfileDir(profile, ctx)
	require.NoError(t, err)
	require.DirExists(t, pDir)
	require.DirExists(t, filepath.Join(pDir, "cache"))

	// Verify SQLite URL format
	u, err := cliconfig.ResolveTokensSqliteUrl(profile, ctx)
	require.NoError(t, err)
	require.NotNil(t, u)
	require.Equal(t, "file", u.Scheme)
	require.True(t, u.Path != nil && filepath.Base(u.Path.String()) == "tokens.db")

	// Verify token store can be constructed
	store, err := cliconfig.ResolveTokenStore(profile, ctx)
	require.NoError(t, err)
	require.NotNil(t, store)

	// Verify memory token store when inline JSON is provided
	revJSON, err := cliconfig.PropConfigJSON.Set(ctx, `{"default_dataset":"mem-ds"}`)
	require.NoError(t, err)
	defer revJSON.Close()

	memStore, err := cliconfig.ResolveTokenStore(profile, ctx)
	require.NoError(t, err)
	require.NotNil(t, memStore)
}

func TestUnitConfigSaveAndResolve(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()
	rev, err := cliconfig.PropConfigDir.Set(ctx, "%s", tmpDir)
	require.NoError(t, err)
	defer rev.Close()

	profile := "staging-profile"

	// Initial resolution when config.json is absent returns empty config
	cfg, err := cliconfig.ResolveConfig(profile, ctx)
	require.NoError(t, err)
	require.Empty(t, cfg.DefaultDataset)

	// Save modified config
	cfg.DefaultDataset = "fashion-ds"
	cfg.UserzUrl = "https://custom-userz.internal"
	err = cliconfig.SaveConfig(profile, cfg, ctx)
	require.NoError(t, err)

	// Read back saved config
	readCfg, err := cliconfig.ResolveConfig(profile, ctx)
	require.NoError(t, err)
	require.Equal(t, "fashion-ds", readCfg.DefaultDataset)
	require.Equal(t, "https://custom-userz.internal", readCfg.UserzUrl)

	// Inline JSON override
	revJSON, err := cliconfig.PropConfigJSON.Set(ctx, `{"default_dataset":"inline-ds"}`)
	require.NoError(t, err)
	defer revJSON.Close()

	inlineCfg, err := cliconfig.ResolveConfig(profile, ctx)
	require.NoError(t, err)
	require.Equal(t, "inline-ds", inlineCfg.DefaultDataset)
}

func TestUnitResolveUrls(t *testing.T) {
	type testScenario struct {
		cfg      *cliconfig.Config
		wantUser string
		wantDec  string
		wantTf   string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		urls := cliconfig.ResolveUrls(s.cfg)
		require.Equal(t, s.wantUser, urls.Userz)
		require.Equal(t, s.wantDec, urls.Decsuite)
		require.Equal(t, s.wantTf, urls.Tfinfer)
	}

	t.Run("Nil config resolves to production defaults", func(t *testing.T) {
		check(t, testScenario{
			cfg:      nil,
			wantUser: sdkspecz.DefaultUrls.Userz,
			wantDec:  sdkspecz.DefaultUrls.Decsuite,
			wantTf:   sdkspecz.DefaultUrls.Tfinfer,
		})
	})

	t.Run("Empty config resolves to production defaults", func(t *testing.T) {
		check(t, testScenario{
			cfg:      &cliconfig.Config{},
			wantUser: sdkspecz.DefaultUrls.Userz,
			wantDec:  sdkspecz.DefaultUrls.Decsuite,
			wantTf:   sdkspecz.DefaultUrls.Tfinfer,
		})
	})

	t.Run("Custom URLs override defaults", func(t *testing.T) {
		check(t, testScenario{
			cfg: &cliconfig.Config{
				UserzUrl:    "https://custom-user.example.com",
				DecsuiteUrl: "https://custom-dec.example.com",
			},
			wantUser: "https://custom-user.example.com",
			wantDec:  "https://custom-dec.example.com",
			wantTf:   sdkspecz.DefaultUrls.Tfinfer,
		})
	})
}

func TestUnitListProfiles(t *testing.T) {
	ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

	// Initially, returns empty list when no profiles exist on disk
	profiles, err := cliconfig.ListProfiles(ctx)
	require.NoError(t, err)
	require.Empty(t, profiles)

	// Create a couple profiles on disk
	require.NoError(t, cliconfig.SaveConfig("staging", &cliconfig.Config{DefaultDataset: "ds-stg"}, ctx))
	require.NoError(t, cliconfig.SaveConfig("prod", &cliconfig.Config{DefaultDataset: "ds-prd"}, ctx))

	profiles, err = cliconfig.ListProfiles(ctx)
	require.NoError(t, err)
	require.Len(t, profiles, 2) // prod, staging
	require.Equal(t, "prod", profiles[0].Name)
	require.Equal(t, "ds-prd", profiles[0].DefaultDataset)
	require.True(t, profiles[0].HasConfig)
	require.Equal(t, "staging", profiles[1].Name)
	require.Equal(t, "ds-stg", profiles[1].DefaultDataset)
	require.True(t, profiles[1].HasConfig)
}

func TestUnitNewClient(t *testing.T) {
	ctx := t.Context()
	tmpDir := t.TempDir()
	rev, err := cliconfig.PropConfigDir.Set(ctx, "%s", tmpDir)
	require.NoError(t, err)
	defer rev.Close()

	cli, err := cliconfig.NewClient("test-cli", ctx)
	require.NoError(t, err)
	require.NotNil(t, cli)
	require.NotNil(t, cli.Tokens())
	require.NotNil(t, cli.Apis())
}

func TestUnitWithConfigDirParallel(t *testing.T) {
	t.Run("Parallel subtests run in isolation with WithConfigDir", func(t *testing.T) {
		for i := 0; i < 5; i++ {
			t.Run(string(rune('A'+i)), func(t *testing.T) {
				t.Parallel()
				tmpDir := t.TempDir()
				ctx := cliconfig.WithConfigDir(t.Context(), tmpDir)

				baseDir, err := cliconfig.ResolveBaseConfigDir(ctx)
				require.NoError(t, err)
				require.Equal(t, tmpDir, baseDir)

				// Save unique profile in isolated directory
				profileName := "worker"
				cfg := &cliconfig.Config{DefaultDataset: "ds-" + t.Name()}
				require.NoError(t, cliconfig.SaveConfig(profileName, cfg, ctx))

				readCfg, err := cliconfig.ResolveConfig(profileName, ctx)
				require.NoError(t, err)
				require.Equal(t, "ds-"+t.Name(), readCfg.DefaultDataset)
			})
		}
	})
}

func TestUnitResolveDataset(t *testing.T) {
	ctx := t.Context()

	type testScenario struct {
		flagVal string
		cfg     *cliconfig.Config
		want    string
		wantErr bool
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		got, err := cliconfig.ResolveDataset(s.flagVal, s.cfg, ctx)
		if s.wantErr {
			require.Error(t, err)
			require.Equal(t, exitcode.Usage, exitcode.Code(err))
			require.Contains(t, err.Error(), "dataset required")
			return
		}
		require.NoError(t, err)
		require.Equal(t, s.want, got)
	}

	t.Run("Flag takes highest precedence", func(t *testing.T) {
		check(t, testScenario{
			flagVal: "flag-ds",
			cfg:     &cliconfig.Config{DefaultDataset: "cfg-ds"},
			want:    "flag-ds",
		})
	})

	t.Run("Config default_dataset used when flag is empty", func(t *testing.T) {
		check(t, testScenario{
			flagVal: "",
			cfg:     &cliconfig.Config{DefaultDataset: "cfg-ds"},
			want:    "cfg-ds",
		})
	})

	t.Run("Returns error when dataset cannot be resolved", func(t *testing.T) {
		check(t, testScenario{
			flagVal: "",
			cfg:     &cliconfig.Config{},
			wantErr: true,
		})
	})
}

func TestUnitNewClientHttpexecz(t *testing.T) {
	if _, err := exec.LookPath("curl"); err != nil {
		t.Skip("curl not available in PATH, skipping httpexecz test")
	}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok"}`))
	}))
	defer srv.Close()

	dumpDir := t.TempDir()
	configDir := t.TempDir()

	ctx := cliconfig.WithConfigDir(t.Context(), configDir)
	t.Setenv("I6_CLI_HTTP_TRACE_DIR", dumpDir)
	t.Setenv("I6_CLI_HTTP_EXEC", "curl")

	profile := "curl-test-prof"
	err := cliconfig.SaveConfig(profile, &cliconfig.Config{
		DecsuiteUrl: srv.URL,
		UserzUrl:    srv.URL,
	}, ctx)
	require.NoError(t, err)

	client, err := cliconfig.NewClient(profile, ctx)
	require.NoError(t, err)
	require.NotNil(t, client)

	// Perform a request using the client
	req := httpzrequest.New(http.MethodGet, "/test/path")
	resp, err := client.DecsuiteClient().Do(ctx, req)
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)

	// Verify dumpDir contains the generated .sh curl script!
	files, err := os.ReadDir(dumpDir)
	require.NoError(t, err)
	require.NotEmpty(t, files)

	var hasSh bool
	for _, f := range files {
		if strings.HasSuffix(f.Name(), ".sh") {
			hasSh = true
			content, err := os.ReadFile(filepath.Join(dumpDir, f.Name()))
			require.NoError(t, err)
			require.Contains(t, string(content), "curl")
			require.Contains(t, string(content), srv.URL)
			break
		}
	}
	require.True(t, hasSh, "expected .sh curl dump script in dumpDir")
}

func TestUnitNewClientWithHttpLog(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"logged"}`))
	}))
	defer srv.Close()

	configDir := t.TempDir()
	ctx := cliconfig.WithConfigDir(t.Context(), configDir)
	t.Setenv("I6_CLI_HTTP_LOG", "true")

	profile := "log-test-prof"
	err := cliconfig.SaveConfig(profile, &cliconfig.Config{
		DecsuiteUrl: srv.URL,
		UserzUrl:    srv.URL,
	}, ctx)
	require.NoError(t, err)

	client, err := cliconfig.NewClient(profile, ctx)
	require.NoError(t, err)
	require.NotNil(t, client)

	req := httpzrequest.New(http.MethodGet, "/test/log")
	resp, err := client.DecsuiteClient().Do(ctx, req)
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)
}

func TestUnitDeleteProfile(t *testing.T) {
	type testScenario struct {
		profile     string
		force       bool
		createFirst bool
		wantErrMsg  string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		if s.createFirst {
			_, err := cliconfig.EnsureProfileDir(s.profile, ctx)
			require.NoError(t, err)
		}

		err := cliconfig.DeleteProfile(s.profile, s.force, ctx)
		if s.wantErrMsg != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErrMsg)
			return
		}
		require.NoError(t, err)

		pDir, err := cliconfig.ResolveProfileDir(s.profile, ctx)
		require.NoError(t, err)
		_, statErr := os.Stat(pDir)
		require.True(t, os.IsNotExist(statErr))
	}

	t.Run("Deletes existing non-default profile successfully", func(t *testing.T) {
		check(t, testScenario{
			profile:     "test-profile",
			createFirst: true,
		})
	})

	t.Run("Fails deleting non-existent profile", func(t *testing.T) {
		check(t, testScenario{
			profile:     "does-not-exist",
			createFirst: false,
			wantErrMsg:  "does not exist",
		})
	})

	t.Run("Fails deleting default profile without force", func(t *testing.T) {
		check(t, testScenario{
			profile:     "main",
			force:       false,
			createFirst: true,
			wantErrMsg:  "cannot delete default profile \"main\" without -f/--force",
		})
	})

	t.Run("Deletes default profile with force", func(t *testing.T) {
		check(t, testScenario{
			profile:     "main",
			force:       true,
			createFirst: true,
		})
	})

	t.Run("Rejects directory traversal in profile name", func(t *testing.T) {
		check(t, testScenario{
			profile:     "../escape",
			force:       true,
			createFirst: false,
			wantErrMsg:  "invalid profile name",
		})
	})
}

func TestUnitUnsetConfigKey(t *testing.T) {
	type testScenario struct {
		initialCfg  *cliconfig.Config
		key         string
		wantErrMsg  string
		assertCheck func(t *testing.T, cfg *cliconfig.Config)
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		ctx := cliconfig.WithConfigDir(t.Context(), t.TempDir())

		require.NoError(t, cliconfig.SaveConfig("main", s.initialCfg, ctx))

		err := cliconfig.UnsetConfigKey("main", s.key, ctx)
		if s.wantErrMsg != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.wantErrMsg)
			return
		}
		require.NoError(t, err)

		cfg, err := cliconfig.ResolveConfig("main", ctx)
		require.NoError(t, err)
		if s.assertCheck != nil {
			s.assertCheck(t, cfg)
		}
	}

	t.Run("Unsets default_dataset", func(t *testing.T) {
		check(t, testScenario{
			initialCfg: &cliconfig.Config{DefaultDataset: "my-dataset"},
			key:        "default_dataset",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.DefaultDataset)
			},
		})
	})

	t.Run("Unsets dataset using alias", func(t *testing.T) {
		check(t, testScenario{
			initialCfg: &cliconfig.Config{DefaultDataset: "my-dataset"},
			key:        "dataset",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.DefaultDataset)
			},
		})
	})

	t.Run("Unsets box clears service URLs", func(t *testing.T) {
		check(t, testScenario{
			initialCfg: &cliconfig.Config{
				UserzUrl:    "https://custom-userz.org",
				DecsuiteUrl: "https://custom-dec.org",
				TfinferUrl:  "https://custom-tf.org",
			},
			key: "box",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.UserzUrl)
				require.Empty(t, cfg.DecsuiteUrl)
				require.Empty(t, cfg.TfinferUrl)
			},
		})
	})

	t.Run("Unsets individual URLs", func(t *testing.T) {
		check(t, testScenario{
			initialCfg: &cliconfig.Config{
				UserzUrl:    "https://custom-userz.org",
				DecsuiteUrl: "https://custom-dec.org",
				TfinferUrl:  "https://custom-tf.org",
			},
			key: "userz_url",
			assertCheck: func(t *testing.T, cfg *cliconfig.Config) {
				require.Empty(t, cfg.UserzUrl)
				require.Equal(t, "https://custom-dec.org", cfg.DecsuiteUrl)
				require.Equal(t, "https://custom-tf.org", cfg.TfinferUrl)
			},
		})
	})

	t.Run("Fails for unknown key", func(t *testing.T) {
		check(t, testScenario{
			initialCfg: &cliconfig.Config{},
			key:        "invalid_key",
			wantErrMsg: "unknown configuration key \"invalid_key\"",
		})
	})
}
