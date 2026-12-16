# Contributing

## Workflow

1. Create a focused branch: `feature/<short-name>`, `fix/<short-name>`, or `docs/<short-name>`.
2. Keep pull requests small and explain the user impact.
3. Add or update tests for behavior changes.
4. Update relevant documentation when architecture, security, schema, or UX behavior changes.
5. Run formatter, analyzer, and tests before opening a pull request.

## Quality checks

Once the Flutter scaffold exists:

```bash
dart format --output=none --set-exit-if-changed .
flutter analyze
flutter test
```

Run platform build checks for the platforms affected by a change.

## Security rules

- Never commit real personal information, identity numbers, passwords, encryption keys, database files, or unencrypted backups.
- Use synthetic fixtures only.
- Never log plaintext vault values or cryptographic secrets.
- Do not add analytics or network services that receive vault content.
- Treat cryptography and key-management changes as security-sensitive; explain the threat model and add tests.
- Do not weaken security controls to make tests pass.

## Pull request checklist

- [ ] Scope is focused.
- [ ] Tests added/updated.
- [ ] Formatting and analyzer pass.
- [ ] Docs updated where applicable.
- [ ] No personal data or secrets included.
- [ ] Web and native implications considered.
- [ ] Accessibility and error states considered.
