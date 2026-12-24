#!/bin/bash
# Shim managed by BVM (Bun Version Manager)
# Optimized for performance via Bash-native syntax.

BVM_DIR="${BVM_DIR:-$HOME/.bvm}"
CMD_NAME="$1"
shift

if [ -z "$CMD_NAME" ]; then
    echo "BVM Error: No command specified." >&2
    exit 1
fi

# Session > nearest non-empty project pin > current > default.
trim_version() {
    VERSION="${1#"${1%%[![:space:]]*}"}"
    VERSION="${VERSION%"${VERSION##*[![:space:]]}"}"
}
trim_version "$BVM_ACTIVE_VERSION"
CUR_DIR="$PWD"
while [ -z "$VERSION" ]; do
    if [ -f "$CUR_DIR/.bvmrc" ]; then
        read -r raw_ver < "$CUR_DIR/.bvmrc"
        trim_version "$raw_ver"
    fi
    [ "$CUR_DIR" = "/" ] && break
    PARENT_DIR="${CUR_DIR%/*}"
    [ -z "$PARENT_DIR" ] && PARENT_DIR="/"
    CUR_DIR="$PARENT_DIR"
done

if [ -z "$VERSION" ] && [ -L "$BVM_DIR/current" ] && [ -d "$BVM_DIR/current" ]; then
    VERSION_PATH=$(readlink "$BVM_DIR/current")
    VERSION="${VERSION_PATH##*/}"
fi

if [ -z "$VERSION" ] && [ -f "$BVM_DIR/aliases/default" ]; then
    read -r raw_ver < "$BVM_DIR/aliases/default"
    trim_version "$raw_ver"
fi

if [ -z "$VERSION" ]; then
    echo "BVM Error: No Bun version active." >&2
    exit 1
fi

[[ "$VERSION" = bun-v* ]] && VERSION="${VERSION#bun-}"
[[ "$VERSION" != v* ]] && VERSION="v$VERSION"
if ! [[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?(\+[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$ ]]; then
    echo "BVM Error: Invalid Bun version. Expected a full version like 1.3.4." >&2
    exit 1
fi
VERSION_DIR="$BVM_DIR/versions/$VERSION"
REAL_EXECUTABLE="$VERSION_DIR/bin/$CMD_NAME"

if [ -x "$REAL_EXECUTABLE" ]; then
    export BUN_INSTALL="$VERSION_DIR"
    export PATH="$VERSION_DIR/bin:$PATH"
    
    # Inject version-specific config if present
    if [ -f "$VERSION_DIR/bunfig.toml" ]; then
        export BUN_CONFIG_FILE="$VERSION_DIR/bunfig.toml"
    fi
    
    # Execute the command
    "$REAL_EXECUTABLE" "$@"
    EXIT_CODE=$?

    # Auto-Rehash Logic
    if [ "$CMD_NAME" = "bun" ] && [ $EXIT_CODE -eq 0 ]; then
        case "$1" in
            install|i|add|a|remove|rm|upgrade|link|unlink)
                NEED_REHASH=false
                case "$1" in
                    link|unlink) NEED_REHASH=true ;;
                    *)
                        for arg in "$@"; do
                            if [ "$arg" = "-g" ] || [ "$arg" = "--global" ]; then
                                NEED_REHASH=true
                                break
                            fi
                        done
                        ;;
                esac
                if [ "$NEED_REHASH" = true ]; then
                    (export BVM_DIR="$BVM_DIR"; "$BVM_DIR/bin/bvm" rehash --silent >/dev/null 2>&1 & disown)
                fi
                ;;
        esac
    fi
    
    exit $EXIT_CODE
elif [ "$CMD_NAME" = "bunx" ] && [ -x "$VERSION_DIR/bin/bun" ]; then
    export BUN_INSTALL="$VERSION_DIR"
    export PATH="$VERSION_DIR/bin:$PATH"
    exec "$VERSION_DIR/bin/bun" x "$@"
else
    echo "BVM Error: Command '$CMD_NAME' not found in Bun $VERSION." >&2
    exit 127
fi
