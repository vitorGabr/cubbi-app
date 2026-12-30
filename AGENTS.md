# Codex project instructions

For complex coding tasks, use the `astra-orchestrator` skill when its trigger conditions match.

The root agent owns architecture, decomposition, integration, and final verification.
Prefer specialized subagents for bounded exploration, implementation, testing, review, and technical research.

Do not delegate trivial work merely for parallelism.
Do not let multiple implementation agents edit the same files without explicit ownership boundaries.
User instructions always take precedence over this orchestration policy.

## Verification

After making changes, run the relevant native checks: `python3 apps/ios-native/scripts/verify-localization.py`, `swift test --package-path apps/ios-native/CubbiCore` on macOS, and the Native iOS GitHub Actions build and simulator tests. Correct new failures before merging into the migration branch; document environmental blockers. Use standard public runners only. The legacy Expo source remains on the untouched master branch; do not reintroduce it here. Never merge into master, change production, publish or enable paid services without explicit authorization.

## Code comments

Do not write comments in code: no inline comments, block comments, JSDoc or TSDoc. Express intent through naming, small functions and types. Existing comments may be edited only when the code they describe changes; never add new ones.
