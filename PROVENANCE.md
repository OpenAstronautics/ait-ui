# Dependency Provenance and Package Contents

`@ait/ait-ui` is published under the Apache License, Version 2.0 by OpenAstronautics (`https://github.com/OpenAstronautics/ait-ui`).

## Runtime and build dependencies

- **Runtime peer dependency:** `react` (`^19.0.0`, MIT). No bundled third-party runtime dependencies are shipped inside the npm archive.
- **Development/build toolchain (excluded from published tarball):** TypeScript 6.0.3 (Apache-2.0), React / React DOM 19.3.1 (MIT), Vite 8.3.4 (MIT), Playwright Core 1.65.1 (Apache-2.0), all pinned with exact SHA-512 integrity hashes in `package-lock.json`.

## Distribution archive contents

The published `ait-ait-ui-<version>.tgz` archive contains only compiled ESM modules, TypeScript declarations, packaged stylesheets (`styles.css`, `desktop.css`), `LICENSE`, `NOTICE`, `README.md`, `README.zh-CN.md`, `PROVENANCE.md`, and `DESKTOP.md`. Gallery code, `node_modules`, and test logs are excluded.
