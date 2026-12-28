# TrendRadar 移动端（iOS / Android）

用 [Capacitor](https://capacitorjs.com/) 把 TrendRadar 的 H5 热点报告装进原生 App。两端共用 `src/` 里的一份代码。

## 功能

- 打开你自己部署的报告网址，可随时在设置中更换
- 保存最近一次报告，断网时仍可阅读
- 新闻链接在 App 内置浏览器打开，不会离开报告页
- 把报告生成图片，通过系统分享面板发送或存入相册，长报告自动分段
- 回到前台时，若内容超过 10 分钟会自动刷新

## 准备报告网址

App 只负责展示，报告仍由 TrendRadar 生成。网址需返回 TrendRadar 的 `index.html`：

| 部署方式 | 填写的网址 | 注意 |
|---|---|---|
| 公网静态托管 | `https://你的域名/` | 公网地址必须是 https |
| Docker（局域网） | `http://192.168.x.x:8080/` | 见下方说明 |

Docker 默认只监听本机。要让手机访问，需在 `docker/.env` 设置 `ENABLE_WEBSERVER=true`，并把 `docker-compose.yml` 的端口映射由 `127.0.0.1:` 开头改为不带 IP：

```yaml
ports:
  - "${WEBSERVER_PORT:-8080}:${WEBSERVER_PORT:-8080}"
```

这样同一网络内的设备都能看到报告，请只在可信网络中使用。

## 安装与运行

需要 Node.js 24。Android 需要 Android Studio（JDK 21、SDK 37），iOS 需要 macOS 和 Xcode。

```bash
cd mobile
npm ci

npm run dev       # 浏览器预览界面
npm run android   # 构建并用 Android Studio 打开
npm run ios       # 构建并用 Xcode 打开
npm test          # 单元测试
```

浏览器预览受跨域限制，通常只能查看示例报告；真机走原生网络，不受影响。

不打开 Android Studio 直接出包：

```bash
npm run sync
cd android && ./gradlew assembleDebug
# 产物：app/build/outputs/apk/debug/app-debug.apk
```

iOS 真机运行：在 Xcode 的 **Signing & Capabilities** 里选择你的开发者账号。

## 目录

| 路径 | 作用 |
|---|---|
| `src/main.ts` | 界面与流程 |
| `src/platform.ts` | 原生能力：网络、缓存、分享 |
| `src/report.ts` | 清洗报告 HTML、识别外链 |
| `src/capture.ts` | 生成分享图片 |
| `src/source.ts` | 校验报告网址 |
| `android/`、`ios/` | 原生工程 |

报告与 App 同源渲染，所以远程页面里的脚本会全部移除，避免第三方内容调用原生能力。

## 发布前

- 应用 ID 是 `com.trendradar.mobile`，上架后不能修改。如需更换，要同时改 `capacitor.config.json`、`android/app/build.gradle`、`android/app/src/main/res/values/strings.xml`，以及 Xcode 里的 Bundle Identifier
- Android 正式包需要自己的签名密钥，请勿提交到仓库
- App Store 审核指南 4.2 对“只套网页”的应用较严格，GPL-3.0 与 App Store 条款也可能冲突，上架前请先确认

## 许可证

与主项目一致，GPL-3.0。
