import React from 'react';
import {InlineComposer} from './InlineComposer';
import {useXPreferences} from './preferences';
import {openActionBoard} from '../../mobile/boardState';
import {pushX} from './navigation';

/** Home is an overview entry: no off-screen notification IDs are claimed visible. */
export function LauncherComposer(){
  const p=useXPreferences();
  const openProposal=(id:string)=>{
    openActionBoard();
    // The overview first activates its surface, then receives the explicit detail route.
    requestAnimationFrame(()=>pushX('proposal:'+id));
  };
  return <div data-inline-host="launcher" className={'luma-phone xy-launcher-composer'+(p.largeText?' large-text':'')+(p.reduceTransparency?' reduce-transparency':'')}>
    <InlineComposer surface="overview" onOpenProposal={openProposal}/>
  </div>;
}
