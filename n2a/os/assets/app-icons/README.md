# Launcher identities: HarmonyOS system skin and authentic product logos

Updated 2026-11-11, UI revision `2026.11.11.3`. The owner superseded the earlier iOS skin with a **HarmonyOS-first desktop**. `AppIcon` supplies the same artwork to the app grid, hotseat, search (historical/standalone renderers), folders, drag previews, splash and recent tasks. Notifications continue using their separate `AppBadge` registry; their layout is unchanged.

## Active sources and honest limits

- Eight system images are cropped from the **current official HarmonyOS 7** product visuals: Calendar, Clock, Notes, Gallery, Mail, Themes, Browser and Weather. Native pixels are retained; only exterior marketing background is removed with documented alpha/crop transforms. These are official marketing artwork, not authenticated device-build extractions.
- Phone, Messages, Settings, Calculator, Compass and Files use the **owner-provided HarmonyOS desktop reference**. Their exact OS build is unverified. They must not be described as HarmonyOS 7 originals. Most are 128–131px; Files is 92×93px and remains a prototype-quality source requiring replacement for a high-resolution product release. Searches of current official material did not establish suitable full-resolution replacements for these six.
- The 12 third-party products retain the prior publisher-verified original logos. Their App Store artwork is the same product identity, not an assertion that the simulator runs its iOS binary.
- 27 installed packages map to 26 bundled images; the two calculator implementations share an image. Answer Sheet keeps the project's own symbol. No actively imported system icon uses an Apple substitute. Previous iOS assets and source history remain in Git for rollback.

The [source register](sources.json) records original/bundled hashes, coordinates, native size, source page or owner reference and transformations for each mapping. The original owner reference filename and hash identify the input without committing an unrelated personal screenshot. Current app identity plates are static official/reference artwork; their printed calendar/clock marks are not a system-time display. **Live time and date are provided by the widgets and status bar.**

## Rendering and integration

Apply one rounded mask to the original image; no second tile, square outline, recoloring or extra icon frame. Preserve its alpha, proportions and native plate. Verified identity artwork takes precedence over a theme pack's substitute. Unmapped apps retain the existing fallback. All assets are bundled locally, with no runtime hotlinks.

System-skin mapping changes only presentation. Android package IDs, intents, routes, business data and execution capabilities remain unchanged. A Huawei Browser picture does not replace the simulated Browser implementation. New builds of historical renderers share this OS component; frozen previous distributions remain intact.

## Current mapping

| Package | Artwork | Source evidence |
| --- | --- | --- |
| `com.eg.android.AlipayGphone` | `alipay.png` | Verified third-party publisher |
| `com.bilibili.app.in` | `bilibili.png` | Verified third-party publisher |
| `com.MobileTicket` | `railway12306.png` | Verified third-party publisher |
| `com.xingin.xhs` | `redbook.png` | Verified third-party publisher |
| `com.tencent.wemeet.app` | `tencent_meeting.png` | Verified third-party publisher |
| `com.tencent.mm` | `wechat.png` | Verified third-party publisher |
| `com.tencent.weread` | `wechat_reading.png` | Verified third-party publisher |
| `com.autonavi.minimap` | `amap.png` | Verified third-party publisher |
| `com.ebay.mobile` | `ebay.png` | Verified third-party publisher |
| `com.reddit.frontpage` | `reddit.png` | Verified third-party publisher |
| `com.spotify.music` | `spotify.png` | Verified third-party publisher |
| `com.twitter.android` | `x.png` | Verified third-party publisher |
| `com.android.calendar` | `harmony7-calendar.png` | Official HarmonyOS 7 visual |
| `com.android.deskclock` | `harmony7-clock.png` | Official HarmonyOS 7 visual |
| `com.miui.calculator` | `harmony-reference-calculator.png` | Owner HarmonyOS reference; build unverified |
| `com.android.calculator2` | `harmony-reference-calculator.png` | Owner HarmonyOS reference; build unverified |
| `com.miui.weather2` | `weather-harmony7.png` | Official HarmonyOS 7 visual |
| `com.miui.compass` | `harmony-reference-compass.png` | Owner HarmonyOS reference; build unverified |
| `com.android.contacts` | `phone-user-reference.png` | Owner HarmonyOS reference; build unverified |
| `com.android.mms` | `messages-user-reference.png` | Owner HarmonyOS reference; build unverified |
| `com.miui.browser` | `browser-harmony7.png` | Official HarmonyOS 7 visual |
| `com.miui.gallery` | `harmony7-gallery.png` | Official HarmonyOS 7 visual |
| `com.miui.notes` | `harmony7-notes.png` | Official HarmonyOS 7 visual |
| `com.android.fileexplorer` | `harmony-reference-files.png` | Owner HarmonyOS reference; build unverified |
| `com.android.settings` | `harmony-reference-settings.png` | Owner HarmonyOS reference; build unverified |
| `dev.mobilegym.email` | `harmony7-email.png` | Official HarmonyOS 7 visual |
| `com.android.thememanager` | `harmony7-themes.png` | Official HarmonyOS 7 visual |

## Maintenance and rights

Brand artwork remains owned by its publisher; this repository's Apache license does not relicense it. Preserve provenance and review distribution rights before a public release. No generative redrawing was used.

When adding an icon, verify the exact product, retain the original reference and hash, record any crop/alpha processing, and inspect it on light/dark backgrounds at its actual target size. Do not substitute another app with a similar glyph. Upgrade the six reference assets only when a verified better source exists. Shared renderer selection is not source isolation or a native OS release.
