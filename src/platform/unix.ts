import { homedir } from 'node:os';
import { join } from 'node:path';

import { getBvmPaths } from '../constants';
import { pathExists } from '../utils';
import { colors } from '../utils/ui';
import { endMarker, startMarker, updateProfile } from './profile';

export async function configureUnix(displayPrompt: boolean) {
  const { BVM_DIR, BVM_BIN_DIR } = getBvmPaths();
  const shell = process.env.SHELL || '';
  const home = process.env.HOME || homedir();
  let configFile = '';
  let shellName = '';

  if (shell.includes('zsh')) {
    shellName = 'zsh';
    configFile = join(home, '.zshrc');
  } else if (shell.includes('bash')) {
    shellName = 'bash';
    const useProfile = process.platform === 'darwin' && !(await pathExists(join(home, '.bashrc')));
    configFile = join(home, useProfile ? '.bash_profile' : '.bashrc');
  } else if (shell.includes('fish')) {
    shellName = 'fish';
    configFile = join(home, '.config', 'fish', 'config.fish');
  } else {
    // Fallback: Detect based on config file existence
    if (await pathExists(join(home, '.zshrc'))) {
        shellName = 'zsh';
        configFile = join(home, '.zshrc');
    } else if (await pathExists(join(home, '.config', 'fish', 'config.fish'))) {
        shellName = 'fish';
        configFile = join(home, '.config', 'fish', 'config.fish');
    } else if (await pathExists(join(home, '.bashrc'))) {
        shellName = 'bash';
        configFile = join(home, '.bashrc');
    } else if (await pathExists(join(home, '.bash_profile'))) {
        shellName = 'bash';
        configFile = join(home, '.bash_profile');
    } else {
        if (displayPrompt) {
            console.log(colors.yellow(`Could not detect a supported shell (zsh, bash, fish). Please manually add ${BVM_BIN_DIR} to your PATH.`));
        }
        return;
    }
  }

  const configBlock = `${startMarker}
# !! Contents within this block are managed by 'bvm setup' !!
export BVM_DIR="${BVM_DIR}"
# We add shims and bin to the front of PATH for priority.
# We add current/bin to the END of PATH to satisfy Bun's checks without interfering with BVM shims.
export PATH="$BVM_DIR/shims:$BVM_DIR/bin:$PATH:$BVM_DIR/current/bin"
# Shell integration (self-heal PATH order + refresh hash on bvm use)
if [ -f "$BVM_DIR/bin/bvm-init.sh" ]; then
    source "$BVM_DIR/bin/bvm-init.sh"
fi
${endMarker}`;

  const fishConfigBlock = `${startMarker}
# !! Contents within this block are managed by 'bvm setup' !!
set -gx BVM_DIR "${BVM_DIR}"
# Shell integration (self-heal PATH order + refresh on bvm use)
if test -f "$BVM_DIR/bin/bvm-init.fish"
    source "$BVM_DIR/bin/bvm-init.fish"
end
${endMarker}`;

  if (displayPrompt) {
    console.log(colors.cyan(`Configuring ${shellName} environment in ${configFile}...`));
  }

  const changed = await updateProfile(configFile, shellName === 'fish' ? fishConfigBlock : configBlock);
  if (displayPrompt) {
    console.log(colors.green(changed
      ? `✓ Successfully updated BVM configuration in ${configFile}`
      : '✓ Configuration is already up to date.'));
    console.log(colors.yellow(`Please restart your terminal or run "source ${configFile}" to apply changes.`));
  }
}
