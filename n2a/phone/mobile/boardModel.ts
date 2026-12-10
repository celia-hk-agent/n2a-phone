import type {PhoneState} from '../../shared/types';
import {strings as s} from '../../shared/res/phoneStrings';

export function boardItems(state:PhoneState,approvingId?:string){
  const proposals=[...state.proposals].sort((a,b)=>(b.decidedAt??b.createdAt??0)-(a.decidedAt??a.createdAt??0)||(b.sequence??0)-(a.sequence??0));
  return {
    pending:proposals.filter(p=>p.status==='pending'&&p.id!==approvingId),
    running:proposals.filter(p=>p.status==='executing'||p.id===approvingId),
    completed:proposals.filter(p=>p.status==='executed'),
    attention:proposals.filter(p=>p.status==='failed'),
    history:proposals.filter(p=>['rejected','cancelled','expired'].includes(p.status)),
    turns:state.turns.filter(t=>['queued','running'].includes(t.status)),
  };
}

// Digests only use supplied evidence. No invented picks, charges or exchange rates.
export function quietBriefs(state:PhoneState){
  const news=state.notifications.filter(n=>['bilibili','redbook','spotify','x','xiaohongshu'].includes(n.appId)&&(n.selected||['news_digest','curated'].includes(n.kind)));
  const bills=state.notifications.filter(n=>['alipay','meituan','boc','hsbc','hangseng','bank'].includes(n.appId)&&(/扣费|扣款|支付成功|消费|订阅|charged|payment/i.test(n.title+' '+n.body)||n.kind==='payment'));
  const totals=new Map<string,number>();
  let unknown=0;
  for(const bill of bills){
    const match=(bill.title+' '+bill.body).match(/(HK\$|US\$|CNY|RMB|HKD|USD|人民币|港币|美元|[¥￥$])\s*([\d,]+(?:\.\d{1,2})?)/i);
    const amount=typeof bill.amount==='number'?bill.amount:match?Number(match[2].replaceAll(',','')):undefined;
    const marker=bill.currency??match?.[1];
    const currency=marker&&/^(¥|￥|CNY|RMB|人民币)$/i.test(marker)?'CNY':marker&&/^(HK\$|HKD|港币)$/i.test(marker)?'HKD':marker&&/^(US\$|USD|美元)$/i.test(marker)?'USD':marker;
    if(amount===undefined||!Number.isFinite(amount)||!currency){unknown++;continue;}
    totals.set(currency,(totals.get(currency)??0)+amount);
  }
  return {news,bills,totals:[...totals].map(([currency,amount])=>({currency,amount})),unknown};
}

export function boardStatus(status:string){return ({executing:s.running,executed:s.completed,rejected:s.rejected,cancelled:s.cancelled,failed:s.failed,expired:s.cancelled} as Record<string,string>)[status]??s.awaitApproval;}
