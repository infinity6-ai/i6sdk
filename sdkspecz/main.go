//go:generate go run . generate
package main

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkspecz/cmdsdkspecz"
)

func main() {
	ctx := context.Background()
	rootCmd := cmdsdkspecz.Prepare(ctx)
	cmdsdkspecz.Execute(ctx, rootCmd)
}
