module github.com/infinity6-ai/i6sdk/sdkgo

go 1.26.1

require (
	github.com/google/uuid v1.6.0
	github.com/infinity6-ai/gox/commonz v0.0.88
	github.com/infinity6-ai/gox/fsz v0.0.88
	github.com/infinity6-ai/gox/httpz v0.0.88
	github.com/infinity6-ai/gox/routez v0.0.88
	github.com/infinity6-ai/i6sdk/apidatasetz v0.0.36
	github.com/infinity6-ai/i6sdk/apiingestz v0.0.36
	github.com/infinity6-ai/i6sdk/apitfz v0.0.36
	github.com/infinity6-ai/i6sdk/apiuserz v0.0.36
	github.com/infinity6-ai/i6sdk/sdkcorez v0.0.36
	github.com/infinity6-ai/i6sdk/sdkspecz v0.0.36
	github.com/infinity6-ai/i6sdk/versionz v0.0.36
	github.com/spf13/cobra v1.10.2
	github.com/stretchr/testify v1.12.1
	modernc.org/sqlite v1.36.0
)

replace github.com/infinity6-ai/i6sdk/apidatasetz => ../apidatasetz

replace github.com/infinity6-ai/i6sdk/apiingestz => ../apiingestz

replace github.com/infinity6-ai/i6sdk/apipipez => ../apipipez

replace github.com/infinity6-ai/i6sdk/apitfz => ../apitfz

replace github.com/infinity6-ai/i6sdk/apiuserz => ../apiuserz

replace github.com/infinity6-ai/i6sdk/forgez => ../forgez

replace github.com/infinity6-ai/i6sdk/i6cli => ../i6cli

replace github.com/infinity6-ai/i6sdk/mold => ../mold

replace github.com/infinity6-ai/i6sdk/sdkcorez => ../sdkcorez

replace github.com/infinity6-ai/i6sdk/sdkpy => ../sdkpy

replace github.com/infinity6-ai/i6sdk/sdkspecz => ../sdkspecz

replace github.com/infinity6-ai/i6sdk/sdkweb => ../sdkweb

replace github.com/infinity6-ai/i6sdk/versionz => ../versionz
