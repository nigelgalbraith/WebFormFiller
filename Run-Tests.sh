#!/bin/sh
set -eu

#==========
# CONSTANTS
#==========

NODE_MAJOR=24
NVM_VERSION=v0.42.0
NVM_URL="https://raw.githubusercontent.com/nvm-sh/nvm/$NVM_VERSION/install.sh"
NVM_DIR="${NVM_DIR:-$HOME/.nvm}"


#==========
# FUNCTIONS
#==========

# Checks whether the minimum Node.js version is installed
check_node() {
  node -e 'process.exit(parseInt(process.versions.node, 10) >= Number(process.argv[1]) ? 0 : 1)' "$1" 2>/dev/null
}


# Downloads and installs Node Version Manager
install_nvm() (
  export NVM_DIR="$1"
  echo "[INFO] Installing Node Version Manager..."
  installer=$(mktemp) || return 1
  trap 'rm -f "$installer"' EXIT
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$2" -o "$installer" || return 1
  elif command -v wget >/dev/null 2>&1; then
    wget -O "$installer" "$2" || return 1
  else
    echo "[ERROR] Install curl or wget first." >&2
    return 1
  fi
  mkdir -p "$NVM_DIR" || return 1
  PROFILE=/dev/null bash "$installer" || return 1
  test -s "$NVM_DIR/nvm.sh"
)


# Loads Node Version Manager into the current shell
load_nvm() {
  export NVM_DIR="$1"
  set -- --no-use
  . "$NVM_DIR/nvm.sh"
}


# Checks dependencies and installs Node.js when required
ensure_node() {
  if check_node "$1"; then return 0; fi
  echo "[INFO] Node.js $1 or newer required."
  if [ ! -s "$2/nvm.sh" ]; then
    install_nvm "$2" "$3" || return 1
  fi
  set +u
  load_nvm "$2" || return 1
  nvm use "$1" --silent || nvm install "$1" || return 1
  set -u
  check_node "$1"
}


# Executes all automated tests
run_tests() {
  echo "==================================================="
  echo "WEB FORM FILLER - AUTOMATED TESTS"
  echo "==================================================="
  echo "Node.js: $(node --version)"
  echo "==================================================="
  echo
  node --test
}


# Displays the final test result
display_result() {
  echo
  if [ "$1" -eq 0 ]; then
    echo "[SUCCESS] All tests passed."
  else
    echo "[ERROR] Tests failed with exit code $1." >&2
  fi
}


#=====
# MAIN
#=====

# Coordinates dependency installation and test execution
main() {
  cd "$(dirname "$0")" || return 1
  if ! ensure_node "$NODE_MAJOR" "$NVM_DIR" "$NVM_URL"; then
    echo "[ERROR] Unable to set up Node.js. Tests were not run." >&2
    return 1
  fi
  result=0
  run_tests || result=$?
  display_result "$result"
  return "$result"
}


#======
# START
#======

main