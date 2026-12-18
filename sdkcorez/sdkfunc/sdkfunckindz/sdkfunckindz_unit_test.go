package sdkfunckindz_test

import (
	"testing"

	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/sdkfunckindz"
	"github.com/stretchr/testify/require"
)

func TestUnitSdkFuncKindz(t *testing.T) {
	require.Equal(t, sdkfunckindz.Typ("client_infer"), sdkfunckindz.TypClientInfer)
	require.Equal(t, sdkfunckindz.Typ("client_query"), sdkfunckindz.TypClientQuery)
}
