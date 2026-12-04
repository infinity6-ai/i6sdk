//go:generate go run github.com/infinity6-ai/i6sdk/forgez doc
//go:generate go run github.com/infinity6-ai/gox/commonz@latest staticz generate --dir stzfiles
package main

import (
	"context"
	"os"
	"os/signal"
	"syscall"

	"github.com/infinity6-ai/i6sdk/sdkdocs/cmdsdkdocs"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	rootCmd := cmdsdkdocs.Prepare(ctx)
	cmdsdkdocs.Execute(ctx, rootCmd)
}
