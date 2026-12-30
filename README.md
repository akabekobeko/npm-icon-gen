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

Only `icon-gen` is published to npm. Release notes are drafted automatically by [Release Drafter](https://github.com/release-drafter/release-drafter) every time a pull request is merged into `main`.

- Pull requests are labeled from the branch name prefix (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`) and grouped by that label in the release notes.
- The next version is a patch update by default. Add the `release:minor` label to a pull request to make it a minor update.
- A pull request with breaking changes must have the `release:major` label, which makes the next version a major update.
- Pull requests that change only the examples are also included, because the repository has a single version.

1. Update `version` in `packages/icon-gen/package.json` to match the draft.
2. Publish the draft in [Releases](https://github.com/akabekobeko/npm-icon-gen/releases). The tag is created at the same time.
3. Run `pnpm publish` in `packages/icon-gen`. `README.md` of that directory and `LICENSE` of the root directory are included in the package.

## ChangeLog

- [Releases](https://github.com/akabekobeko/npm-icon-gen/releases)

## License

- [MIT](LICENSE)
