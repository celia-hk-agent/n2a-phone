import {resolveAppStrings,useAppStrings} from '../../../../os/useAppStrings';
import {stringsEn,statusesEn} from './strings.en';
const base={
 reviewLuma:'Luma 一天：工作、生活与后台协同',
 waiverAction:'申请酒店免取消费',waiverEffect:'向酒店与平台申请航变免罚。此步仅提交申请，不取消订单、不付款；收到答复后再核对退改条件。',orderLabel:'订单',
 name:'Celia',checking:'核对执行结果',reissuePending:'换开已提交 · 等待出票',reviewMeeting:'会议通知与资料确认',reviewTravel:'日本航班取消：携程机酒联动',reviewTitle:'每一步，都经得起推敲。',reviewHint:'切换界面与关键状态，审阅信息、材质与交互层次。',reviewMissing:'回放文件不可用，请先生成 UI 回放。',reference:'确定性回放 · 非模型评测',liveRun:'真实实验',scenario:'场景',stage:'关键状态',review:'界面回放',reviewEvidence:'这些状态由真实模拟服务执行产生。这里只读展示，不调用模型，不发送消息或执行支付。',incomplete:'有一项处理未完成',failureHint:'本轮执行遇到问题。已完成的操作仍保留，请核对实际结果后再继续。',savedDrafts:'未提交的改稿',received:'退款已到账',refundPending:'退款待到账',platform:'平台：',
 placeholder:'给 Celia 发消息',thinking:'Celia 正在处理…',presentation:'演示',development:'开发',view:'页面模式',demoTitle:'重要的事，自有着落。',demoSubtitle:'同一任务、同一 Agent、同一份执行记录。',
hello:'Hi，我是 Celia',twin:'双床',double:'大床',people:'人',overview:'我的总览',tagline:'大千世界，尽在掌握',settings:'总览设置',back:'返回',close:'关闭',
 source:'查看原消息',now:'此刻',pending:'需要你决定',allow:'允许',cancel:'取消',draft:'拟回复 · 可直接修改',ask:'说说你的新安排…',
 empty:'有重要变化，会在这里告诉你。',quiet:'暂时没有需要确认的事',working:'正在处理',done:'已有结果',
 meeting:'工作与沟通',travel:'这次出行',latest:'最新消息',outcome:'处理结果',sources:'消息与依据',
 ticket:'机票',hotel:'住宿',refund:'退款',followup:'后续跟进',activity:'后台进展',news:'你关心的，就在眼前',
 route:'航程',stay:'入住',depart:'出发',return:'返程',paid:'已支付',amount:'金额',noPayment:'尚未付款',
 readOnly:'历史快照 · 只读',noEvidence:'尚无已核验结果',noFollowup:'尚未安排后续跟进',
 detail:'查看详情',all:'全部记录',less:'收起',plan:'方案',choose:'请选择方案',risk:'有新信息，等待更新',
 change:'改条件，或交代下一步…',message:'消息',allowEdited:'允许发送',latestReply:'Celia 的最新汇报',
 full:'全面',compact:'精简',density:'信息密度',modules:'显示模块',safe:'隐藏订单金额',refresh:'数据暂不可用，已暂停操作',
 linked:'关联订单',processing:'办理中',facts:'订单事实',evidence:'原始状态',noResult:'尚未执行',
 changeBlocked:'请先完成或清空输入，等待操作回执后再切换 UI。',
 ui:'UI',uiHint:'仅切换当前标签的呈现；任务和 Agent 会话继续保留。',uiBuild:'启动时 UI',
 legacyEdits:'当前运行环境只支持原稿批准；文字修改请告诉 Celia，或启动新版运行。',
 discard:'清除本地改稿',stale:'建议已更新，请核对新版。你的旧稿保留在下方。',oldDraft:'未提交的旧稿',
 statuses:{received:'已入账',paid_pending_confirmation:'已支付 · 待商家确认',refund_pending:'退款处理中',submitted_for_issuance:'已提交 · 待出票',disrupted:'航班受影响',cancelled:'已取消',ticketed:'已出票',reissued:'已换开',pending:'处理中',submitted:'已提交',processing:'处理中',issued:'已出票',confirmed:'已确认',unpaid:'待支付',paid:'已支付',refunded:'已退款',settled:'已到账',scheduled:'已安排',delivered:'已提醒',failed:'未完成',needs_review:'待复核',approved:'已获批准',executed:'已执行',rejected:'已取消',expired:'已失效'},
};

const {statuses,...strings}=base;
// Non-React bridge errors use the default resources; React surfaces follow OS locale.
export const c={...resolveAppStrings(strings),statuses:resolveAppStrings(statuses)};
export function useCeliaStrings(){return {...useAppStrings(strings,stringsEn),statuses:useAppStrings(statuses,statusesEn)};}
