#!/usr/bin/env sh
#
# Infinity6 CLI Installer
#
# Usage:
#   curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh
#   curl -fsSL https://sdk.lp.infinity6.ai/install.sh | INSTALL_DIR=~/.local/bin sh
#   curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh -s -- /custom/bin
#   curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh -s -- --dir /custom/bin --channel edge
#
set -eu

DEFAULT_RELEASES_URL="https://github.com/infinity6-ai/i6sdk/releases"
CHANNEL="${CHANNEL:-latest}"
INSTALL_DIR="${INSTALL_DIR:-}"

# Resolve download URL given a channel/version and filename
resolve_url() {
  file="$1"
  if [ -n "${I6_UPDATE_URL:-}" ] || [ -n "${I6_CLI_UPDATE_URL:-}" ]; then
    custom="${I6_UPDATE_URL:-${I6_CLI_UPDATE_URL}}"
    echo "${custom}/${CHANNEL}/${file}"
  elif [ "$CHANNEL" = "latest" ] || [ -z "$CHANNEL" ]; then
    echo "${DEFAULT_RELEASES_URL}/latest/download/${file}"
  elif [ "$CHANNEL" = "edge" ]; then
    echo "${DEFAULT_RELEASES_URL}/download/edge/${file}"
  else
    tag="$CHANNEL"
    case "$tag" in
      v*) ;;
      *) tag="v${tag}" ;;
    esac
    echo "${DEFAULT_RELEASES_URL}/download/${tag}/${file}"
  fi
}

# Parse optional arguments
while [ $# -gt 0 ]; do
  case "$1" in
    --dir|-d)
      INSTALL_DIR="$2"
      shift 2
      ;;
    --channel|-c)
      CHANNEL="$2"
      shift 2
      ;;
    --no-modify-path)
      NO_MODIFY_PATH=1
      shift
      ;;
    --no-completion)
      NO_COMPLETION=1
      shift
      ;;
    --help|-h)
      echo "Infinity6 CLI Installer"
      echo ""
      echo "Options:"
      echo "  --dir, -d <path>       Custom directory to install the binary to"
      echo "  --channel, -c <name>   Release channel: latest (default) or edge"
      echo "  --no-modify-path       Do not automatically add install dir to shell profile"
      echo "  --no-completion        Do not automatically enable shell autocompletion"
      echo "  --help, -h             Show this help message"
      exit 0
      ;;
    -*)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
    *)
      if [ -z "$INSTALL_DIR" ]; then
        INSTALL_DIR="$1"
        shift
      else
        echo "Unexpected argument: $1" >&2
        exit 1
      fi
      ;;
  esac
done

# Detect Operating System
OS="$(uname -s | tr '[:upper:]' '[:lower:]')"
case "$OS" in
  linux*)  OS="linux" ;;
  darwin*) OS="darwin" ;;
  *)
    echo "Error: Unsupported operating system: $(uname -s)" >&2
    echo "For Windows, download i6-windows-amd64.zip directly from $(resolve_url i6-windows-amd64.zip)" >&2
    exit 1
    ;;
esac

# Detect Architecture
ARCH="$(uname -m | tr '[:upper:]' '[:lower:]')"
case "$ARCH" in
  x86_64|amd64) ARCH="amd64" ;;
  arm64|aarch64) ARCH="arm64" ;;
  *)
    echo "Error: Unsupported CPU architecture: $(uname -m)" >&2
    exit 1
    ;;
esac

TARGET_KEY="${OS}-${ARCH}"
echo "==> Detected platform: ${TARGET_KEY} (channel: ${CHANNEL})"

# Detect downloader
if command -v curl >/dev/null 2>&1; then
  fetch_cmd="curl -fsSL"
elif command -v wget >/dev/null 2>&1; then
  fetch_cmd="wget -qO-"
else
  echo "Error: curl or wget is required to run the installer." >&2
  exit 1
fi

# Detect base64 decoder
decode_base64() {
  if command -v base64 >/dev/null 2>&1; then
    base64 -d 2>/dev/null || base64 -D 2>/dev/null || python3 -m base64 -d 2>/dev/null
  elif command -v python3 >/dev/null 2>&1; then
    python3 -m base64 -d
  else
    echo "Error: base64 or python3 is required." >&2
    exit 1
  fi
}

# Detect sha256 checksum validator
verify_sha256() {
  expected_hash="$1"
  target_file="$2"
  if command -v sha256sum >/dev/null 2>&1; then
    actual_hash="$(sha256sum "$target_file" | awk '{print $1}')"
  elif command -v shasum >/dev/null 2>&1; then
    actual_hash="$(shasum -a 256 "$target_file" | awk '{print $1}')"
  else
    actual_hash="$(python3 -c "import hashlib; print(hashlib.sha256(open('$target_file', 'rb').read()).hexdigest())")"
  fi

  if [ "$actual_hash" != "$expected_hash" ]; then
    echo "Error: Checksum verification failed!" >&2
    echo "  Expected: $expected_hash" >&2
    echo "  Actual:   $actual_hash" >&2
    exit 1
  fi
}

# Fetch manifest
MANIFEST_URL="$(resolve_url version.json)"
echo "==> Fetching release manifest from ${MANIFEST_URL}..."
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

MANIFEST_FILE="${TMP_DIR}/version.json"
if ! $fetch_cmd "$MANIFEST_URL" > "$MANIFEST_FILE" 2>/dev/null; then
  echo "Error: Failed to fetch manifest from ${MANIFEST_URL}" >&2
  exit 1
fi

# Parse manifest for target platform using python3
parse_manifest() {
  key="$1"
  python3 -c "
import json, sys
data = json.load(open('$MANIFEST_FILE'))
target = data.get('targets', {}).get('$TARGET_KEY', {})
val = target.get('$key', '') if '$key' in target else data.get('$key', '')
print(val)
" 2>/dev/null || true
}

VERSION="$(parse_manifest version)"
ARCHIVE_NAME="$(parse_manifest archive)"
B64_FILE="$(parse_manifest base64_file)"
SHA256_EXPECTED="$(parse_manifest sha256)"

if [ -z "$ARCHIVE_NAME" ] || [ -z "$SHA256_EXPECTED" ]; then
  echo "Error: No release asset found for platform ${TARGET_KEY} in manifest." >&2
  exit 1
fi

echo "==> Latest version: ${VERSION}"

ARCHIVE_DEST="${TMP_DIR}/${ARCHIVE_NAME}"

# Attempt downloading base64 file first (firewall evasion)
DOWNLOAD_SUCCESS=0
if [ -n "$B64_FILE" ]; then
  B64_URL="$(resolve_url "$B64_FILE")"
  echo "==> Downloading ${B64_FILE}..."
  if $fetch_cmd "$B64_URL" 2>/dev/null | decode_base64 > "$ARCHIVE_DEST" 2>/dev/null; then
    if [ -s "$ARCHIVE_DEST" ]; then
      DOWNLOAD_SUCCESS=1
    fi
  fi
fi

# Fallback to direct archive if base64 failed
if [ "$DOWNLOAD_SUCCESS" -ne 1 ]; then
  ARCHIVE_URL="$(resolve_url "$ARCHIVE_NAME")"
  echo "==> Downloading ${ARCHIVE_NAME}..."
  if ! $fetch_cmd "$ARCHIVE_URL" > "$ARCHIVE_DEST" 2>/dev/null; then
    echo "Error: Failed to download release archive from ${ARCHIVE_URL}" >&2
    exit 1
  fi
fi

# Verify SHA256 checksum
echo "==> Verifying SHA256 checksum..."
verify_sha256 "$SHA256_EXPECTED" "$ARCHIVE_DEST"
echo "==> Checksum verified: OK"

# Extract binary
echo "==> Extracting binary..."
EXTRACT_DIR="${TMP_DIR}/extracted"
mkdir -p "$EXTRACT_DIR"
tar -xzf "$ARCHIVE_DEST" -C "$EXTRACT_DIR"

if [ ! -f "${EXTRACT_DIR}/i6" ]; then
  echo "Error: Binary 'i6' not found in downloaded archive." >&2
  exit 1
fi
chmod +x "${EXTRACT_DIR}/i6"

# Determine installation directory
if [ -z "$INSTALL_DIR" ]; then
  if [ -w "/usr/local/bin" ] || [ "$(id -u)" -eq 0 ]; then
    INSTALL_DIR="/usr/local/bin"
  elif [ -d "/opt/homebrew/bin" ] && [ -w "/opt/homebrew/bin" ]; then
    INSTALL_DIR="/opt/homebrew/bin"
  else
    INSTALL_DIR="${HOME}/.local/bin"
  fi
fi

# Expand tilde if present
case "$INSTALL_DIR" in
  \~*) INSTALL_DIR="${HOME}${INSTALL_DIR#\~}" ;;
esac

echo "==> Installing i6 binary to ${INSTALL_DIR}..."
mkdir -p "$INSTALL_DIR"
mv "${EXTRACT_DIR}/i6" "${INSTALL_DIR}/i6"
chmod 755 "${INSTALL_DIR}/i6"

echo ""
echo "=================================================="
echo "Infinity6 CLI installed successfully!"
echo "=================================================="
"${INSTALL_DIR}/i6" --version
echo ""

# Configure Shell Environment (PATH & Autocompletion)
_user_shell="$(basename "${SHELL:-bash}")"
_rc_files=""
case "$_user_shell" in
  zsh)
    _rc_files="${HOME}/.zshrc ${HOME}/.zprofile"
    ;;
  bash)
    _rc_files="${HOME}/.bashrc ${HOME}/.bash_profile ${HOME}/.profile"
    ;;
  fish)
    _rc_files="${HOME}/.config/fish/config.fish"
    ;;
  *)
    _rc_files="${HOME}/.zshrc ${HOME}/.bashrc ${HOME}/.profile"
    ;;
esac

_target_file=""
for f in $_rc_files; do
  if [ -f "$f" ]; then
    _target_file="$f"
    break
  fi
done

if [ -z "$_target_file" ]; then
  case "$_user_shell" in
    zsh)  _target_file="${HOME}/.zshrc" ;;
    fish)
      mkdir -p "${HOME}/.config/fish"
      _target_file="${HOME}/.config/fish/config.fish"
      ;;
    *)    _target_file="${HOME}/.bashrc" ;;
  esac
fi

# Determine if PATH needs to be added
_needs_path=0
if [ "${NO_MODIFY_PATH:-0}" -ne 1 ]; then
  case ":$PATH:" in
    *":$INSTALL_DIR:"*) ;;
    *)
      if [ -f "$_target_file" ] && grep -F "$INSTALL_DIR" "$_target_file" >/dev/null 2>&1; then
        _needs_path=0
      else
        _needs_path=1
      fi
      ;;
  esac
fi

# Determine if Autocompletion needs to be added
_needs_comp=0
if [ "${NO_COMPLETION:-0}" -ne 1 ]; then
  if [ -f "$_target_file" ] && grep -F "i6 completion" "$_target_file" >/dev/null 2>&1; then
    _needs_comp=0
  else
    _needs_comp=1
  fi
fi

# Apply updates to the shell profile
if [ "$_needs_path" -eq 1 ] || [ "$_needs_comp" -eq 1 ]; then
  echo "" >> "$_target_file"
  echo "# Infinity6 CLI" >> "$_target_file"

  if [ "$_needs_path" -eq 1 ]; then
    _path_line="export PATH=\"${INSTALL_DIR}:\$PATH\""
    case "$INSTALL_DIR" in
      "${HOME}"/*)
        _rel_path='${HOME}'"${INSTALL_DIR#$HOME}"
        _path_line="export PATH=\"${_rel_path}:\$PATH\""
        ;;
    esac
    if [ "$_user_shell" = "fish" ]; then
      _path_line="fish_add_path \"${INSTALL_DIR}\""
    fi
    echo "$_path_line" >> "$_target_file"
  fi

  if [ "$_needs_comp" -eq 1 ]; then
    case "$_user_shell" in
      zsh)
        echo 'if command -v i6 >/dev/null 2>&1; then' >> "$_target_file"
        echo '  eval "$(i6 completion zsh)"' >> "$_target_file"
        echo 'fi' >> "$_target_file"
        ;;
      bash)
        echo 'if command -v i6 >/dev/null 2>&1; then' >> "$_target_file"
        echo '  eval "$(i6 completion bash)"' >> "$_target_file"
        echo 'fi' >> "$_target_file"
        ;;
      fish)
        echo 'if type -q i6' >> "$_target_file"
        echo '  i6 completion fish | source' >> "$_target_file"
        echo 'end' >> "$_target_file"
        ;;
    esac
  fi

  echo "==> Updated shell profile (${_target_file}):"
  [ "$_needs_path" -eq 1 ] && echo "    - Added ${INSTALL_DIR} to PATH"
  [ "$_needs_comp" -eq 1 ] && echo "    - Enabled autocompletion for ${_user_shell}"
  echo "    To activate in your current terminal session, run:"
  echo "      source ${_target_file}"
  echo ""
fi

echo "Quickstart:"
echo "  i6 config init      # Configure environment profile (default: main)"
echo "  i6 auth login       # Authenticate your terminal session"
echo "  i6 --help           # Explore available commands"
echo ""
echo "Shell Autocompletion (optional):"
echo "  Bash:        source <(i6 completion bash)"
echo "  Zsh:         source <(i6 completion zsh)"
echo "  Fish:        i6 completion fish | source"
echo "  PowerShell:  i6 completion powershell | Out-String | Invoke-Expression"
echo "  (For persistent setup: i6 completion --help)"
