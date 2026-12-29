#!/usr/bin/env bash
# agenting-desk full dashboard runner.
#
#   curl -fsSL https://agenting.tech/desk/install.sh | bash
#
# Installs agenting-desk if needed, then opens the desktop workspace with
# "Submit to Leaderboard" enabled. Nothing is published until you type a name
# and click Publish in the dialog.
set -euo pipefail

say() { printf 'agenting-desk: %s\n' "$*" >&2; }
have() { command -v "$1" >/dev/null 2>&1; }

venv_bin() {
  printf '%s\n' "${XDG_DATA_HOME:-$HOME/.local/share}/agenting-desk/venv/bin/agenting-desk"
}

candidate_paths() {
  printf '%s\n' \
    "${PIPX_BIN_DIR:-$HOME/.local/bin}/agenting-desk" \
    "$HOME/.local/bin/agenting-desk" \
    "$(venv_bin)" \
    "$HOME/.cargo/bin/agenting-desk"
  if have uv; then
    local uv_bin
    uv_bin="$(uv tool dir --bin 2>/dev/null || true)"
    [ -n "$uv_bin" ] && printf '%s\n' "$uv_bin/agenting-desk"
  fi
  if have python3; then
    local user_base
    user_base="$(python3 -m site --user-base 2>/dev/null || true)"
    [ -n "$user_base" ] && printf '%s\n' "$user_base/bin/agenting-desk"
  fi
}

# Print the first runnable agenting-desk found on PATH or in the usual install
# locations. The dashboard exists in every current build.
find_agenting_desk() {
  local path
  if have agenting-desk; then
    command -v agenting-desk
    return 0
  fi
  if have codex-stats; then
    command -v codex-stats
    return 0
  fi
  while IFS= read -r path; do
    [ -n "$path" ] || continue
    [ -x "$path" ] || continue
    printf '%s\n' "$path"
    return 0
  done < <(candidate_paths)
  return 1
}

install_agenting_desk() {
  if have pipx; then
    say "installing with pipx"
    pipx install --force agenting-desk
  elif have uv; then
    say "installing with uv"
    uv tool install --force agenting-desk
  elif have python3; then
    local venv
    venv="${XDG_DATA_HOME:-$HOME/.local/share}/agenting-desk/venv"
    say "installing into $venv"
    python3 -m venv "$venv"
    "$venv/bin/python" -m pip install --quiet --upgrade pip || true
    "$venv/bin/python" -m pip install --quiet --upgrade agenting-desk
  else
    say "Python 3.11+, pipx, or uv is required to install agenting-desk."
    say "Install one of them, then run this command again."
    exit 1
  fi
}

BIN=""
if [ -z "${CODEX_STATS_FORCE_INSTALL:-}" ]; then
  BIN="$(find_agenting_desk || true)"
fi
if [ -z "$BIN" ]; then
  install_agenting_desk
  BIN="$(find_agenting_desk || true)"
fi
if [ -z "$BIN" ]; then
  say "agenting-desk installed, but the command could not be found."
  say "Add your user bin directory to PATH and try again."
  exit 1
fi

say "using $BIN"
export CODEX_STATS_ENABLE_LEADERBOARD=1
exec "$BIN"
