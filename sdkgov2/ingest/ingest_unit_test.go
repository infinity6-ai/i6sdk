package ingest_test

import (
	"strings"
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkgov2/ingest"
	"github.com/stretchr/testify/require"
)

func TestUnitIngestStreams(t *testing.T) {
	t.Run("FromReader wraps io.Reader with size", func(t *testing.T) {
		r := strings.NewReader("sample-data")
		st := ingest.FromReader(r, 11)
		require.Equal(t, int64(11), st.Size)
		require.NotNil(t, st.Reader)
	})

	t.Run("FromBytes wraps byte slice with length", func(t *testing.T) {
		b := []byte("hello-ingest")
		st := ingest.FromBytes(b)
		require.Equal(t, int64(len(b)), st.Size)
		require.NotNil(t, st.Reader)
	})

	t.Run("FromString wraps string content", func(t *testing.T) {
		st := ingest.FromString("test-string")
		require.Equal(t, int64(11), st.Size)
	})
}
