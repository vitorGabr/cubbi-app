# Codex project instructions

For complex coding tasks, use the `astra-orchestrator` skill when its trigger conditions match.

The root agent owns architecture, decomposition, integration, and final verification.
Prefer specialized subagents for bounded exploration, implementation, testing, review, and technical research.

Do not delegate trivial work merely for parallelism.
Do not let multiple implementation agents edit the same files without explicit ownership boundaries.
User instructions always take precedence over this orchestration policy.

## Verification

After making changes, run `bun run check` (lint, format, types and tests in parallel) and fix every failure. Git hooks managed by lefthook (`lefthook.yml`) run on commit and push: never bypass them with `--no-verify`, `LEFTHOOK=0` or `core.hooksPath`; fix what they report. `@shadcn/lint` (configured in `.oxlintrc.json`) enforces the design system: use theme tokens from `src/global.css`, do not restyle components from `src/shared/components/ui` beyond what their contracts allow, and prefer component variants/sizes over `className` overrides.

## Code comments

Do not write comments in code: no inline comments, block comments, JSDoc or TSDoc. Express intent through naming, small functions and types. Existing comments may be edited only when the code they describe changes; never add new ones.
