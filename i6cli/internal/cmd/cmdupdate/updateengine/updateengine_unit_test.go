package updateengine_test

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdupdate/updateengine"
	"github.com/stretchr/testify/require"
)

func createTestTarGz(t *testing.T, filename string, content []byte) []byte {
	var buf bytes.Buffer
	gzw := gzip.NewWriter(&buf)
	tw := tar.NewWriter(gzw)

	hdr := &tar.Header{
		Name: filename,
		Mode: 0755,
		Size: int64(len(content)),
	}
	require.NoError(t, tw.WriteHeader(hdr))
	_, err := tw.Write(content)
	require.NoError(t, err)
	require.NoError(t, tw.Close())
	require.NoError(t, gzw.Close())

	return buf.Bytes()
}

func createTestZip(t *testing.T, filename string, content []byte) []byte {
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)

	w, err := zw.Create(filename)
	require.NoError(t, err)
	_, err = w.Write(content)
	require.NoError(t, err)
	require.NoError(t, zw.Close())

	return buf.Bytes()
}

func computeSha256(data []byte) string {
	h := sha256.New()
	h.Write(data)
	return hex.EncodeToString(h.Sum(nil))
}

func TestUnitUpdateEngine(t *testing.T) {
	t.Run("ResolveChannel correctly maps targets", func(t *testing.T) {
		require.Equal(t, updateengine.ChannelEdge, updateengine.ResolveChannel("edge"))
		require.Equal(t, updateengine.ChannelLatest, updateengine.ResolveChannel("latest"))
		require.Equal(t, "v0.0.50", updateengine.ResolveChannel("v0.0.50"))
		require.Equal(t, "v0.0.50", updateengine.ResolveChannel("0.0.50"))
	})

	t.Run("ResolveAssetURL constructs correct GitHub Releases URLs", func(t *testing.T) {
		require.Equal(t, "https://github.com/infinity6-ai/i6sdk/releases/latest/download/version.json",
			updateengine.ResolveAssetURL("latest", "version.json"))
		require.Equal(t, "https://github.com/infinity6-ai/i6sdk/releases/download/edge/version.json",
			updateengine.ResolveAssetURL("edge", "version.json"))
		require.Equal(t, "https://github.com/infinity6-ai/i6sdk/releases/download/v0.0.50/version.json",
			updateengine.ResolveAssetURL("v0.0.50", "version.json"))
		require.Equal(t, "https://github.com/infinity6-ai/i6sdk/releases/download/v0.0.50/i6-linux-amd64.tar.gz",
			updateengine.ResolveAssetURL("0.0.50", "i6-linux-amd64.tar.gz"))
	})

	t.Run("ExtractBinary extracts from tar.gz", func(t *testing.T) {
		expectedContent := []byte("#!/bin/sh\necho ok")
		archive := createTestTarGz(t, "i6", expectedContent)

		extracted, err := updateengine.ExtractBinary(archive, "i6-linux-amd64.tar.gz")
		require.NoError(t, err)
		require.Equal(t, expectedContent, extracted)
	})

	t.Run("ExtractBinary extracts from zip", func(t *testing.T) {
		expectedContent := []byte("binary-exe-bytes")
		archive := createTestZip(t, "i6.exe", expectedContent)

		extracted, err := updateengine.ExtractBinary(archive, "i6-windows-amd64.zip")
		require.NoError(t, err)
		require.Equal(t, expectedContent, extracted)
	})

	t.Run("FetchManifest and DownloadAndVerify work end-to-end", func(t *testing.T) {
		dummyContent := []byte("i6-binary-v0.0.999")
		tarBytes := createTestTarGz(t, "i6", dummyContent)
		tarHash := computeSha256(tarBytes)

		targetKey := updateengine.TargetKey()

		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/latest/version.json" {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(updateengine.Manifest{
					Version: "v0.0.999",
					Commit:  "abcdef1",
					Date:    "2026-11-30T12:00:00Z",
					Targets: map[string]updateengine.TargetAsset{
						targetKey: {
							Archive: "i6-target.tar.gz",
							Sha256:  tarHash,
						},
					},
				})
				return
			}
			if r.URL.Path == "/latest/i6-target.tar.gz" {
				w.Header().Set("Content-Type", "application/gzip")
				_, _ = w.Write(tarBytes)
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		ctx := t.Context()
		manifest, err := updateengine.FetchManifest(ctx, updateengine.ChannelLatest)
		require.NoError(t, err)
		require.Equal(t, "v0.0.999", manifest.Version)
		require.Contains(t, manifest.Targets, targetKey)

		downloaded, err := updateengine.DownloadAndVerify(ctx, updateengine.ChannelLatest, manifest.Targets[targetKey])
		require.NoError(t, err)
		require.Equal(t, tarBytes, downloaded)

		binary, err := updateengine.ExtractBinary(downloaded, "i6-target.tar.gz")
		require.NoError(t, err)
		require.Equal(t, dummyContent, binary)
	})

	t.Run("DownloadAndVerify prioritizes and decodes .base64.txt archive", func(t *testing.T) {
		dummyContent := []byte("i6-binary-base64-test")
		tarBytes := createTestTarGz(t, "i6", dummyContent)
		tarHash := computeSha256(tarBytes)
		b64Content := hex.EncodeToString(tarBytes) // wait, base64!
		_ = b64Content

		var b64Buf bytes.Buffer
		encoder := base64.NewEncoder(base64.StdEncoding, &b64Buf)
		_, _ = encoder.Write(tarBytes)
		_ = encoder.Close()

		targetKey := updateengine.TargetKey()

		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/latest/i6-target.tar.gz.base64.txt" {
				w.Header().Set("Content-Type", "text/plain")
				_, _ = w.Write(b64Buf.Bytes())
				return
			}
			http.NotFound(w, r)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		ctx := t.Context()
		downloaded, err := updateengine.DownloadAndVerify(ctx, updateengine.ChannelLatest, updateengine.TargetAsset{
			Archive:    "i6-target.tar.gz",
			Base64File: "i6-target.tar.gz.base64.txt",
			Sha256:     tarHash,
		})
		require.NoError(t, err)
		require.Equal(t, tarBytes, downloaded)

		binary, err := updateengine.ExtractBinary(downloaded, "i6-target.tar.gz")
		require.NoError(t, err)
		require.Equal(t, dummyContent, binary)
		_ = targetKey
	})

	t.Run("DownloadAndVerify rejects checksum mismatch", func(t *testing.T) {
		corruptedContent := []byte("corrupted")
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			_, _ = w.Write(corruptedContent)
		}))
		defer srv.Close()

		t.Setenv("I6_CLI_UPDATE_URL", srv.URL)

		_, err := updateengine.DownloadAndVerify(t.Context(), updateengine.ChannelLatest, updateengine.TargetAsset{
			Archive: "i6.tar.gz",
			Sha256:  "0000000000000000000000000000000000000000000000000000000000000000",
		})
		require.Error(t, err)
		require.Contains(t, err.Error(), "checksum mismatch")
	})

	t.Run("ExtractCommit extracts commit from edge and build strings", func(t *testing.T) {
		require.Equal(t, "cc3cd2a", updateengine.ExtractCommit("v0.0.55-edge.cc3cd2a"))
		require.Equal(t, "cc3cd2a", updateengine.ExtractCommit("v0.0.55-edge.cc3cd2a+dirty"))
		require.Equal(t, "abcdef1", updateengine.ExtractCommit("v0.0.55+abcdef1"))
		require.Equal(t, "", updateengine.ExtractCommit("v0.0.55"))
		require.Equal(t, "", updateengine.ExtractCommit(""))
	})

	t.Run("IsUpdateAvailable detects edge and version transitions", func(t *testing.T) {
		// Nil manifest
		require.False(t, updateengine.IsUpdateAvailable("v0.0.55", nil, "latest"))

		// Version difference on latest channel
		manifestLatestNewer := &updateengine.Manifest{Version: "v0.0.56"}
		require.True(t, updateengine.IsUpdateAvailable("v0.0.55", manifestLatestNewer, "latest"))

		// Same version on latest channel
		manifestLatestSame := &updateengine.Manifest{Version: "v0.0.55"}
		require.False(t, updateengine.IsUpdateAvailable("v0.0.55", manifestLatestSame, "latest"))

		// Edge build updating to newer edge commit with same base version
		manifestEdgeNewCommit := &updateengine.Manifest{
			Version: "v0.0.55-edge.f5e89a1",
			Commit:  "f5e89a1",
		}
		require.True(t, updateengine.IsUpdateAvailable("v0.0.55-edge.cc3cd2a", manifestEdgeNewCommit, "edge"))

		// Edge build already at same edge commit
		manifestEdgeSameCommit := &updateengine.Manifest{
			Version: "v0.0.55-edge.cc3cd2a",
			Commit:  "cc3cd2a",
		}
		require.False(t, updateengine.IsUpdateAvailable("v0.0.55-edge.cc3cd2a", manifestEdgeSameCommit, "edge"))

		// Pinned / edge manifest with matching Version string but differing Commit field
		manifestEdgeCommitMismatch := &updateengine.Manifest{
			Version: "v0.0.55",
			Commit:  "f5e89a1",
		}
		require.True(t, updateengine.IsUpdateAvailable("v0.0.55-edge.cc3cd2a", manifestEdgeCommitMismatch, "edge"))
	})
}
