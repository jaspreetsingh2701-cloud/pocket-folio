# Contributing

## Workflow
1. Create a focused `feature/*`, `fix/*`, or `docs/*` branch.
2. Keep PRs small and explain the user impact.
3. Add or update tests for behavior changes.
4. Update only documentation affected by the change.
5. Run formatting, lint, type checks, tests, and relevant builds.

## Project checks
Use the scripts defined by the React/TypeScript project. Run Web and Android build checks when platform-specific code changes.

## Security
- Use synthetic test data only.
- Never commit personal data, secrets, database files, or exported vault backups.
- Never log plaintext vault values or cryptographic material.
- Do not add cloud services or telemetry that receive vault content.
- Treat crypto, key handling, and backup/restore changes as security-sensitive and test them.

## PR checklist
- [ ] Focused scope and clear description.
- [ ] Tests and quality checks pass.
- [ ] Relevant docs updated.
- [ ] No personal data or secrets included.
- [ ] Web, Android, accessibility, and error states considered.
