# Xiaoyi V3 visual source record

The V3 renderer imports eight Luma V9 CSS source files from an external `outputs/luma-next/` directory using [`scripts/dev/import_luma_css.cjs`](../../../../scripts/dev/import_luma_css.cjs). The source files are not copied individually into this repository. [`sources.json`](sources.json) records the SHA-256 of each imported source file as supplied to that import. The table below preserves those recorded digests.

| Source file | SHA-256 |
| --- | --- |
| `phone-v4.css` | `24590c393e30fd81e377a7a94ce6c1ff27ce35b16b3e8471c70cd23acb4635d4` |
| `domain-chat-v4.css` | `3257452e44a66013c66aedc3f96bdc2e95e895777e71aaceb49948d5464f9558` |
| `liquid-glass-v4.css` | `99c56e2b0a188623e8bfda43f558a305f9ea92ce2e27b9040e4015754b34757f` |
| `clear-glass-v4.css` | `4e96ccf4f936a98593fcf99cbb4bae9cb22555a777bf4bbcedb7727de772e813` |
| `elegant-v4.css` | `770f1d4a2703a2c18a9bf7cc7cb2ecfdf967617ed101fd587b4cc29fd4bed92c` |
| `transparent-v4.css` | `32cfa427ca58ee11a893997e074288e6421eec8988e781fcbe29b742694cc71c` |
| `hub-native-v4.css` | `62be7b5a1c81f9c908cbd7c2b799f13faebcdeb6886982288129d4ad987c9cd4` |
| `personal-news-v4.css` | `59d324bf207034308b9b2222e1352514fabd1bf7e0d071d9bd1e656c2b20a794` |

The imported, selector-scoped composite checked into this directory is `luma-v9.css`, SHA-256 `b286e4cf1789c8f6c58840a2d7cd9193528f090b8b96458c4dbe6c8e73972e1c`. The importer preserves the CSS rules while scoping selectors under `.luma-phone`, maps the source surface/scroll/phone selectors to the V3 wrapper, and redirects the referenced wallpaper to the existing Celia V2 wallpaper asset. V3's adapter stylesheet provides its own 390 px canvas and scales that canvas uniformly by `0.9230769231` into the 360 px phone viewport.

The manifest records content identity, not a source URL, license grant, author identity, or verification of the original hosting location. Those details are not present in the imported file manifest and must be resolved before redistributing the source assets outside this repository. Local availability and matching hashes do not establish upstream rights. The CSS files are reference material for the opt-in renderer; they do not alter `original`, V1, or V2.
