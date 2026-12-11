package ingest_test

import (
	"bytes"
	"io"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgo/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitStreamItemFactories(t *testing.T) {
	t.Run("FromBytes creates stream with correct size", func(t *testing.T) {
		data := []byte("hello stream")
		item := ingest.FromBytes(data)
		require.Equal(t, int64(len(data)), item.Size)

		content, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, data, content)
	})

	t.Run("FromString creates stream with string content", func(t *testing.T) {
		str := "string payload"
		item := ingest.FromString(str)
		require.Equal(t, int64(len(str)), item.Size)

		content, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, []byte(str), content)
	})

	t.Run("FromReader wraps reader", func(t *testing.T) {
		buf := bytes.NewBufferString("buffered data")
		item := ingest.FromReader(buf, int64(buf.Len()))
		require.Equal(t, int64(13), item.Size)

		content, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, "buffered data", string(content))
	})

	t.Run("FromFile loads file with size", func(t *testing.T) {
		tmpDir, err := os.MkdirTemp("", "ingest-file-test-*")
		require.NoError(t, err)
		defer os.RemoveAll(tmpDir)

		filePath := filepath.Join(tmpDir, "test.csv")
		fileContent := "id,name\n1,alpha\n2,beta\n"
		err = os.WriteFile(filePath, []byte(fileContent), 0644)
		require.NoError(t, err)

		item, err := ingest.FromFile(filePath)
		require.NoError(t, err)
		require.Equal(t, int64(len(fileContent)), item.Size)

		readBytes, err := io.ReadAll(item.Reader)
		require.NoError(t, err)
		require.Equal(t, fileContent, string(readBytes))
	})
}
