## Summary

<!-- What changed, and why? -->

## Verification

- [ ] `npm run check`
- [ ] `npm run test:scoring` (required for scoring or table changes)
- [ ] The hash-pinned AFPC PDF regenerates the committed table (required for table changes)

## Release impact

Use a Conventional Commit PR title so Release Please can select the next version:

- [ ] `fix: ...` for a patch release
- [ ] `feat: ...` for a minor release
- [ ] `feat!: ...` (or a `BREAKING CHANGE:` footer) for a major release
- [ ] `docs: ...`, `test: ...`, or `ci: ...` when no package release is needed
