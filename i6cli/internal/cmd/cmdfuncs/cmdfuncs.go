package cmdfuncs

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdcall"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmddescribe"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdsample"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

func cleanFuncActionName(group, id string) string {
	grpPrefix := group + "-"
	if strings.HasPrefix(id, grpPrefix) {
		return strings.TrimPrefix(id, grpPrefix)
	}
	return id
}

// New constructs the top-level 'funcs' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "funcs",
		Short: "Stateful SDK capability workflow functions",
		Long: `Dynamically introspect inputs, partitions, and output schemas of SDK functions and execute them:
  i6 funcs <group> <action> [flags]
  i6 funcs <group> <action> describe
  i6 funcs <group> <action> sample
  i6 funcs list`,
	}

	// Legacy / flat commands
	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmddescribe.New(ctx))
	cmd.AddCommand(cmdcall.New(ctx))
	cmd.AddCommand(cmdsample.New(ctx))

	// Hierarchical group commands
	funcs := sdkspecz.Funcs()
	groups := make(map[string][]sdkfuncz.Func)
	for _, fn := range funcs {
		if fn == nil {
			continue
		}
		grp := sdkspecz.FuncGroup(fn.SdkFuncSpec().Id)
		if grp == "" {
			grp = "relevance"
		}
		groups[grp] = append(groups[grp], fn)
	}

	var groupNames []string
	for grp := range groups {
		groupNames = append(groupNames, grp)
	}
	sort.Strings(groupNames)

	for _, grp := range groupNames {
		grpName := grp
		groupCmd := &cobra.Command{
			Use:   grpName,
			Short: fmt.Sprintf("%s capability functions", grpName),
		}

		fns := groups[grpName]
		sort.Slice(fns, func(i, j int) bool {
			return fns[i].SdkFuncSpec().Id < fns[j].SdkFuncSpec().Id
		})

		for _, fn := range fns {
			fnCopy := fn
			spec := fnCopy.SdkFuncSpec()
			fnId := spec.Id
			actionName := cleanFuncActionName(grpName, fnId)

			summary := ""
			if spec.Desc != nil {
				if d := spec.Desc(); d != nil {
					summary = d.Summary
				}
			}

			specCmd := cmdcall.NewCallCmd(ctx, fnId)
			specCmd.Use = actionName
			specCmd.Short = summary
			specCmd.AddCommand(cmddescribe.NewDescribeCmd(ctx, fnId))
			specCmd.AddCommand(cmdsample.NewSampleCmd(ctx, fnId))
			specCmd.AddCommand(cmdcall.NewCallCmd(ctx, fnId))

			groupCmd.AddCommand(specCmd)
		}

		cmd.AddCommand(groupCmd)
	}

	return cmd
}
