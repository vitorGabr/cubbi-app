import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

import husky from 'husky';

if (existsSync('.git')) {
  const installError = husky();

  if (installError) {
    throw new Error(installError);
  }

  // O wrapper interno depende de coreutils ausentes no PATH padrão do Git para Windows.
  // Os hooks versionados continuam no diretório do Husky, mas são executados diretamente.
  execFileSync('git', ['config', 'core.hooksPath', '.husky'], { stdio: 'inherit' });
}
