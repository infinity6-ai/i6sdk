package cmdapis

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/routez/apiz"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdcall"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmddescribe"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdlist"
	"github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdsample"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

func cleanApiActionName(group, id string) string {
	for _, p := range []string{"dsz-api-", "dsz-", "user-api-", "user-", "ingestz-api-", "ingestz-", "pipez-", "tfz-api-", "tfz-"} {
		if strings.HasPrefix(id, p) {
			return strings.TrimPrefix(id, p)
		}
	}
	return strings.TrimPrefix(id, group+"-")
}

// New constructs the top-level 'apis' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "apis",
		Short: "Stateless platform HTTP microservice RPC APIs",
		Long: `Catalog, introspect schema descriptors, and invoke any platform HTTP microservice API:
  i6 apis <group> <endpoint> [flags]
  i6 apis <group> <endpoint> describe
  i6 apis <group> <endpoint> sample
  i6 apis list`,
	}

	// Legacy / flat commands
	cmd.AddCommand(cmdlist.New(ctx))
	cmd.AddCommand(cmddescribe.New(ctx))
	cmd.AddCommand(cmdcall.New(ctx))
	cmd.AddCommand(cmdsample.New(ctx))

	// Hierarchical group commands
	apis := sdkspecz.Apis()
	groups := make(map[string][]apiz.Api)
	for _, a := range apis {
		if a == nil {
			continue
		}
		grp := sdkspecz.ApiGroup(a.ApiSpec().Id)
		if grp == "" {
			grp = "dataset"
		}
		groups[grp] = append(groups[grp], a)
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
			Short: fmt.Sprintf("%s service APIs", grpName),
		}

		apiList := groups[grpName]
		sort.Slice(apiList, func(i, j int) bool {
			return apiList[i].ApiSpec().Id < apiList[j].ApiSpec().Id
		})

		for _, a := range apiList {
			aCopy := a
			spec := aCopy.ApiSpec()
			apiId := spec.Id
			actionName := cleanApiActionName(grpName, apiId)

			summary := ""
			if spec.Desc != nil {
				if d := spec.Desc(); d != nil {
					summary = d.Summary
				}
			}

			specCmd := cmdcall.NewCallCmd(ctx, apiId)
			specCmd.Use = actionName
			specCmd.Short = summary
			specCmd.AddCommand(cmddescribe.NewDescribeCmd(ctx, apiId))
			specCmd.AddCommand(cmdsample.NewSampleCmd(ctx, apiId))
			specCmd.AddCommand(cmdcall.NewCallCmd(ctx, apiId))

			groupCmd.AddCommand(specCmd)
		}

		cmd.AddCommand(groupCmd)
	}

	return cmd
}
