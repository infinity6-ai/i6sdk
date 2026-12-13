package cmdraw

import (
	"context"
	"crypto/ed25519"
	"crypto/sha256"
	"crypto/subtle"
	"crypto/x509"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"time"

	"github.com/infinity6-ai/gox/commonz/logz"
	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenaccessattenuate"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapidatasettokenrefresh"
	"github.com/infinity6-ai/i6sdk/apiuserz/userapitokencheck"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cliconfig"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/exitcode"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/outfmt"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solution"
	"github.com/infinity6-ai/i6sdk/sdkcorez/grants"
	"github.com/infinity6-ai/i6sdk/sdkcorez/reqsign"
	"github.com/spf13/cobra"
)

type tlogger logz.Type

var logger = logz.Create(tlogger(true))

// New constructs the 'raw' command under 'tokens'.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "raw",
		Short: "Stateless zero-disk cryptographic and token exchange operations",
		Long: `Performs pure in-memory cryptographic and token exchange operations.
These commands never read from or write to the local tokens.db store.`,
	}

	cmd.AddCommand(newCheckCmd(ctx))
	cmd.AddCommand(newDatasetBearerCmd(ctx))
	cmd.AddCommand(newAttenuationCmd(ctx))
	cmd.AddCommand(newSignRequestCmd(ctx))

	return cmd
}

func newCheckCmd(ctx context.Context) *cobra.Command {
	var datasetStr string

	cmd := &cobra.Command{
		Use:           "check <token-string | -> [--dataset <dataset>]",
		Short:         "Statelessly inspect and validate an arbitrary token string",
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			var tokenStr string
			if args[0] == "-" {
				data, err := io.ReadAll(cmd.InOrStdin())
				if err != nil {
					return fmt.Errorf("failed to read token from stdin: %w", err)
				}
				tokenStr = strings.TrimSpace(string(data))
			} else {
				tokenStr = strings.TrimSpace(args[0])
			}

			if tokenStr == "" {
				return exitcode.New(exitcode.Usage, "token string cannot be empty")
			}

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)

			cli, err := cliconfig.NewLegacyClient(profile, c)
			if err != nil {
				return err
			}

			var (
				valid          bool
				tokenKind      string
				keyType        string
				modeStr        string
				target         string
				jtiStr         string
				boundKey       string
				status         string
				summary        string
				remStr         string
				grantsStr      string
				diagnostics    *userapitokencheck.Diagnostics
				rawRespPayload *userapitokencheck.RespPayload
			)

			// 1. Check if token input is a dataset refresh key/keypair (JSON, CLI text, or raw key)
			keyInfo := parseRefreshKeyInput(tokenStr)
			if keyInfo != nil {
				tokenKind = "dataset_refresh_key"
				keyType = keyInfo.KeyType
				target = keyInfo.Dataset
				jtiStr = keyInfo.Jti
				remStr = "unlimited"
				if keyInfo.Grants > 0 {
					grantsStr = keyInfo.Grants.Format()
				}

				targetDs := keyInfo.Dataset
				if targetDs == "" {
					cfg, _ := cliconfig.ResolveConfig(profile, c)
					if ds, err := cliconfig.ResolveDataset(datasetStr, cfg, c); err == nil && ds != "" {
						targetDs = ds
					}
				}

				if target == "" && targetDs != "" {
					target = targetDs
				}

				if keyInfo.IsPrivateKey {
					modeStr = "Can Mint Both (Bounded & Unbounded)"

					if targetDs != "" {
						var nonce [16]byte
						exp := uint64(time.Now().Unix() + 300)
						assertion, err := reqsign.SignAssertion(keyInfo.PrivKey, "POST", "/api/userz/refresh-dataset", "", nil, exp, nonce, false)
						if err == nil {
							var ds lakedsz.Dataset
							if err := checked.Set(&ds, targetDs); err == nil {
								refApi := &userapidatasettokenrefresh.Api{
									Req: &userapidatasettokenrefresh.Req{
										Headers: &userapidatasettokenrefresh.ReqHeaders{
											SignatureHeader: assertion.Pack(),
										},
										Payload: &userapidatasettokenrefresh.ReqPayload{
											Dataset:    ds,
											ExpSeconds: 300,
											Unbound:    true,
										},
									},
								}
								statusHttp, err := cli.Apis().UserDatasetTokenRefresh(c, refApi)
								if err == nil && statusHttp == 200 && refApi.Resp != nil && refApi.Resp.Payload != nil {
									p := refApi.Resp.Payload
									valid = true
									status = "valid"
									target = targetDs
									if p.Grants > 0 {
										grantsStr = p.Grants.Format()
									}
									summary = fmt.Sprintf("Valid Ed25519 dataset refresh private key (verified against userz for dataset %q)", targetDs)
								} else if err != nil {
									// Recorded as failed verification against userz
									valid = false
									status = "unregistered"
									target = targetDs
									summary = fmt.Sprintf("Valid keypair locally, but verification failed on userz for dataset %q: %v", targetDs, err)
								}
							}

							// Also support diagnostic endpoint / mock server if not verified yet
							if !valid && status != "unregistered" {
								checkApi := &userapitokencheck.Api{
									Req: &userapitokencheck.Req{
										Payload: &userapitokencheck.ReqPayload{
											Token: assertion.Pack(),
										},
									},
								}
								if _, err := cli.Apis().UserTokenCheck(c, checkApi); err == nil && checkApi.Resp != nil && checkApi.Resp.Payload != nil && checkApi.Resp.Payload.Valid {
									p := checkApi.Resp.Payload
									rawRespPayload = p
									diagnostics = &p.Diagnostics
									valid = true
									status = "valid"
									if p.Diagnostics.Dataset != "" {
										target = p.Diagnostics.Dataset
									}
									if p.Diagnostics.Grants > 0 {
										grantsStr = grants.Grant(p.Diagnostics.Grants).Format()
									}
									summary = p.Summary
								}
							}
						}
					}

					if status == "" {
						valid = true
						status = "local_valid"
						if targetDs == "" {
							summary = fmt.Sprintf("Valid %s (JTI: %s). Provide --dataset <dataset> or configure default_dataset to verify against userz machine registry.", keyInfo.KeyType, keyInfo.Jti)
						} else {
							summary = fmt.Sprintf("Valid %s (JTI: %s)", keyInfo.KeyType, keyInfo.Jti)
						}
					}
				} else if keyInfo.IsPublicKey {
					valid = true
					status = "public_key_only"
					modeStr = "Public Key Only (Binding Target / Verification)"
					summary = fmt.Sprintf("Valid Ed25519 public key identifier (JTI: %s). Cannot sign assertions or mint tokens without private key.", keyInfo.Jti)
				}
			} else {
				// 2. Standard token / signature check via /api/userz/token/check
				payload := &userapitokencheck.ReqPayload{}
				parts := strings.Split(tokenStr, ".")
				if len(parts) == 2 {
					payload.Signature = tokenStr
				} else {
					payload.Token = tokenStr
				}
				checkApi := &userapitokencheck.Api{
					Req: &userapitokencheck.Req{
						Payload: payload,
					},
				}

				if _, err := cli.Apis().UserTokenCheck(c, checkApi); err != nil {
					return exitcode.Wrap(exitcode.General, fmt.Errorf("token check call failed: %w", err))
				}
				if checkApi.Resp == nil || checkApi.Resp.Payload == nil {
					return fmt.Errorf("empty check response from server")
				}

				p := checkApi.Resp.Payload
				rawRespPayload = p
				diagnostics = &p.Diagnostics
				valid = p.Valid
				tokenKind = p.TokenKind
				summary = p.Summary
				status = "valid"
				if !p.Valid {
					status = p.ErrorCode
					if status == "" {
						status = "invalid"
					}
				}

				remStr = "expired"
				if p.Diagnostics.TimeRemainingSeconds > 0 {
					remStr = (time.Duration(p.Diagnostics.TimeRemainingSeconds) * time.Second).String()
				}

				target = p.Diagnostics.UserId
				if target == "" {
					target = p.Diagnostics.Dataset
				}
				if target == "" {
					target = "(none)"
				}

				grantsStr = grants.Grant(p.Diagnostics.Grants).Format()

				// Determine Bounded vs Unbounded mode
				switch p.TokenKind {
				case "dataset_access_token":
					if p.Diagnostics.Mode == "sender_constrained" || p.Diagnostics.ClientPubKeyHex != "" {
						modeStr = "Bounded (Sender-Constrained / PoP)"
						boundKey = p.Diagnostics.ClientPubKeyHex
					} else {
						modeStr = "Unbounded (Bearer)"
					}
				case "request_signature":
					modeStr = "Bounded (Sender-Constrained / PoP)"
					if p.Diagnostics.CryptoCheck != nil && p.Diagnostics.CryptoCheck.VerifiedAgainstPubKey != "" {
						boundKey = p.Diagnostics.CryptoCheck.VerifiedAgainstPubKey
					} else if p.Diagnostics.EmbeddedToken != nil && p.Diagnostics.EmbeddedToken.ClientPubKeyHex != "" {
						boundKey = p.Diagnostics.EmbeddedToken.ClientPubKeyHex
					}
				case "user_jwt":
					modeStr = "Unbounded (Bearer JWT)"
				case "refresh_assertion":
					modeStr = "Standalone Refresh Assertion"
				}

				if boundKey == "" && p.Diagnostics.ClientPubKeyHex != "" {
					boundKey = p.Diagnostics.ClientPubKeyHex
				}
			}

			formatFlag, _ := cmd.Flags().GetString("format")
			format, err := outfmt.ParseFormat(formatFlag, outfmt.FormatTable)
			if err != nil {
				return err
			}

			rows := [][]string{
				{"Valid", fmt.Sprintf("%t", valid)},
				{"Token Kind", tokenKind},
			}
			if keyType != "" {
				rows = append(rows, []string{"Key Type", keyType})
			}
			if modeStr != "" {
				rows = append(rows, []string{"Mode", modeStr})
			}
			if target != "" && target != "(none)" {
				rows = append(rows, []string{"Target", target})
			} else if target == "(none)" && keyType == "" {
				rows = append(rows, []string{"Target", target})
			}
			if jtiStr != "" {
				rows = append(rows, []string{"JTI (Public Key)", jtiStr})
			}
			if boundKey != "" {
				rows = append(rows, []string{"Bound Client PubKey", boundKey})
			}
			rows = append(rows,
				[]string{"Status", status},
				[]string{"Summary", summary},
				[]string{"TTL Remaining", remStr},
			)
			if grantsStr != "" && grantsStr != "0" && grantsStr != "none" {
				rows = append(rows, []string{"Grants", grantsStr})
			}

			jsonResult := map[string]any{
				"valid":         valid,
				"token_kind":    tokenKind,
				"status":        status,
				"summary":       summary,
				"ttl_remaining": remStr,
			}
			if keyType != "" {
				jsonResult["key_type"] = keyType
			}
			if modeStr != "" {
				jsonResult["mode"] = modeStr
			}
			if target != "" && target != "(none)" {
				jsonResult["target"] = target
			}
			if jtiStr != "" {
				jsonResult["jti"] = jtiStr
			}
			if boundKey != "" {
				jsonResult["bound_client_pubkey"] = boundKey
			}
			if grantsStr != "" && grantsStr != "0" && grantsStr != "none" {
				jsonResult["grants"] = grantsStr
			}
			if diagnostics != nil {
				jsonResult["diagnostics"] = diagnostics
			}
			if rawRespPayload != nil {
				jsonResult["raw_payload"] = rawRespPayload
			}

			data := outfmt.Data{
				Headers: []string{"Property", "Value"},
				Rows:    rows,
				QuietId: []string{status},
				JSON:    jsonResult,
			}

			return outfmt.Render(cmd.OutOrStdout(), format, data)
		},
	}

	cmd.Flags().StringVar(&datasetStr, "dataset", "", "Target dataset identifier to verify refresh key on userz service")
	return cmd
}

func newDatasetBearerCmd(ctx context.Context) *cobra.Command {
	var (
		rfKey   string
		dataset string
		expSec  int64
	)

	cmd := &cobra.Command{
		Use:           "dataset-bearer --refresh-token <key|-> --dataset <dataset>",
		Short:         "Statelessly exchange an Ed25519 robot key for a short-lived Bearer token",
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			if strings.TrimSpace(dataset) == "" {
				return exitcode.New(exitcode.Usage, "--dataset is required")
			}

			var keyStr string
			if rfKey == "-" {
				data, err := io.ReadAll(cmd.InOrStdin())
				if err != nil {
					return fmt.Errorf("failed to read key from stdin: %w", err)
				}
				keyStr = strings.TrimSpace(string(data))
			} else {
				keyStr = strings.TrimSpace(rfKey)
			}

			if keyStr == "" {
				return exitcode.New(exitcode.Usage, "--refresh-token is required")
			}

			privKey, err := parseEd25519Key(keyStr)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid ed25519 private key: %w", err))
			}

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)

			cli, err := cliconfig.NewLegacyClient(profile, c)
			if err != nil {
				return err
			}

			if expSec <= 0 {
				expSec = 300
			}

			var nonce [16]byte
			exp := uint64(time.Now().Unix() + expSec)
			assertion, err := reqsign.SignAssertion(privKey, "POST", "/api/userz/refresh-dataset", "", nil, exp, nonce, false)
			if err != nil {
				return fmt.Errorf("failed to sign refresh assertion: %w", err)
			}

			var ds lakedsz.Dataset
			if err := checked.Set(&ds, dataset); err != nil {
				return exitcode.New(exitcode.Usage, fmt.Sprintf("invalid dataset identifier %q: %v", dataset, err))
			}

			refApi := &userapidatasettokenrefresh.Api{
				Req: &userapidatasettokenrefresh.Req{
					Headers: &userapidatasettokenrefresh.ReqHeaders{
						SignatureHeader: assertion.Pack(),
					},
					Payload: &userapidatasettokenrefresh.ReqPayload{
						Dataset:    ds,
						ExpSeconds: expSec,
						Unbound:    true,
					},
				},
			}

			if _, err := cli.Apis().UserDatasetTokenRefresh(c, refApi); err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("token exchange failed: %w", err))
			}
			if refApi.Resp == nil || refApi.Resp.Payload == nil {
				return fmt.Errorf("empty refresh response from server")
			}

			fmt.Fprintln(cmd.OutOrStdout(), refApi.Resp.Payload.AccessToken)
			return nil
		},
	}

	cmd.Flags().StringVar(&rfKey, "refresh-token", "", "Ed25519 dataset refresh private key (or '-' for stdin)")
	cmd.Flags().StringVar(&dataset, "dataset", "", "Target dataset identifier")
	cmd.Flags().Int64Var(&expSec, "exp", 300, "Requested lifetime in seconds")

	return cmd
}

func newAttenuationCmd(ctx context.Context) *cobra.Command {
	var (
		grantsStr   string
		solutionStr string
		expSec      int64
	)

	cmd := &cobra.Command{
		Use:           "attenuation [<token|->]",
		Short:         "Statelessly derive an attenuated child token from a parent access token",
		SilenceUsage:  true,
		SilenceErrors: true,
		Args:          cobra.MaximumNArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			c := cmd.Context()
			if c == nil {
				c = ctx
			}

			var parentTok string
			if len(args) == 1 && args[0] != "-" {
				parentTok = strings.TrimSpace(args[0])
			} else {
				data, err := io.ReadAll(cmd.InOrStdin())
				if err != nil {
					return fmt.Errorf("failed to read parent token from stdin: %w", err)
				}
				parentTok = strings.TrimSpace(string(data))
			}

			if parentTok == "" {
				return exitcode.New(exitcode.Usage, "parent token cannot be empty")
			}

			var reqGrants grants.Grant
			if strings.TrimSpace(grantsStr) != "" {
				parsedG, err := grants.Parse(grantsStr)
				if err != nil {
					return exitcode.New(exitcode.Usage, fmt.Sprintf("invalid grants %q: %v", grantsStr, err))
				}
				reqGrants = parsedG
			}

			var reqSol solution.Solution
			if strings.TrimSpace(solutionStr) != "" {
				parsedS, err := solution.ParseOptional(solutionStr)
				if err != nil {
					return exitcode.New(exitcode.Usage, fmt.Sprintf("invalid solution %q: %v", solutionStr, err))
				}
				reqSol = parsedS
			}

			profileFlag, _ := cmd.Flags().GetString("profile")
			profile := cliconfig.ResolveProfile(profileFlag, c)

			cli, err := cliconfig.NewLegacyClient(profile, c)
			if err != nil {
				return err
			}

			attenApi := &userapidatasettokenaccessattenuate.Api{
				Req: &userapidatasettokenaccessattenuate.Req{
					Headers: &userapidatasettokenaccessattenuate.ReqHeaders{
						Authorization: "Bearer " + parentTok,
					},
					Payload: &userapidatasettokenaccessattenuate.ReqPayload{
						Subsolution: reqSol,
						Subgrants:   reqGrants,
						ExpSeconds:  expSec,
					},
				},
			}

			if _, err := cli.Apis().UserDatasetTokenAccessAttenuate(c, attenApi); err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("token attenuation failed: %w", err))
			}
			if attenApi.Resp == nil || attenApi.Resp.Payload == nil {
				return fmt.Errorf("empty attenuation response from server")
			}

			fmt.Fprintln(cmd.OutOrStdout(), attenApi.Resp.Payload.AccessToken)
			return nil
		},
	}

	cmd.Flags().StringVar(&grantsStr, "grants", "", "Attenuated grants mask or names (e.g. read,write)")
	cmd.Flags().StringVar(&solutionStr, "solution", "", "Attenuated solution restriction")
	cmd.Flags().Int64Var(&expSec, "exp", 0, "Requested lifetime in seconds")

	return cmd
}

func newSignRequestCmd(ctx context.Context) *cobra.Command {
	var (
		keyStr   string
		tokenStr string
		method   string
		path     string
		body     string
	)

	cmd := &cobra.Command{
		Use:           "sign-request --key <key|-> --token <token|-> --method <METHOD> --path <PATH> [--body <str|->]",
		Short:         "Statelessly generate X-I6-Signature header for a request",
		SilenceUsage:  true,
		SilenceErrors: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			if strings.TrimSpace(method) == "" || strings.TrimSpace(path) == "" {
				return exitcode.New(exitcode.Usage, "--method and --path are required")
			}

			var finalKey string
			if keyStr == "-" {
				data, err := io.ReadAll(cmd.InOrStdin())
				if err != nil {
					return fmt.Errorf("failed to read key from stdin: %w", err)
				}
				finalKey = strings.TrimSpace(string(data))
			} else {
				finalKey = strings.TrimSpace(keyStr)
			}
			if finalKey == "" {
				return exitcode.New(exitcode.Usage, "--key is required")
			}

			privKey, err := parseEd25519Key(finalKey)
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid ed25519 key: %w", err))
			}

			var finalTok string
			if tokenStr == "-" {
				data, err := io.ReadAll(cmd.InOrStdin())
				if err != nil {
					return fmt.Errorf("failed to read token from stdin: %w", err)
				}
				finalTok = strings.TrimSpace(string(data))
			} else {
				finalTok = strings.TrimSpace(tokenStr)
			}
			if finalTok == "" {
				return exitcode.New(exitcode.Usage, "--token is required for request signing")
			}

			parsedPath, err := pathz.Parse(strings.TrimSpace(path))
			if err != nil {
				return exitcode.Wrap(exitcode.Usage, fmt.Errorf("invalid path %q: %w", path, err))
			}

			sigData := reqsign.RequestSignatureData{
				AccessToken: finalTok,
				Method:      strings.ToUpper(strings.TrimSpace(method)),
				Path:        parsedPath,
			}

			opts := reqsign.RequestSignatureOptions{
				PrivKey: privKey,
			}

			if body != "" && body != "-" {
				hash := sha256.Sum256([]byte(body))
				sigData.BodyHash = hash[:]
			} else {
				opts.UnsignedBody = true
			}

			sigHeader, err := reqsign.BuildRequestSignature(sigData, opts)
			if err != nil {
				return exitcode.Wrap(exitcode.General, fmt.Errorf("failed to build request signature: %w", err))
			}

			fmt.Fprintln(cmd.OutOrStdout(), sigHeader)
			return nil
		},
	}

	cmd.Flags().StringVar(&keyStr, "key", "", "Ed25519 private key string (or '-' for stdin)")
	cmd.Flags().StringVar(&tokenStr, "token", "", "Bound dataset access token (or '-' for stdin)")
	cmd.Flags().StringVar(&method, "method", "", "HTTP method (GET, POST, etc.)")
	cmd.Flags().StringVar(&path, "path", "", "HTTP request path")
	cmd.Flags().StringVar(&body, "body", "", "Request body string")

	return cmd
}

func parseEd25519Key(keyInput string) (ed25519.PrivateKey, error) {
	keyInput = strings.TrimSpace(keyInput)
	if strings.HasPrefix(keyInput, "{") && strings.HasSuffix(keyInput, "}") {
		var d map[string]any
		if err := json.Unmarshal([]byte(keyInput), &d); err == nil {
			if pk, ok := d["priv_key"].(string); ok && pk != "" {
				keyInput = strings.TrimSpace(pk)
			} else if pk, ok := d["private_key"].(string); ok && pk != "" {
				keyInput = strings.TrimSpace(pk)
			}
		}
	}
	rawBytes := decodeRawKeyBytes(keyInput)
	if len(rawBytes) == ed25519.PrivateKeySize {
		return ed25519.PrivateKey(rawBytes), nil
	}
	if len(rawBytes) == ed25519.SeedSize {
		return ed25519.NewKeyFromSeed(rawBytes), nil
	}
	if len(rawBytes) > 0 {
		if parsed, err := x509.ParsePKCS8PrivateKey(rawBytes); err == nil {
			if edKey, ok := parsed.(ed25519.PrivateKey); ok {
				return edKey, nil
			}
		}
	}
	return nil, fmt.Errorf("invalid ed25519 key length: expected 32 (seed) or 64 bytes, got %d", len(rawBytes))
}

type refreshKeyInfo struct {
	IsPrivateKey bool
	IsPublicKey  bool
	PrivKey      ed25519.PrivateKey
	PubKey       ed25519.PublicKey
	KeyType      string
	Jti          string
	Dataset      string
	Solution     string
	Grants       grants.Grant
	ExpiresAt    int64
	Annotation   string
}

func decodeRawKeyBytes(keyInput string) []byte {
	keyInput = strings.TrimSpace(keyInput)
	if len(keyInput) == 64 || len(keyInput) == 128 {
		if raw, err := hex.DecodeString(keyInput); err == nil && (len(raw) == 32 || len(raw) == 64) {
			return raw
		}
	}
	if raw, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(keyInput, "=")); err == nil {
		return raw
	}
	if raw, err := base64.StdEncoding.DecodeString(keyInput); err == nil {
		return raw
	}
	if raw, err := hex.DecodeString(keyInput); err == nil {
		return raw
	}
	return nil
}

func resolveEd25519PrivateKey(keyInput string) (ed25519.PrivateKey, ed25519.PublicKey, string, string, bool) {
	raw := decodeRawKeyBytes(keyInput)
	if len(raw) == ed25519.PrivateKeySize {
		expectedPub := ed25519.NewKeyFromSeed(raw[:32]).Public().(ed25519.PublicKey)
		if subtle.ConstantTimeCompare(expectedPub, raw[32:]) == 1 {
			priv := ed25519.PrivateKey(raw)
			pub := ed25519.PublicKey(raw[32:])
			jti := base64.RawURLEncoding.EncodeToString(pub)
			return priv, pub, "Ed25519 Private Key (64-byte Keypair)", jti, true
		}
	} else if len(raw) == ed25519.SeedSize {
		priv := ed25519.NewKeyFromSeed(raw)
		pub := priv.Public().(ed25519.PublicKey)
		jti := base64.RawURLEncoding.EncodeToString(pub)
		return priv, pub, "Ed25519 Private Key (Seed)", jti, true
	} else if len(raw) > 0 {
		if parsed, err := x509.ParsePKCS8PrivateKey(raw); err == nil {
			if edKey, ok := parsed.(ed25519.PrivateKey); ok {
				pub := edKey.Public().(ed25519.PublicKey)
				jti := base64.RawURLEncoding.EncodeToString(pub)
				return edKey, pub, "Ed25519 Private Key (PKCS#8)", jti, true
			}
		}
	}
	return nil, nil, "", "", false
}

func resolveEd25519PublicKey(keyInput string) (ed25519.PublicKey, string, bool) {
	raw := decodeRawKeyBytes(keyInput)
	if len(raw) == ed25519.PublicKeySize {
		pub := ed25519.PublicKey(raw)
		jti := base64.RawURLEncoding.EncodeToString(pub)
		return pub, jti, true
	} else if len(raw) > 0 {
		if parsed, err := x509.ParsePKIXPublicKey(raw); err == nil {
			if edPub, ok := parsed.(ed25519.PublicKey); ok {
				jti := base64.RawURLEncoding.EncodeToString(edPub)
				return edPub, jti, true
			}
		}
	}
	return nil, "", false
}

func parseRefreshKeyInput(tokenStr string) *refreshKeyInfo {
	tokenStr = strings.TrimSpace(tokenStr)
	if tokenStr == "" {
		return nil
	}

	// 1. JSON format
	if strings.HasPrefix(tokenStr, "{") && strings.HasSuffix(tokenStr, "}") {
		var d map[string]any
		if err := json.Unmarshal([]byte(tokenStr), &d); err == nil {
			info := &refreshKeyInfo{}
			if ds, ok := d["dataset"].(string); ok {
				info.Dataset = strings.TrimSpace(ds)
			}
			if sol, ok := d["solution"].(string); ok {
				info.Solution = strings.TrimSpace(sol)
			}
			if annot, ok := d["annotation"].(string); ok {
				info.Annotation = strings.TrimSpace(annot)
			}
			if j, ok := d["jti"].(string); ok {
				info.Jti = strings.TrimSpace(j)
			}
			if exp, ok := d["expires_at"].(float64); ok {
				info.ExpiresAt = int64(exp)
			}
			if gVal, ok := d["grants"]; ok {
				switch g := gVal.(type) {
				case float64:
					info.Grants = grants.Grant(uint8(g))
				case string:
					if parsed, err := grants.Parse(g); err == nil {
						info.Grants = parsed
					}
				}
			}

			pkStr := ""
			if pk, ok := d["priv_key"].(string); ok && strings.TrimSpace(pk) != "" {
				pkStr = strings.TrimSpace(pk)
			} else if pk, ok := d["private_key"].(string); ok && strings.TrimSpace(pk) != "" {
				pkStr = strings.TrimSpace(pk)
			}

			pubStr := ""
			if pb, ok := d["pub_key"].(string); ok && strings.TrimSpace(pb) != "" {
				pubStr = strings.TrimSpace(pb)
			} else if pb, ok := d["public_key"].(string); ok && strings.TrimSpace(pb) != "" {
				pubStr = strings.TrimSpace(pb)
			}

			if pkStr != "" {
				if privKey, pubKey, keyType, jti, ok := resolveEd25519PrivateKey(pkStr); ok {
					info.IsPrivateKey = true
					info.PrivKey = privKey
					info.PubKey = pubKey
					info.KeyType = keyType
					if info.Jti == "" {
						info.Jti = jti
					}
					return info
				}
			}

			targetPub := pubStr
			if targetPub == "" {
				targetPub = info.Jti
			}
			if targetPub != "" {
				if pubKey, jti, ok := resolveEd25519PublicKey(targetPub); ok {
					info.IsPublicKey = true
					info.PubKey = pubKey
					info.KeyType = "Ed25519 Public Key (JTI)"
					info.Jti = jti
					return info
				}
			}
		}
	}

	// 2. CLI block text
	if strings.Contains(tokenStr, "JTI:") || strings.Contains(tokenStr, "Private Key:") || strings.Contains(tokenStr, "Dataset Refresh Token Created:") {
		info := &refreshKeyInfo{}
		var privKeyStr, jtiStr string
		for _, line := range strings.Split(tokenStr, "\n") {
			line = strings.TrimSpace(line)
			if strings.HasPrefix(line, "JTI:") {
				jtiStr = strings.TrimSpace(strings.TrimPrefix(line, "JTI:"))
			} else if strings.HasPrefix(line, "Dataset:") {
				info.Dataset = strings.TrimSpace(strings.TrimPrefix(line, "Dataset:"))
			} else if strings.HasPrefix(line, "Private Key:") {
				privKeyStr = strings.TrimSpace(strings.TrimPrefix(line, "Private Key:"))
			} else if strings.HasPrefix(line, "Annotation:") {
				info.Annotation = strings.TrimSpace(strings.TrimPrefix(line, "Annotation:"))
			} else if strings.HasPrefix(line, "Grants:") {
				if g, err := grants.Parse(strings.TrimSpace(strings.TrimPrefix(line, "Grants:"))); err == nil {
					info.Grants = g
				}
			} else if strings.HasPrefix(line, "Solution:") {
				info.Solution = strings.TrimSpace(strings.TrimPrefix(line, "Solution:"))
			}
		}

		if privKeyStr != "" {
			if privKey, pubKey, keyType, jti, ok := resolveEd25519PrivateKey(privKeyStr); ok {
				info.IsPrivateKey = true
				info.PrivKey = privKey
				info.PubKey = pubKey
				info.KeyType = keyType
				info.Jti = jti
				if jtiStr != "" {
					info.Jti = jtiStr
				}
				return info
			}
		}

		if jtiStr != "" {
			if pubKey, jti, ok := resolveEd25519PublicKey(jtiStr); ok {
				info.IsPublicKey = true
				info.PubKey = pubKey
				info.KeyType = "Ed25519 Public Key (JTI)"
				info.Jti = jti
				return info
			}
		}
	}

	// 3. Raw key string (no dots, no whitespace)
	if !strings.Contains(tokenStr, ".") && !strings.ContainsAny(tokenStr, " \t\r\n") {
		if privKey, pubKey, keyType, jti, ok := resolveEd25519PrivateKey(tokenStr); ok {
			return &refreshKeyInfo{
				IsPrivateKey: true,
				PrivKey:      privKey,
				PubKey:       pubKey,
				KeyType:      keyType,
				Jti:          jti,
			}
		}
		if pubKey, jti, ok := resolveEd25519PublicKey(tokenStr); ok {
			return &refreshKeyInfo{
				IsPublicKey: true,
				PubKey:      pubKey,
				KeyType:     "Ed25519 Public Key (JTI)",
				Jti:         jti,
			}
		}
	}

	return nil
}
