package statecachename

import (
	"fmt"
	"regexp"

	"github.com/infinity6-ai/gox/commonz/constraintz/optionalz"
	"github.com/infinity6-ai/gox/commonz/errorz"
	"github.com/infinity6-ai/gox/commonz/validation"
	"github.com/infinity6-ai/gox/commonz/validation/checked"
	"github.com/infinity6-ai/gox/schemaz/typeastz"
)

var validator = regexp.MustCompile(`^[a-z0-9][a-z0-9_\-]{1,62}[a-z0-9]$`)

// Name represents a validated state cache objective or custom identifier.
type Name checked.Value[string]

// StateCacheName is an alias for Name.
type StateCacheName = Name

// Builtin defines the metadata and default configuration for a pre-registered cache.
type Builtin struct {
	Name       Name `json:"name"`
	MaxRows    int  `json:"max_rows"`
	MaxRowSize int  `json:"max_row_size"`
}

var (
	// RelevanceFashionUnavailableSkus identifies the default cache line for out-of-stock / unavailable SKUs in relevance fashion.
	RelevanceFashionUnavailableSkus = MustParse("relevance_fashion_unavailable_skus")
)

var builtins = map[string]Builtin{
	RelevanceFashionUnavailableSkus.String(): {
		Name:       RelevanceFashionUnavailableSkus,
		MaxRows:    100_000,
		MaxRowSize: 10_000,
	},
}

// LookupBuiltin checks if a given cache Name matches a pre-registered builtin cache.
func LookupBuiltin(name Name) (Builtin, bool) {
	if !name.Optional().IsPresent() {
		return Builtin{}, false
	}
	b, ok := builtins[name.String()]
	return b, ok
}

// LookupBuiltinString checks if a given raw string matches a pre-registered builtin cache.
func LookupBuiltinString(raw string) (Builtin, bool) {
	b, ok := builtins[raw]
	return b, ok
}

// Builtins returns a slice of all registered builtin cache specifications.
func Builtins() []Builtin {
	res := make([]Builtin, 0, len(builtins))
	for _, b := range builtins {
		res = append(res, b)
	}
	return res
}

func (*Name) JSType() string {
	return typeastz.TypString
}

func (d Name) Optional() optionalz.Optional[string] {
	return checked.Value[string](d).Optional()
}

func (d Name) Get() string {
	return checked.Value[string](d).Get()
}

func (d Name) String() string {
	return d.Get()
}

func (d Name) MarshalJSON() ([]byte, error) {
	return checked.Marshal[string](d)
}

func (d *Name) UnmarshalJSON(data []byte) error {
	return checked.Unmarshal(d, data)
}

func (d Name) Validate(v string) error {
	if err := validation.StrNotEmpty(v, "StateCacheName cannot be empty"); err != nil {
		return err
	}
	if err := validation.RegexMatch(validator, v, "StateCacheName"); err != nil {
		return fmt.Errorf("invalid StateCacheName %q: must match %s", v, validator.String())
	}
	return nil
}

func Parse(id string) (Name, error) {
	var ret Name
	err := checked.Set(&ret, id)
	return ret, err
}

func MustParse(id string) Name {
	ret, err := Parse(id)
	errorz.Check(err)
	return ret
}
