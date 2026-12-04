package main

import (
	"context"

	"github.com/infinity6-ai/i6sdk/sdkdocs/cmdsdkdocs"
)

func main() {
	ctx := context.Background()
	rootCmd := cmdsdkdocs.Prepare(ctx)
	cmdsdkdocs.Execute(ctx, rootCmd)
}
