# AIT UI（`@ait/ait-ui`）

简体中文 · [English](README.md)

面向 [OpenAstronautics](https://github.com/OpenAstronautics) **AIT Software Collection** 的领域无关 React 通用界面组件库、主题令牌与桌面窗口基础组件。

## 当前状态

公开版本 **v0.1.1**（`Apache-2.0`），通过 GitHub Releases 分发经过 SHA-256 与 npm SHA-512 校验的 `.tgz` 归档，供 `OpenAstronautics/ait-pulse` 与 `OpenAstronautics/ait-toolbox` 固定消费。

## 构建与测试

需要 Node.js 20+ 与支持 lockfile v3 的 npm。

```bash
npm ci --ignore-scripts
npm test
npm run gallery:build
npm pack --pack-destination ./dist-pack
```

离线环境可在 `npm ci` 中附带 `--offline --cache <npm-cache-dir>`。

## 消费方式

从 [GitHub Releases](https://github.com/OpenAstronautics/ait-ui/releases) 下载固定版本的 `ait-ait-ui-0.1.1.tgz`（或在 `v0.1.1` 标签下本地构建），校验 SHA-256 摘要后在应用中按本地归档依赖引入。按需显式导入 `@ait/ait-ui/styles.css` 或 `@ait/ait-ui/desktop.css`，宿主应用需提供 React 19。

桌面窗口集成说明见 [DESKTOP.md](DESKTOP.md)，AIT-4L 分层边界见 [ARCHITECTURE.md](ARCHITECTURE.md)，依赖与归档说明见 [PROVENANCE.md](PROVENANCE.md)。

## 许可证

本仓库采用 [Apache License 2.0](LICENSE) 开源许可，详见 [NOTICE](NOTICE)。所有示例与测试数据均为合成数据。

## Assistant 0.3

AssistantPanel 支持连接预设、建议问题和只读上下文预览。默认使用本地查询。切换连接时清除密钥和共享授权，产品负责网络请求、授权校验和会话销毁。
