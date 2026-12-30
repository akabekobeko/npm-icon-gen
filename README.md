# npm-icon-gen

[![Support Node of LTS](https://img.shields.io/badge/node-LTS-brightgreen.svg)](https://nodejs.org/)
[![npm version](https://badge.fury.io/js/icon-gen.svg)](https://badge.fury.io/js/icon-gen)
![test](https://github.com/akabekobeko/npm-icon-gen/actions/workflows/test.yml/badge.svg)

Generate an icon files from the **SVG** or **PNG** files.

This repository is a monorepo using [pnpm workspace](https://pnpm.io/workspaces).

| Directory                              | Description                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [packages/icon-gen](packages/icon-gen) | The `icon-gen` npm package. See its [README](packages/icon-gen/README.md) for the installation and the usage. |
| [packages/examples](packages/examples) | Examples that refer to `icon-gen` in this repository.                                                         |

## Development

Tools are managed by [mise](https://mise.jdx.dev/). Node.js and [pnpm](https://pnpm.io/) are installed based on `mise.toml`.

```
$ mise install
$ pnpm install
$ pnpm build
$ pnpm test
$ pnpm check
```

Run the following scripts in the root directory.

| Script            | Description                                                                |
| ----------------- | -------------------------------------------------------------------------- |
| `pnpm build`      | Compile TypeScript of `icon-gen` to `packages/icon-gen/dist`.              |
| `pnpm clean`      | Remove `packages/icon-gen/dist`.                                           |
| `pnpm typecheck`  | Build `icon-gen`, then type check all the packages without emitting files. |
| `pnpm test`       | Run unit tests of `icon-gen` by [Vitest](https://vitest.dev/).             |
| `pnpm test:watch` | Run unit tests in watch mode.                                              |
| `pnpm examples`   | Build `icon-gen`, then run all the examples with it.                       |
| `pnpm lint`       | Lint by [Biome](https://biomejs.dev/).                                     |
| `pnpm format`     | Format by Biome.                                                           |
| `pnpm check`      | Lint, format and organize imports by Biome (auto fix).                     |

The test fixtures of `icon-gen` are in `packages/icon-gen/tests/fixtures`. They are the same files as `packages/examples/data`, but each package has its own copy so that the tests do not depend on the examples.

## Release

Only `icon-gen` is published to npm. Release notes are drafted by [Release Drafter](https://github.com/release-drafter/release-drafter) from the merged pull requests.

1. Create a pull request to `main`. It is labeled automatically by the branch name or the title, and the label decides the category of the release notes and the next version.
1. Merge the pull request. The draft of the next release is created or updated in [Releases](https://github.com/akabekobeko/npm-icon-gen/releases).
1. Review the draft, edit the notes if necessary (e.g. migration guide of breaking changes), and publish it. The tag `vX.Y.Z` is created.
1. The `bump-version` workflow creates a pull request that updates `version` of `packages/icon-gen/package.json`. Merge it.
1. Run `pnpm publish` in `packages/icon-gen`. `README.md` of that directory and `LICENSE` of the root directory are included in the package.

| Label                                | Branch / Title                              | Category                        | Version |
| ------------------------------------ | ------------------------------------------- | ------------------------------- | ------- |
| `breaking`                           | `feat!: xxxx`                               | 💥 Breaking Changes             | major   |
| `feat`                               | `feat/xxxx`, `feat: xxxx`                   | 🚀 Features                     | minor   |
| `fix`, `bug`                         | `fix/xxxx`, `fix: xxxx`                     | 🐛 Bug Fixes                    | patch   |
| `docs`                               | `docs/xxxx`, `docs: xxxx`                   | 📝 Documentation                | patch   |
| `chore`, `refactor`, `style`, `test` | `chore/xxxx`, `chore: xxxx`, ...            | 🧰 Maintenance                  | patch   |
| `dependencies`                       | Added manually or by Dependabot             | ⬆️ Dependencies                 | patch   |
| `skip-changelog`                     | Added to the pull request of `bump-version` | Excluded from the release notes | -       |

- A pull request with breaking changes must have `!` after the type of the title (e.g. `feat!: xxxx`), which adds the `breaking` label.
- The labels decided by the branch name or the title are kept in sync. When the title is changed, the labels that no longer match are removed, e.g. `breaking` by changing `feat!: xxxx` to `feat: xxxx`. They are also removed when added manually, so change the title instead. `bug`, `dependencies` and `skip-changelog` are not affected.
- The tag is created before `version` is updated, so `package.json` at the tag has the previous version.
- The pull request of `bump-version` is created with `GITHUB_TOKEN`, so the `test` workflow is not triggered by it.
- Pull requests that change only the examples are also included, because the repository has a single version. Add `skip-changelog` to exclude one.

## ChangeLog

- [Releases](https://github.com/akabekobeko/npm-icon-gen/releases)

## License

- [MIT](LICENSE)
