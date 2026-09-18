# Codex project instructions

For complex coding tasks, use the `astra-orchestrator` skill when its trigger conditions match.

The root agent owns architecture, decomposition, integration, and final verification.
Prefer specialized subagents for bounded exploration, implementation, testing, review, and technical research.

Do not delegate trivial work merely for parallelism.
Do not let multiple implementation agents edit the same files without explicit ownership boundaries.
User instructions always take precedence over this orchestration policy.

## Verification

After making changes, run `bun run lint` and fix all errors. `@shadcn/lint` (configured in `.oxlintrc.json`) enforces the design system: use theme tokens from `src/global.css`, do not restyle components from `src/shared/components/ui` beyond what their contracts allow, and prefer component variants/sizes over `className` overrides.
