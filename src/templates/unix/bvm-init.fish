# bvm-init.fish: Initializes bvm default version on shell startup

# Check if BVM_DIR is set
if not set -q BVM_DIR
  echo "[bvm:init] initialization failed: BVM_DIR is not set. Run 'bvm setup'." >&2
  return
end

if not test -x "$BVM_DIR/bin/bvm"
  echo "[bvm:init] initialization failed: $BVM_DIR/bin/bvm not found. Run 'bvm setup'." >&2
  return
end

function __bvm_normalize_path
    # Ensure correct priority: shims -> bin -> (existing PATH) -> current/bin
    set -l rest
    for entry in $PATH
        if not contains -- "$entry" "$BVM_DIR/shims" "$BVM_DIR/bin" "$BVM_DIR/current/bin"
            set -a rest "$entry"
        end
    end
    set -gx PATH "$BVM_DIR/shims" "$BVM_DIR/bin" $rest "$BVM_DIR/current/bin"
end

__bvm_normalize_path

function bvm
    set -l subcmd ""
    if test (count $argv) -ge 1
        set subcmd $argv[1]
    end

    command "$BVM_DIR/bin/bvm" $argv
    set -l code $status

    switch $subcmd
        case use install i uninstall rehash default alias unalias setup deactivate
            __bvm_normalize_path
    end

    return $code
end
