package apisgen_test

import (
	"fmt"
	"os"
	"path/filepath"
	"testing"

	"github.com/infinity6-ai/i6sdk/mold/apisgen"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
	"github.com/stretchr/testify/require"
)

func TestUnitGoRefs(t *testing.T) {
	dir := t.TempDir()
	require.NoError(t, os.WriteFile(filepath.Join(dir, "apis.go"), []byte(`package sdkspecz

import (
	"context"

	"example.com/apiuserz/userapiauthme"
	"example.com/routez/routezsamplefraction"
)

type UserApis struct {
	userapiauthme.UserAuthMeId

	Invoker ApiInvokerFunc
}

type SdkApis struct {
	user *UserApis
}

func (a *SdkApis) RoutezSampleFraction(ctx context.Context, api *routezsamplefraction.FractionApi) (int, error) {
	return 0, nil
}
`), 0o644))
	require.NoError(t, os.WriteFile(filepath.Join(dir, "sdkfuncs.go"), []byte(`package sdkspecz

import (
	"example.com/authz/authzme"
	fbt "example.com/inferz/inferzrelevancefashionfbt"
)

type AuthFuncs struct {
	authzme.AuthMeId
}

type RelevanceFuncs struct {
	fbt.RelevanceFashionFbtV1Id
}
`), 0o644))

	refs, err := apisgen.GoRefs(dir)
	require.NoError(t, err)
	require.ElementsMatch(t, []apisgen.GoRef{
		{Kind: "api", Group: "User", Method: "AuthMe", FullMethod: "UserAuthMe", Pkg: "userapiauthme", PkgPath: "example.com/apiuserz/userapiauthme", Type: "Api"},
		{Kind: "api", Method: "RoutezSampleFraction", FullMethod: "RoutezSampleFraction", Pkg: "routezsamplefraction", PkgPath: "example.com/routez/routezsamplefraction", Type: "FractionApi"},
		{Kind: "func", Group: "Auth", Method: "Me", FullMethod: "AuthMe", Pkg: "authzme", PkgPath: "example.com/authz/authzme", Type: "Func"},
		{Kind: "func", Group: "Relevance", Method: "FashionFbtV1", FullMethod: "RelevanceFashionFbtV1", Pkg: "fbt", PkgPath: "example.com/inferz/inferzrelevancefashionfbt", Type: "Func"},
	}, refs)
}

func TestUnitGoRefsMissingFile(t *testing.T) {
	_, err := apisgen.GoRefs(t.TempDir())
	require.Error(t, err)
}

// TestUnitGoRefsSdkspecz reads the real sdkspecz package and checks a few known methods.
func TestUnitGoRefsSdkspecz(t *testing.T) {
	refs, err := apisgen.GoRefs(filepath.Join("..", "..", "sdkspecz", "sdkspecz"))
	require.NoError(t, err)
	byFull := map[string]apisgen.GoRef{}
	for _, r := range refs {
		_, dup := byFull[r.Kind+":"+r.FullMethod]
		require.False(t, dup, "duplicate %s %s", r.Kind, r.FullMethod)
		byFull[r.Kind+":"+r.FullMethod] = r
	}
	require.Equal(t, "User", byFull["api:UserAuthMe"].Group)
	require.Equal(t, "AuthMe", byFull["api:UserAuthMe"].Method)
	require.Equal(t, "userapiauthme", byFull["api:UserAuthMe"].Pkg)
	require.Equal(t, "", byFull["api:RoutezSampleFraction"].Group)
	require.Equal(t, "Me", byFull["func:AuthMe"].Method)
}

func TestUnitSpecId(t *testing.T) {
	type testScenario struct {
		name    string
		files   map[string]string
		want    string
		wantErr string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		dir := t.TempDir()
		for name, content := range s.files {
			require.NoError(t, os.WriteFile(filepath.Join(dir, name), []byte(content), 0o644))
		}
		got, err := apisgen.SpecId(dir)
		if s.wantErr != "" {
			require.ErrorContains(t, err, s.wantErr)
			return
		}
		require.NoError(t, err)
		require.Equal(t, s.want, got)
	}

	scenarios := []testScenario{
		{
			name: "generated assignment",
			files: map[string]string{"a.donotedit.go": `package a
func (d *Api) ApiSpec() Spec { spec := d.ApiRoute(); if spec.Id == "" { spec.Id = "user-auth-me" }; return spec }`},
			want: "user-auth-me",
		},
		{
			name: "struct literal and assignment agree",
			files: map[string]string{
				"a.go":           `package a; var s = Spec{Id: "auth-me", UserId: "x"}`,
				"a.donotedit.go": `package a; func f(spec *Spec) { spec.Id = "auth-me" }`,
			},
			want: "auth-me",
		},
		{
			name:  "test files are ignored",
			files: map[string]string{"a.go": `package a; var s = Spec{Id: "real"}`, "a_test.go": `package a; var t = Spec{Id: "other"}`},
			want:  "real",
		},
		{
			name:    "no id",
			files:   map[string]string{"a.go": `package a; var s = Spec{Name: "x"}`},
			wantErr: "no spec id",
		},
		{
			name:    "two ids",
			files:   map[string]string{"a.go": `package a; var s = Spec{Id: "x"}; var u = Spec{Id: "y"}`},
			wantErr: "more than one spec id",
		},
	}
	for _, s := range scenarios {
		t.Run(s.name, func(t *testing.T) { check(t, s) })
	}
}

// TestUnitGoRefsCoverSdkspecz checks that every API and SDK function in sdkspecz has exactly one Go method, matched by spec id.
func TestUnitGoRefsCoverSdkspecz(t *testing.T) {
	refs, err := apisgen.GoRefsWithSpecIds(filepath.Join("..", "..", "sdkspecz", "sdkspecz"))
	require.NoError(t, err)

	count := map[string]int{}
	for _, r := range refs {
		count[r.Kind+":"+r.SpecId]++
	}
	var gaps []string
	for _, api := range sdkspecz.Apis() {
		if k := "api:" + api.ApiSpec().Id; count[k] != 1 {
			gaps = append(gaps, fmt.Sprintf("%s has %d go methods", k, count[k]))
		}
	}
	for _, fn := range sdkspecz.Funcs() {
		if k := "func:" + fn.SdkFuncSpec().Id; count[k] != 1 {
			gaps = append(gaps, fmt.Sprintf("%s has %d go methods", k, count[k]))
		}
	}
	require.Empty(t, gaps)
	require.Equal(t, len(sdkspecz.Apis())+len(sdkspecz.Funcs()), len(refs), "go methods without a model item")
}
