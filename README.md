# .github

Account-wide defaults for aunysillyme repos: funding links, contributing guide, code of conduct, SECURITY.md, support page, issue forms, and pull request template. A repository's own file of the same type replaces the default.

## Set sync

When enabled, changes to `set.json` or `set-sync.targets.json` on `main` start the workflow. The catalog includes both owners. Only personal repositories are sync targets. Entries under `aunysillyme-dev` remain in the distributed catalog, including `decompose` at `aunx-decompose`. Run `node --test tests/set-targets.test.cjs` to validate the matrix offline.

Personal set repositories must already have their sync inputs; the workflow runs set sync and updates their generated blocks. Extra targets receive only a byte-identical `.repo-build/set.json`. Each target uses its own job, runs the integrity-verified pinned sync tool outside the target's npm configuration, and mints its repository-scoped app token after syncing and staging. It does not execute target scripts or transfer artifacts between jobs; checks are the target repository's CI responsibility. When files change, it opens or updates a pull request and attempts to enable squash auto-merge. When no files change, it closes stale sync pull requests and deletes their branch. Set the repository variable `SET_SYNC_ENABLED` to `true` only after the hardened checker is released, the version and integrity pin are updated together, and Auny gives the go-ahead. To run it by hand, open Actions, select **Set sync**, and choose **Run workflow** on `main`.
