package cmdbeta

import (
	"context"
	"fmt"
	"sort"
	"strings"

	"github.com/infinity6-ai/gox/routez/apiz"
	cmdapicall "github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdcall"
	cmdapidescribe "github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmddescribe"
	cmdapisample "github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdapis/cmdsample"
	cmdcall "github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdcall"
	cmddescribe "github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmddescribe"
	cmdsample "github.com/infinity6-ai/i6sdk/i6cli/internal/cmd/cmdfuncs/cmdsample"
	"github.com/infinity6-ai/i6sdk/sdkcorez/sdkfuncz"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/spf13/cobra"
)

// New constructs the top-level 'beta' command.
func New(ctx context.Context) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "beta",
		Short: "Hierarchical next-generation command interface for APIs and Funcs",
		Long: `The beta command tree introduces an intuitive, object-oriented CLI syntax mirroring the SDK's Two-Pillar architecture:
  i6 beta apis <group> <endpoint> [call|describe|sample]
  i6 beta funcs <group> <action> [call|describe|sample]`,
	}

	cmd.AddCommand(newBetaApis(ctx))
	cmd.AddCommand(newBetaFuncs(ctx))

	return cmd
}

func cleanFuncActionName(group, id string) string {
	prodPrefix := "product-" + group + "-"
	if strings.HasPrefix(id, prodPrefix) {
		return strings.TrimPrefix(id, prodPrefix)
	}
	grpPrefix := group + "-"
	if strings.HasPrefix(id, grpPrefix) {
		return strings.TrimPrefix(id, grpPrefix)
	}
	return id
}

func cleanApiActionName(group, id string) string {
	for _, p := range []string{"dsz-api-", "dsz-", "user-api-", "user-", "ingestz-api-", "ingestz-", "pipez-", "tfz-api-", "tfz-"} {
		if strings.HasPrefix(id, p) {
			return strings.TrimPrefix(id, p)
		}
	}
	return strings.TrimPrefix(id, group+"-")
}

func newBetaFuncs(ctx context.Context) *cobra.Command {
	funcsCmd := &cobra.Command{
		Use:   "funcs",
		Short: "Stateful SDK capability workflow functions",
		Long:  `Hierarchical access to universal stateful capabilities (auth, dash, infer, ingest, tokens, relevance).`,
	}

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

		funcsCmd.AddCommand(groupCmd)
	}

	return funcsCmd
}

func newBetaApis(ctx context.Context) *cobra.Command {
	apisCmd := &cobra.Command{
		Use:   "apis",
		Short: "Stateless platform HTTP microservice RPC APIs",
		Long:  `Hierarchical access to platform backend microservices (dataset, ingest, pipe, tf, user).`,
	}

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

			specCmd := cmdapicall.NewCallCmd(ctx, apiId)
			specCmd.Use = actionName
			specCmd.Short = summary
			specCmd.AddCommand(cmdapidescribe.NewDescribeCmd(ctx, apiId))
			specCmd.AddCommand(cmdapisample.NewSampleCmd(ctx, apiId))
			specCmd.AddCommand(cmdapicall.NewCallCmd(ctx, apiId))

			groupCmd.AddCommand(specCmd)
		}

		apisCmd.AddCommand(groupCmd)
	}

	return apisCmd
}
