package ingestzupload_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/ingestz/ingestzupload"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/stretchr/testify/require"
)

func TestUnitIngestUpload(t *testing.T) {
	fn := &ingestzupload.Func{}

	t.Run("SdkFuncSpec returns expected metadata", func(t *testing.T) {
		spec := fn.SdkFuncSpec()
		require.Equal(t, "ingest-upload", spec.Id)
		require.Equal(t, "v1", spec.Version)
		require.Equal(t, sdkfuncz.TypClientIngest, spec.Typ)
	})

	t.Run("SdkFuncDataRefs returns generated schemas", func(t *testing.T) {
		refs := fn.SdkFuncDataRefs()
		require.NotNil(t, refs)
		require.NotNil(t, refs.Input)
		require.NotNil(t, refs.Partitions)
		require.NotNil(t, refs.Output)
	})

	t.Run("IngestUploadId panic guard", func(t *testing.T) {
		var id ingestzupload.IngestUploadId
		require.Panics(t, func() {
			_, _ = id.IngestUpload(t.Context(), fn)
		})
	})
}
