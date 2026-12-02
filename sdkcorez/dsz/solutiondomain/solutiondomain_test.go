package solutiondomain_test

import (
	"testing"

	"github.com/infinity6-ai/gox/commonz/jsonz"
	"github.com/infinity6-ai/gox/commonz/validation/checked/tuchecked"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/domain"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solution"
	"github.com/infinity6-ai/i6sdk/sdkcorez/dsz/solutiondomain"
	"github.com/stretchr/testify/require"
)

func TestUnitChecked(t *testing.T) {
	tuchecked.Check(tuchecked.Table[*solutiondomain.SolutionDomain, solutiondomain.Value]{
		Create: func(v solutiondomain.Value) *solutiondomain.SolutionDomain {
			ret := solutiondomain.MustParse(v)
			return &ret
		},
		Valids:   []solutiondomain.Value{{Solution: solution.Relevance().Solution, Domain: domain.MustParse("fashion")}},
		Invalids: []solutiondomain.Value{{}},
	})
}

func TestUnitJson(t *testing.T) {
	require.Equal(t, "\"relevance_fashion\"", jsonz.MustFormat(solutiondomain.MustParse(solutiondomain.Value{Solution: solution.Relevance().Solution, Domain: domain.MustParse("fashion")})).String())

	require.Panics(t, func() {
		jsonz.MustFormat(new(solutiondomain.SolutionDomain))
	})
}

func TestUnitConstants(t *testing.T) {
	require.Equal(t, "relevance_fashion", solutiondomain.RelevanceFashion.String())
	require.Equal(t, "plat_plat", solutiondomain.PlatPlat.String())
	require.Equal(t, "prcbidding_margin", solutiondomain.PrcbiddingMargin.String())
	require.Equal(t, "targeting_finance", solutiondomain.TargetingFinance.String())
	require.Equal(t, "dummysolution_dummydomain", solutiondomain.DummySolutionDomain.String())

	require.Equal(t, solution.Relevance().Solution, solutiondomain.RelevanceFashion.Solution())
	require.Equal(t, domain.Fashion, solutiondomain.RelevanceFashion.Domain())
}
