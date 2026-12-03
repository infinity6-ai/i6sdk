#!/bin/bash -e

[ "$I6DEV_DEBUG" != "true" ] || eval "$(i6dev meta debug i6sdk-build I6DEV_DEBUG)"

function cmd_comps_list() {
  echo "versionz"
  echo "sdkcorez"
  echo "apiuserz"
  echo "apidatasetz"
  echo "apiingestz"
  echo "apipipez"
  echo "apitfz"
  echo "sdkspecz"
  echo "mold"
  echo "forgez"
  echo "sdkgo"
  echo "i6cli"
  echo "sdkweb"
  echo "sdkpy"
}

function cmd_comps_exec() {
  local _k=""
  cmd_comps_list | while read _k; do
    (cd "$_k" && "$@")
  done
}

function cmd_comps_run() {
  local _k=""
  cmd_comps_list | while read _k; do
    ./comp.sh "$_k" "$@"
  done
}

function cmd_work_init() {
  [ ! -f go.work.sum ] || rm go.work.sum
  [ ! -f go.work ] || rm go.work
  cat <<EOF > go.work
go 1.26.1

use (
$(cmd_comps_list | sed 's/^/\t.\//')
)

replace (
	github.com/infinity6-ai/i6sdk/sdkspecz v0.0.36 => ./sdkspecz
)
EOF
}

function cmd_clean() {
  cmd_comps_run clean "$@"
}

function cmd_go() {
  cmd_comps_run go "$@"
}

function cmd_i6gox_set_version() {
  cmd_comps_run i6gox_set_version "$@"
}

function cmd_i6sdk_set_version() {
  cmd_comps_run i6sdk_set_version "$@"
}

function cmd_uphead() {
  cmd_comps_run uphead "$@"
}

function cmd_tidy() {
  cmd_comps_run tidy "$@"
}

function cmd_update() {
  cmd_comps_run update "$@"
}

function cmd_codegen() {
  cmd_comps_run codegen "$@"
}

function cmd_test() {
  cmd_comps_run test "$@"
  cmd_verify
}

function cmd_verify() {
  ./comp.sh mold run verify "$@"
}

function cmd_test_unit() {
  cmd_comps_run test_unit "$@"
}

function cmd_gomod_upgrade() {
  cmd_comps_run gomod_upgrade "$@"
}

function cmd_gomod_replace_on() {
  cmd_comps_run gomod_replace_on "$@"
}

function cmd_gomod_replace_off() {
  cmd_comps_run gomod_replace_off "$@"
}

function cmd_test_web() {
  cmd_comps_run test_web "$@"
}

function cmd_fmt() {
  cmd_comps_run fmt "$@"
}

function cmd_drop_version() {
  local _version="${1?'_version is required (e.g. v0.0.28)'}"
  [ -n "$_version" ]
  case "$_version" in
    v*) ;;
    *) _version="v${_version}" ;;
  esac

  echo "==> Dropping version: $_version"

  # 1. Delete GitHub Release if it exists
  echo "==> Deleting GitHub Release (if present)..."
  if command -v gh >/dev/null 2>&1; then
    gh release delete "$_version" --yes --cleanup-tag=false 2>/dev/null || true
  fi

  # 2. Remove version assets from gh-pages branch
  echo "==> Checking gh-pages branch..."
  local _repo_url="$(git remote get-url origin 2>/dev/null || echo "")"
  if [ -n "$_repo_url" ]; then
    local _pages_tmp="$(mktemp -d)"
    if GIT_SSH_COMMAND="ssh" git clone --quiet --depth 1 -b gh-pages "$_repo_url" "$_pages_tmp" 2>/dev/null; then
      local _pages_changed=0

      # Remove sdkweb tagged version folder
      if [ -d "$_pages_tmp/release/sdkweb/$_version" ]; then
        rm -rf "$_pages_tmp/release/sdkweb/$_version"
        _pages_changed=1
      fi
      local _ver_nov="${_version#v}"
      if [ -d "$_pages_tmp/release/sdkweb/$_ver_nov" ]; then
        rm -rf "$_pages_tmp/release/sdkweb/$_ver_nov"
        _pages_changed=1
      fi

      if [ "$_pages_changed" -eq 1 ]; then
        echo "==> Rebuilding directory index on gh-pages..."
        if [ -f .github/scripts/generate_indexes.py ]; then
          python3 .github/scripts/generate_indexes.py "$_pages_tmp" 2>/dev/null || true
        fi
        (
          cd "$_pages_tmp"
          git add -A
          git commit -m "drop release: $_version" --quiet 2>/dev/null || true
          GIT_SSH_COMMAND="ssh" git push origin gh-pages --quiet 2>/dev/null || true
        )
        echo "==> Removed $_version from gh-pages."
      fi
    fi
    rm -rf "$_pages_tmp"
  fi

  # 3. Delete component and root git tags locally
  echo "==> Deleting local git tags..."
  cmd_comps_list | while read _k; do
    git tag -d "$_k/$_version" 2>/dev/null || true
  done
  git tag -d "$_version" 2>/dev/null || true

  # 4. Delete existing remote tags on origin
  echo "==> Deleting remote tags on origin..."
  local _existing_remote="$(GIT_SSH_COMMAND="ssh" git ls-remote --tags origin "*$_version" 2>/dev/null | awk '{print $2}' | sed 's|refs/tags/||' | grep -v '\^{}' || true)"
  if [ -n "$_existing_remote" ]; then
    echo "$_existing_remote" | while read _rtag; do
      [ -n "$_rtag" ] || continue
      echo "    Deleting remote tag: $_rtag"
      GIT_SSH_COMMAND="ssh" git push origin --delete "$_rtag" 2>/dev/null || true
    done
  else
    echo "    No remote tags matching $_version found on origin."
  fi

  # 5. Clean local Go module cache for this version
  echo "==> Cleaning local Go module cache for $_version..."
  local _gopath="${GOPATH:-$HOME/go}"
  local _base_dl="$_gopath/pkg/mod/cache/download/github.com/infinity6-ai/i6sdk"
  if [ -d "$_base_dl" ]; then
    find "$_base_dl" -type f -name "*${_version}*" -exec chmod u+w {} + -exec rm -f {} + 2>/dev/null || true
  fi
  local _base_mod="$_gopath/pkg/mod/github.com/infinity6-ai/i6sdk"
  if [ -d "$_base_mod" ]; then
    find "$_base_mod" -maxdepth 1 -type d -name "*@${_version}*" -exec chmod -R u+w {} + -exec rm -rf {} + 2>/dev/null || true
  fi

  echo "==> Version $_version successfully dropped!"
}

function cmd_release_exists() {
  local _version="${1:-$(./comp.sh versionz run version)}"
  [ ! -z "$_version" ]
  git fetch --tags origin 2>/dev/null || git fetch --tags 2>/dev/null || true
  git rev-parse -q --verify "refs/tags/$_version" >/dev/null 2>&1 || \
    git rev-parse -q --verify "refs/tags/$_version^{commit}" >/dev/null 2>&1 || \
    git tag -l | grep -q "$_version$" || \
    [ -n "$(git ls-remote --tags origin "refs/tags/$_version" 2>/dev/null)" ]
}

function cmd_release_prepare() {
  cmd_comps_run release_prepare "$@"
}

function cmd_edge-release() {
  local _current_branch="$(git rev-parse --abbrev-ref HEAD)"
  if [ "$_current_branch" != "main" ]; then
    echo "Error: edge-release must be run from the 'main' branch (current: $_current_branch)" 1>&2
    return 1
  fi

  if find . -name '*.go' | xargs grep go.code.infinity6.ai 2>/dev/null; then
    echo "Error: i6sdk cannot use private deps (go.code.infinity6.ai found in *.go)" 1>&2
    return 1
  fi
  if find . -name 'go.mod' | xargs grep go.code.infinity6.ai 2>/dev/null; then
    echo "Error: i6sdk cannot use private deps (go.code.infinity6.ai found in go.mod)" 1>&2
    return 1
  fi

  [ -z "$(git status -s "$@")" ]
  if git rev-parse --verify '@{u}' >/dev/null 2>&1; then
    [ "x0" == "x$(git rev-list --count '@{u}..HEAD')" ]
  fi

  local _current_version="$(cd versionz && go run . version)"
  local _remote_version="$(curl -fsSL https://sdk.lp.infinity6.ai/release/i6/edge/version.json 2>/dev/null | grep '"version"' | sed -E 's/.*"version": *"([^"]+)".*/\1/' || true)"
  if [ -n "$_remote_version" ] && [ "$_remote_version" = "$_current_version" ]; then
    echo "Error: Version $_current_version has already been released to the edge channel!" 1>&2
    echo "Please run './build.sh version-inc', commit and push to main first." 1>&2
    return 1
  fi

  local _commit="$(git rev-parse --short HEAD)"
  echo "==> Fast-forwarding 'next' branch to match main ($_commit, version $_current_version)..."

  # Update local 'next' branch if it exists
  if git show-ref --verify --quiet refs/heads/next; then
    git branch -f next main
  fi

  # Push main directly to origin:next (fast-forward only, NO --force)
  GIT_SSH_COMMAND="ssh" git push origin main:next

  echo "==> 'next' branch successfully updated to $_commit on origin!"
  echo "==> GitHub Actions release pipeline triggered for 'edge' channel (version $_current_version)."
}

function cmd_edge_release() {
  cmd_edge-release "$@"
}

function cmd_release() {
  if find . -name '*.go' | xargs grep go.code.infinity6.ai; then false i6sdk cannot use private deps; fi
  if find . -name 'go.mod' | xargs grep go.code.infinity6.ai; then false i6sdk cannot use private deps; fi
  [ -z "$(git status -s "$@")" ]
  if git rev-parse --verify '@{u}' >/dev/null 2>&1; then
    [ "x0" == "x$(git rev-list --count '@{u}..HEAD')" ]
  fi
  local _version="$(./comp.sh versionz run version)"
  [ ! -z "$_version" ]
  if cmd_release_exists "$_version" >/dev/null; then
    echo "release already exists: $_version" 1>&2
    false
  fi

  local _repo_dir="$(git rev-parse --show-toplevel)"
  export GOPROXY=direct
  export GOPRIVATE="github.com/infinity6-ai/*"
  export GONOSUMDB="github.com/infinity6-ai/*"
  export GIT_CONFIG_COUNT=1
  export GIT_CONFIG_KEY_0="url.${_repo_dir}/.git.insteadOf"
  export GIT_CONFIG_VALUE_0="https://github.com/infinity6-ai/i6sdk"

  GOWORK= cmd_codegen
  GOWORK=off cmd_comps_run release_prepare
  GOWORK=off cmd_comps_run release "$_version"
  git tag "$_version"
  git push origin "$_version"
}

function cmd_release_resume() {
  local _repo_dir="$(git rev-parse --show-toplevel)"
  export GOPROXY=direct
  export GOPRIVATE="github.com/infinity6-ai/*"
  export GONOSUMDB="github.com/infinity6-ai/*"
  export GIT_CONFIG_COUNT=1
  export GIT_CONFIG_KEY_0="url.${_repo_dir}/.git.insteadOf"
  export GIT_CONFIG_VALUE_0="https://github.com/infinity6-ai/i6sdk"

  GOWORK= cmd_codegen
  if find . -name '*.go' | xargs grep go.code.infinity6.ai; then false i6sdk cannot use private deps; fi
  if find . -name 'go.mod' | xargs grep go.code.infinity6.ai; then false i6sdk cannot use private deps; fi
  [ -z "$(git status -s "$@")" ]
  if git rev-parse --verify '@{u}' >/dev/null 2>&1; then
    [ "x0" == "x$(git rev-list --count '@{u}..HEAD')" ]
  fi
  local _version="$(./comp.sh versionz run version)"
  [ ! -z "$_version" ]
  if cmd_release_exists "^$_version$" >/dev/null; then
    echo "release already exists: $_version" 1>&2
    false
  fi
  GOWORK=off cmd_comps_run release "$_version"
  git tag "$_version"
  git push origin "$_version"
}

function cmd_version-inc() {
  ./comp.sh versionz run inc
  ./comp.sh versionz run version
}

function cmd_version() {
  ./comp.sh versionz run version
}

function cmd_infer-demo() {
  python ./sdkweb/src/site/infer-demo/serve.py
}

cd "$(dirname "$0")"; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
