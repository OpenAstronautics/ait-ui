# AIT UI (`@ait/ait-ui`)

English · [简体中文](README.zh-CN.md)

Shared, domain-neutral React interface primitives, semantic theme tokens, and desktop chrome components for **AIT Software Collection** applications under [OpenAstronautics](https://github.com/OpenAstronautics).

## Status

Public release **v0.1.1** (`Apache-2.0`), consumed by `OpenAstronautics/ait-pulse` and `OpenAstronautics/ait-toolbox` via pinned GitHub Release `.tgz` archives with SHA-256 and npm SHA-512 integrity verification.

## Build and test

Requires Node.js 20+ and npm with lockfile v3 support.

```bash
npm ci --ignore-scripts
npm test
npm run gallery:build
npm pack --pack-destination ./dist-pack
```

For offline builds, pass `--offline --cache <npm-cache-dir>` to `npm ci`.

## Consumer usage

Download the pinned `ait-ait-ui-0.1.1.tgz` archive from [GitHub Releases](https://github.com/OpenAstronautics/ait-ui/releases) (or build it from this repository at tag `v0.1.1`), verify its SHA-256 digest, and reference it as a local tarball dependency in your application. Import `@ait/ait-ui/styles.css` and/or `@ait/ait-ui/desktop.css` explicitly. React 19 is a peer dependency.

See [DESKTOP.md](DESKTOP.md) for the desktop shell recipe, [ARCHITECTURE.md](ARCHITECTURE.md) for AIT-4L layer boundaries, and [PROVENANCE.md](PROVENANCE.md) for dependency details.

## License

Licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE). All gallery examples and unit fixtures use synthetic data only.

## Assistant 0.3

Pass localized provider presets, suggested questions and a read-only context preview to AssistantPanel. The panel starts locally. Changing the destination clears the password and sharing consent. The host supplies transport, policy and lifecycle.
