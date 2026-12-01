// Third-party identities + owner-requested modern system skin. See sources.json / README.md.
import art0 from './alipay.png';
import art1 from './bilibili.png';
import art2 from './railway12306.png';
import art3 from './redbook.png';
import art4 from './tencent_meeting.png';
import art5 from './wechat.png';
import art6 from './wechat_reading.png';
import art7 from './amap.png';
import art8 from './ebay.png';
import art9 from './reddit.png';
import art10 from './spotify.png';
import art11 from './x.png';
import art12 from './harmony7-calendar.png';
import art13 from './harmony7-clock.png';
import art14 from './harmony-reference-calculator.png';
import art15 from './weather-harmony7.png';
import art16 from './harmony-reference-compass.png';
import art17 from './phone-user-reference.png';
import art18 from './messages-user-reference.png';
import art19 from './browser-harmony7.png';
import art20 from './harmony7-gallery.png';
import art21 from './harmony7-notes.png';
import art22 from './harmony-reference-files.png';
import art23 from './harmony-reference-settings.png';
import art24 from './harmony7-email.png';
import art25 from './harmony7-themes.png';

const appArtwork: ReadonlyMap<string, string> = new Map([
  ['com.eg.android.AlipayGphone', art0],
  ['com.bilibili.app.in', art1],
  ['com.MobileTicket', art2],
  ['com.xingin.xhs', art3],
  ['com.tencent.wemeet.app', art4],
  ['com.tencent.mm', art5],
  ['com.tencent.weread', art6],
  ['com.autonavi.minimap', art7],
  ['com.ebay.mobile', art8],
  ['com.reddit.frontpage', art9],
  ['com.spotify.music', art10],
  ['com.twitter.android', art11],
  ['com.android.calendar', art12],
  ['com.android.deskclock', art13],
  ['com.miui.calculator', art14],
  ['com.android.calculator2', art14],
  ['com.miui.weather2', art15],
  ['com.miui.compass', art16],
  ['com.android.contacts', art17],
  ['com.android.mms', art18],
  ['com.miui.browser', art19],
  ['com.miui.gallery', art20],
  ['com.miui.notes', art21],
  ['com.android.fileexplorer', art22],
  ['com.android.settings', art23],
  ['dev.mobilegym.email', art24],
  ['com.android.thememanager', art25],
]);

export function getAppArtwork(packageName: string | undefined): string | undefined {
  return packageName ? appArtwork.get(packageName) : undefined;
}
