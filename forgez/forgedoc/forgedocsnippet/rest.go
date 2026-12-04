package forgedocsnippet

import (
	"encoding/json"
	"fmt"
	"maps"
	"net/url"
	"regexp"
	"slices"
	"strconv"
	"strings"

	"github.com/infinity6-ai/gox/routez/apispecz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/speclabels/speclabeltokentype"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

// restPathParamRe matches {name} and {name...} in an API path.
var restPathParamRe = regexp.MustCompile(`\{([A-Za-z0-9_]+)(\.\.\.)?\}`)

// header is one request header line.
type header struct {
	name  string
	value string
}

// restReq is a resolved REST request, written as curl and as raw HTTP.
type restReq struct {
	method  string
	baseUrl string // scheme and host, no trailing slash
	path    string // escaped path with query, starting with "/"
	headers []header
	body    string // indented JSON, or empty
}

// servUrl returns the default URL of an SDK service, from sdkspecz.DefaultConfig().
func servUrl(servName string) (string, bool) {
	urls := sdkspecz.DefaultConfig().Urls
	switch servName {
	case "decsuite":
		return urls.Decsuite, true
	case "tfinfer":
		return urls.Tfinfer, true
	case "userz":
		return urls.Userz, true
	}
	return "", false
}

// rest resolves api into a REST request from its samples. A gap is recorded when the service URL is unknown.
func (c *Collector) rest(api *apispecz.Api, req []field) (restReq, bool) {
	var labels map[string]string
	if api.Spec.Desc != nil {
		labels = api.Spec.Desc.Labels
	}
	servName := labels["servname"]
	if servName == "" {
		servName = "decsuite"
	}
	base, ok := servUrl(servName)
	if !ok || base == "" {
		c.Gaps = append(c.Gaps, fmt.Sprintf("api %s: no default url for service %q", api.Spec.Id, servName))
		return restReq{}, false
	}

	sample := map[string]any{}
	for _, f := range req {
		sample[f.name] = f.value
	}
	params, _ := sample["params"].(map[string]any)
	query, _ := sample["query"].(map[string]any)
	sampleHeaders, _ := sample["headers"].(map[string]any)

	r := restReq{
		method:  strings.ToUpper(api.Spec.Method),
		baseUrl: strings.TrimSuffix(base, "/"),
		path:    restPath(api.Spec.Path, params) + restQuery(query),
	}

	token := tokenPlaceholder(labels[speclabeltokentype.Key])
	auth := token != ""
	for _, k := range slices.Sorted(maps.Keys(sampleHeaders)) {
		name := headerName(k)
		if strings.EqualFold(name, "authorization") {
			auth = true
			continue
		}
		value := restScalar(sampleHeaders[k])
		if value == "" {
			value = "<" + k + ">"
		}
		r.headers = append(r.headers, header{name, value})
	}
	if auth {
		if token == "" {
			token = "$I6_TOKEN"
		}
		r.headers = append([]header{{"Authorization", "Bearer " + token}}, r.headers...)
	}

	if payload, ok := sample["payload"]; ok {
		bs, err := json.MarshalIndent(payload, "", "  ")
		if err == nil {
			r.body = string(bs)
			r.headers = append(r.headers, header{"Content-Type", "application/json"})
		}
	}
	return r, true
}

// headerName writes a schema header key as the HTTP header name, as gox routez does (Json2HeaderName).
func headerName(k string) string {
	return strings.ReplaceAll(k, "_", "-")
}

// tokenPlaceholder returns the shell variable for the token a token_types label asks for, or "" for no token.
func tokenPlaceholder(tokenTypes string) string {
	if tokenTypes == "" || tokenTypes == speclabeltokentype.None {
		return ""
	}
	types := speclabeltokentype.Split(tokenTypes)
	if len(types) == 1 {
		return "$I6_" + strings.ToUpper(types[0]) + "_TOKEN"
	}
	return "$I6_TOKEN"
}

// restPath fills path params from the sample. {name} is escaped as one segment; {name...} keeps its "/".
// An empty sample value is shown as <name>, so the path keeps its shape.
func restPath(path string, params map[string]any) string {
	if !strings.HasPrefix(path, "/") {
		path = "/" + path
	}
	return restPathParamRe.ReplaceAllStringFunc(path, func(m string) string {
		sub := restPathParamRe.FindStringSubmatch(m)
		v := restScalar(params[sub[1]])
		if v == "" {
			return "<" + sub[1] + ">"
		}
		if sub[2] == "..." {
			parts := strings.Split(v, "/")
			for i, p := range parts {
				parts[i] = url.PathEscape(p)
			}
			return strings.Join(parts, "/")
		}
		return url.PathEscape(v)
	})
}

// restQuery encodes the query sample like the JS invoker: lists repeat the key, objects are JSON, nulls are skipped.
func restQuery(query map[string]any) string {
	var parts []string
	for _, k := range slices.Sorted(maps.Keys(query)) {
		v := query[k]
		if v == nil {
			continue
		}
		items, ok := v.([]any)
		if !ok {
			items = []any{v}
		}
		for _, item := range items {
			parts = append(parts, url.QueryEscape(k)+"="+url.QueryEscape(restScalar(item)))
		}
	}
	if len(parts) == 0 {
		return ""
	}
	return "?" + strings.Join(parts, "&")
}

// restScalar writes a sample value as text, like JS String(v) for scalars and JSON.stringify(v) for objects and lists.
func restScalar(v any) string {
	switch val := v.(type) {
	case nil:
		return ""
	case string:
		return val
	case bool:
		return strconv.FormatBool(val)
	case float64:
		return strconv.FormatFloat(val, 'f', -1, 64)
	case float32:
		return strconv.FormatFloat(float64(val), 'f', -1, 32)
	case int, int8, int16, int32, int64, uint, uint8, uint16, uint32, uint64:
		return fmt.Sprint(val)
	default:
		bs, err := json.Marshal(val)
		if err != nil {
			return fmt.Sprint(val)
		}
		return string(bs)
	}
}

// curl writes r as a curl command.
func (r restReq) curl() string {
	var lines []string
	lines = append(lines, fmt.Sprintf("curl -X %s %s", r.method, shellQuote(r.baseUrl+r.path)))
	for _, h := range r.headers {
		// Double quotes so $I6_..._TOKEN expands.
		lines = append(lines, "  -H "+shellDoubleQuote(h.name+": "+h.value))
	}
	if r.body != "" {
		lines = append(lines, "  -d "+shellQuote(r.body))
	}
	return strings.Join(lines, " \\\n") + "\n"
}

// http writes r as a raw HTTP/1.1 request.
func (r restReq) http() string {
	var b strings.Builder
	fmt.Fprintf(&b, "%s %s HTTP/1.1\n", r.method, r.path)
	host := r.baseUrl
	if u, err := url.Parse(r.baseUrl); err == nil && u.Host != "" {
		host = u.Host
	}
	fmt.Fprintf(&b, "Host: %s\n", host)
	for _, h := range r.headers {
		fmt.Fprintf(&b, "%s: %s\n", h.name, h.value)
	}
	if r.body != "" {
		b.WriteString("\n")
		b.WriteString(r.body)
		b.WriteString("\n")
	}
	return b.String()
}

// shellQuote wraps s in single quotes for a POSIX shell.
func shellQuote(s string) string {
	return "'" + strings.ReplaceAll(s, "'", `'\''`) + "'"
}

// shellDoubleQuote wraps s in double quotes, escaping what a POSIX shell would expand except $.
func shellDoubleQuote(s string) string {
	r := strings.NewReplacer(`\`, `\\`, `"`, `\"`, "`", "\\`")
	return `"` + r.Replace(s) + `"`
}
