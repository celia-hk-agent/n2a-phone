# Application identity assets

Retrieved/reviewed 2026-11-07. These are third-party brand assets for identifying software in the research simulator, not newly drawn icons. Brand ownership is retained; these files are **not** relicensed under the repository's Apache code license. No affiliation or live service integration is implied.

The notification, proposal and conversation renderers share `AppBadge`. News source rows use the same registry at a smaller size. Assets are bundled locally by Vite (hashed URLs); no runtime calls to icon CDNs, account APIs or favicon aggregators are needed. Colors and proportions are preserved. Functional controls and unbranded simulated Email/Calendar use neutral system symbols, not an unrelated Gmail or Apple identity. Unknown source names use a neutral fallback, with the source name still visible.

Sources were verified against official publisher identities in Apple's public App Store lookup/search API, official websites and the installed official desktop bundle. Prefer a non-campaign official website asset where available. Bilibili uses its official 32px website TV mark; it is not a high-resolution launcher asset. Codex uses the product-specific terminal artwork from the installed OpenAI desktop bundle, not ChatGPT's Blossom mark. Xiaoyi reuses the Huawei official orb already recorded in `studio/assets/SOURCES.md`. The map notification maps to AutoNavi because the simulator manifest declares `com.autonavi.minimap`.

Only resizing/format conversion was applied, plus removal of transparent OS padding around Codex. Keep [sources.json](sources.json) with original and bundled hashes when updating artwork. Do not overwrite past UI/build evidence or treat icon identity as a new connector capability.

| Asset | Source |
| --- | --- |
| `wechat.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/84/6b/3a/846b3ab8-9dea-e3e5-861e-f6ecaa0b3387/AppIcon-0-0-1x_U007epad-0-1-0-sRGB-0-0-85-220.png/512x512bb.jpg) |
| `feishu.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/b0/94/8e/b0948ef2-7330-e24c-75bb-42cd6fa69ce4/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-85-220.png/512x512bb.jpg) |
| `futu.png` | [Official asset](https://static.futunn.com/futunn_common/images/nn_logo.png) |
| `redbook.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/38/bd/a2/38bda237-424d-e201-35a4-e4485ce4a4fc/AppIcon-0-0-1x_U007epad-0-11-0-85-220.png/512x512bb.jpg) |
| `bilibili.png` | [Official asset](https://www.bilibili.com/favicon.ico) |
| `zhihu.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a4/33/69/a43369ac-cef8-3356-4fae-fb504841e37d/AppIcon-0-0-1x_U007emarketing-0-7-0-sRGB-85-220.png/512x512bb.jpg) |
| `weibo.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/45/56/6e/45566e38-bcb0-f50f-0adc-eabee4b0a948/WeiboAppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg) |
| `douyin.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/a4/4d/bc/a44dbc69-cbdf-b68c-ea88-d449683563e9/AppIcon-0-0-1x_U007emarketing-0-0-0-7-0-0-85-220.png/512x512bb.jpg) |
| `meituan.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/cc/1f/5d/cc1f5dcb-92b6-0e0b-6f08-7a40e16e49d0/AppIcon-0-0-1x_U007emarketing-0-0-0-7-0-0-sRGB-85-220.png/512x512bb.jpg) |
| `ctrip.png` | [Official asset](https://pic.c-ctrip.com/h5/common/144.png?v=1.0) |
| `taobao.png` | [Official asset](https://img.alicdn.com/tps/i3/T1OjaVFl4dXXa.JOZB-114-114.png) |
| `toutiao.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/e2/95/13/e29513ad-7991-97dc-33ed-532f87ad2754/AppIcon-News-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg) |
| `x.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/66/9c/7c/669c7c1b-b5c8-93e5-4c08-7d8ca52d7b84/ProductionAppIcon-0-0-1x_U007emarketing-0-8-0-0-0-85-220.png/512x512bb.jpg) |
| `youtube.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/be/56/df/be56dfa2-70bd-feb2-b666-38277eb5be3b/logo_youtube_2024_q4_color-0-0-1x_U007emarketing-0-0-0-7-0-0-0-85-220.png/512x512bb.jpg) |
| `claude.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/fd/6d/38/fd6d38a7-9464-7fc5-c6d2-9ea0e83eebda/AppIcon-0-0-1x_U007epad-0-1-85-220.png/512x512bb.jpg) |
| `arxiv.png` | [Official asset](https://arxiv.org/static/browse/0.3.4/images/icons/apple-touch-icon.png) |
| `github.png` | [Official asset](https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png) |
| `huggingface.svg` | [Official asset](https://huggingface.co/front/assets/huggingface_logo-noborder.svg) |
| `hackernews.svg` | [Official asset](https://news.ycombinator.com/y18.svg) |
| `codex.png` | Installed official desktop bundle: Contents/Resources/icon-codex-dark-color.png |
| `xiaoyi.png` | [Official asset](https://consumer.huawei.com/content/dam/huawei-cbg-site/cn/mkt/mobileservices/celia-2026/images/hero/huawei-celia-ball.png) |
| `amap.png` | [Official asset](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/e5/df/cd/e5dfcd1f-948d-681f-29da-8d5c00e0ae45/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg) |
