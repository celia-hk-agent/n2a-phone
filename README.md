# N2A Phone

本仓库维护 N2A 手机界面、应用、OS、资源和公开 phone SDK。源码取自 N2A-Center 的模块拆分基线 `b87836c8daf98d22ecd1d4b302e1d9e4d7e81410`，保留原有功能。源码采用 [Apache-2.0](LICENSE)，第三方与数据许可见 [NOTICE](NOTICE) 和 [LICENSE-DATA](LICENSE-DATA)。

需要 Node.js 22 和 npm。构建脚本只从本仓库和显式 peer 仓库读取列出的源文件；绝不读取集成仓库。默认相邻目录为 `../n2a-services`。可用环境变量覆盖：

```sh
npm ci --ignore-scripts
export N2A_SERVICES_DIR=/absolute/path/to/n2a-services
npm test
npm run build
```

依赖 checkout 需要使用兼容本分支的版本；服务类型仅作为编译期契约。输出在 `dist/`，构建中间文件在 `.module-stage/`，两者均可删除。phone 构建包含手机界面与 `@n2a/phone` SDK 及声明，真实通话依赖宿主提供 voice-key；无宿主时能力保持关闭。

CI 在私有仓库间读取 peer 时需要配置只读 `N2A_MODULES_READ_TOKEN` secret。集成构建、跨模块测试与运行服务由工作区负责。
