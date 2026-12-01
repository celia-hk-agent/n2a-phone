// Official local artwork; provenance and rights: assets/app-icons/README.md.
import wechat from "../assets/app-icons/wechat.png";
import feishu from "../assets/app-icons/feishu.png";
import futu from "../assets/app-icons/futu.png";
import redbook from "../assets/app-icons/redbook.png";
import bilibili from "../assets/app-icons/bilibili.png";
import zhihu from "../assets/app-icons/zhihu.png";
import weibo from "../assets/app-icons/weibo.png";
import douyin from "../assets/app-icons/douyin.png";
import meituan from "../assets/app-icons/meituan.png";
import ctrip from "../assets/app-icons/ctrip.png";
import taobao from "../assets/app-icons/taobao.png";
import toutiao from "../assets/app-icons/toutiao.png";
import x from "../assets/app-icons/x.png";
import youtube from "../assets/app-icons/youtube.png";
import claude from "../assets/app-icons/claude.png";
import arxiv from "../assets/app-icons/arxiv.png";
import github from "../assets/app-icons/github.png";
import huggingface from "../assets/app-icons/huggingface.svg";
import hackernews from "../assets/app-icons/hackernews.svg";
import codex from "../assets/app-icons/codex.png";
import xiaoyi from "../assets/app-icons/xiaoyi.png";
import amap from "../assets/app-icons/amap.png";

export const appIcons: Record<string, string> = {
  wechat,
  feishu,
  futu,
  redbook,
  bilibili,
  zhihu,
  weibo,
  douyin,
  meituan,
  ctrip,
  taobao,
  toutiao,
  x,
  youtube,
  claude,
  arxiv,
  github,
  huggingface,
  hackernews,
  codex,
  xiaoyi,
  amap,
};

const aliases: Record<string, string> = {
  assistant: "xiaoyi", celia: "xiaoyi", map: "amap",
  "微信": "wechat", "WeChat": "wechat", "飞书": "feishu", "Feishu": "feishu",
  "Codex · 电脑": "codex", "Codex": "codex", "Claude": "claude",
  "富途": "futu", "微博": "weibo", "小红书": "redbook",
  "哔哩哔哩": "bilibili", "B站": "bilibili", "知乎": "zhihu",
  "YouTube": "youtube", "X": "x", "Twitter": "x",
  "淘宝": "taobao", "美团": "meituan", "携程": "ctrip",
  "抖音": "douyin", "今日头条": "toutiao",
  "GitHub": "github", "Hugging Face": "huggingface",
  "arXiv": "arxiv", "Hacker News": "hackernews", "小艺": "xiaoyi",
};

export function resolveAppIconId(value: string) {
  return aliases[value] ?? value.toLowerCase();
}
