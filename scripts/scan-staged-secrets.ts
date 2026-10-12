import { $ } from 'bun';

if (Bun.which('gitleaks')) {
  const { exitCode } = await $`gitleaks git --staged --redact --no-banner`.nothrow();
  process.exitCode = exitCode;
} else {
  console.warn(
    'gitleaks não instalado: a varredura de segredos fica só no CI. Instale com: winget install Gitleaks.Gitleaks',
  );
}
