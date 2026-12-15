package cmdproduct

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/clifuncs"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmdcall"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmddescribe"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdproduct/cmdsample"
	"github.com/spf13/cobra"
)

func cleanFuncActionName(group, id string) string {
	grpPrefix := group + "-"
	if strings.HasPrefix(id, grpPrefix) {
		return strings.TrimPrefix(id, grpPrefix)
	}
	return id
}

// New constructs the top-level 'product' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "product",
		Short: "Product domain workflows and capabilities",
		Long: `Execute, describe, and sample product domain workflows:
  i6 product <group> <action> [flags]
  i6 product <group> <action> describe
  i6 product <group> <action> sample
  i6 product list`,
	}

	// Action commands
	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmddescribe.New(ctx))
	cmd.AddCommand(cmdcall.New(ctx))
	cmd.AddCommand(cmdsample.New(ctx))

	// Hierarchical group commands
	groups := clifuncs.Groups()

	var groupNames []string
	for grp := range groups {
		groupNames = append(groupNames, grp)
	}
	sort.Strings(groupNames)

	for _, grp := range groupNames {
		grpName := grp
		groupCmd := &cobra.Command{
			Use:   grpName,
			Short: fmt.Sprintf("%s product workflows", grpName),
		}

		fns := groups[grpName]
		sort.Slice(fns, func(i, j int) bool {
			return fns[i].Id < fns[j].Id
		})

		for _, fn := range fns {
			fnCopy := fn
			fnId := fnCopy.Id
			actionName := cleanFuncActionName(grpName, fnId)

			summary := fnCopy.Summary

			specCmd := &cobra.Command{
				Use:   actionName,
				Short: summary,
			}
			specCmd.AddCommand(cmdcall.NewCallCmd(ctx, fnId))
			specCmd.AddCommand(cmddescribe.NewDescribeCmd(ctx, fnId))
			specCmd.AddCommand(cmdsample.NewSampleCmd(ctx, fnId))

			groupCmd.AddCommand(specCmd)
		}

		cmd.AddCommand(groupCmd)
	}

	return cmd
}
