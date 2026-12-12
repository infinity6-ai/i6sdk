package client

import (
	"strings"
)

type authSkipKey struct{}

func isAuthBypassPath(path string) bool {
	clean := strings.Trim(path, "/")
	return clean == "api/userz/token/check" ||
		clean == "api/userz/auth/google" ||
		clean == "api/userz/auth/signin/password" ||
		clean == "api/userz/auth/signup/password" ||
		clean == "api/userz/auth/password/reset" ||
		clean == "api/userz/auth/device/code" ||
		clean == "api/userz/auth/device/token" ||
		clean == "api/userz/auth/exchange" ||
		clean == "api/userz/refresh-user" ||
		clean == "api/userz/refresh-dataset" ||
		clean == "api/userz/conf/settings.json"
}

func extractDatasetFromPath(path string) string {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	for i, p := range parts {
		if p == "dataset" && i+1 < len(parts) {
			return parts[i+1]
		}
	}
	return ""
}
