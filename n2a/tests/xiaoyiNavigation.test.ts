import {beforeEach,describe,expect,it} from 'vitest';
import {activateXSurface,backX,clearXDetails,pushX,resetX,useXNavigation} from '../phone/ui/xiaoyi-v3/navigation';
describe('Xiaoyi system detail continuity',()=>{
 beforeEach(()=>useXNavigation.setState({stack:[],runId:undefined,surface:undefined}));
 it('keeps a detail while its surface rerenders, but clears it when switching surfaces',()=>{
  activateXSurface('overview');pushX('following');pushX('story:research1');activateXSurface('overview');expect(useXNavigation.getState().stack).toEqual(['following','story:research1']);
  activateXSurface('chat');expect(useXNavigation.getState().stack).toEqual([]);
 });
 it('returns to the previous list and clears before opening the original app',()=>{
  pushX('following');pushX('story:research1');backX();expect(useXNavigation.getState().stack).toEqual(['following']);clearXDetails();expect(useXNavigation.getState().stack).toEqual([]);
 });
 it('does not carry a source identity into another run',()=>{
  resetX('one');pushX('proposal:p1');resetX('one');expect(useXNavigation.getState().stack).toHaveLength(1);resetX('two');expect(useXNavigation.getState().stack).toEqual([]);
 });
});
