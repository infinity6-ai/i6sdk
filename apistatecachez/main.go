//go:generate go run -C ../sdkcorez . generate --dir ../apistatecachez
package main

import (
	"context"

	"github.com/infinity6-ai/i6sdk/apistatecachez/cmdapistatecachez"
)

func main() {
	ctx := context.Background()
	rootCmd := cmdapistatecachez.Prepare(ctx)
	cmdapistatecachez.Execute(ctx, rootCmd)
}
