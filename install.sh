#!/usr/bin/env sh
# Katachi one-line installer wrapper.
# From a checkout:  ./install.sh --all
# Or from any directory:  sh /path/to/Katachi/install.sh --all
# Remote (when hosted):  curl -fsSL <raw-url>/install.sh | KATACHI_GIT_URL=<repo-url> sh -s -- --all
set -eu

# Piped execution gives $0 names like sh/bash; never treat a local file with that name as this script.
IS_PIPE=0
case "$0" in
  sh|bash|dash|zsh|ksh|ash|-sh|-bash|*/sh|*/bash|*/dash|*/zsh) IS_PIPE=1 ;;
esac

SELF_DIR=""
if [ "$IS_PIPE" -eq 0 ] && [ -f "$0" ] 2>/dev/null; then
  SCRIPT_PATH=$0
  # Resolve a symlinked install.sh back to the checkout wrapper.
  while [ -L "$SCRIPT_PATH" ]; do
    LINK=$(readlink "$SCRIPT_PATH")
    case "$LINK" in
      /*) SCRIPT_PATH=$LINK ;;
      *) SCRIPT_PATH=$(dirname "$SCRIPT_PATH")/$LINK ;;
    esac
  done
  SELF_DIR=$(CDPATH='' cd -- "$(dirname -- "$SCRIPT_PATH")" && pwd)
fi

if [ -n "$SELF_DIR" ] && [ -f "$SELF_DIR/scripts/install.mjs" ]; then
  if ! command -v node >/dev/null 2>&1; then
    echo "katachi install: Node.js 20+ is required to run scripts/install.mjs" >&2
    exit 1
  fi
  exec node "$SELF_DIR/scripts/install.mjs" "$@"
fi

if [ -n "${KATACHI_GIT_URL:-}" ]; then
  if ! command -v git >/dev/null 2>&1; then
    echo "katachi install: git is required for remote install" >&2
    exit 1
  fi
  if ! command -v node >/dev/null 2>&1; then
    echo "katachi install: Node.js 20+ is required" >&2
    exit 1
  fi
  TMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/katachi-install.XXXXXX")
  trap 'rm -rf "$TMP_DIR"' EXIT HUP INT TERM
  if ! git clone --depth 1 "$KATACHI_GIT_URL" "$TMP_DIR/repo" >/dev/null 2>&1; then
    echo "katachi install: failed to clone $KATACHI_GIT_URL" >&2
    exit 1
  fi
  # Remote clone is temporary: install a self-contained copy (no dangling symlinks), overriding default mode.
  node "$TMP_DIR/repo/scripts/install.mjs" "$@" --copy
  status=$?
  rm -rf "$TMP_DIR"
  trap - EXIT HUP INT TERM
  exit "$status"
fi

echo "katachi install: run this from a Katachi checkout (or set KATACHI_GIT_URL when piping over curl)." >&2
exit 1
