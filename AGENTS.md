# AIT UI Repository Instructions

- Keep product-specific business logic, domain persistence, credentials, and build outputs out of this repository.
- Retain reproducible lockfiles and verify changes with `npm test` and `npm run gallery:build`.

## AIT-4L Ownership

This repository implements the shared **UI** layer under the pinned [AIT-4L v0.3.0 standard](https://github.com/OpenAstronautics/AITSoftwareCollection/blob/dc5ba6feebb8302187e3bece629d9853be0b6353/standards/FOUR-LAYER-APPLICATION-ARCHITECTURE.md). See [ARCHITECTURE.md](ARCHITECTURE.md). Components receive product data and callbacks through explicit props or typed interfaces and must not import product modules, platform adapters, or native host APIs.
