import {afterEach,expect,it,vi} from 'vitest';
import * as TimeService from '../os/TimeService';
import {syncPhoneClock} from '../phone/mobile/phoneClock';
import type {PhoneState} from '../shared/types';
const state=(extra:Partial<PhoneState>={})=>({runId:'live',time:1000000,phase:'ready',clock:{mode:'realtime',wallAt:50000},...extra} as PhoneState);
afterEach(()=>{TimeService.useSimulatedTime(0,false);vi.useRealTimers();});
it('initializes a fresh task preview without a run ID or prior phone state',()=>{
  vi.useFakeTimers();vi.setSystemTime(50000);
  const preview=state({runId:undefined,clock:undefined});
  for(const previous of [null,undefined]){
    syncPhoneClock(preview,previous);
    expect(TimeService.now()).toBe(preview.time);
    vi.advanceTimersByTime(1000);
    expect(TimeService.now()).toBe(preview.time);
  }
});
it('flows before the first step, interpolates between polls, and aligns to an event',()=>{
  vi.useFakeTimers();vi.setSystemTime(50000);
  const ready=state();syncPhoneClock(ready);vi.advanceTimersByTime(5000);
  expect(TimeService.now()).toBe(1005000);
  syncPhoneClock(ready,ready);vi.advanceTimersByTime(1000);
  expect(TimeService.now()).toBe(1006000);
  const bootTime=TimeService.getBootTime();
  const event=state({phase:'running',time:2000000});syncPhoneClock(event,ready);
  expect(TimeService.getBootTime()).toBe(bootTime);
  expect(TimeService.now()).toBe(2000000);vi.advanceTimersByTime(3000);
  expect(TimeService.now()).toBe(2003000);
});
it('freezes read-only snapshots, terminal runs, restoration and legacy clocks',()=>{
  vi.useFakeTimers();vi.setSystemTime(50000);
  for(const change of [{readOnly:true},{phase:'failed'},{phase:'completed'},{phase:'timeout'},{phase:'restoring'},{rollbackFrozen:'event-1'},{clock:undefined}]){
    const live=state();syncPhoneClock(live);
    const frozen=state(change);syncPhoneClock(frozen,live);vi.advanceTimersByTime(5000);
    expect(TimeService.now()).toBe(frozen.time);
  }
});
it('resumes from a restored time, flows in playground, and resets inherited acceleration',()=>{
  vi.useFakeTimers();vi.setSystemTime(50000);
  TimeService.initTimeService({mode:'simulated',simulatedTime:0,speed:100});
  const frozen=state({phase:'restoring',time:9000});syncPhoneClock(frozen);
  const resumed=state({time:5000,phase:'playground'});syncPhoneClock(resumed,frozen);
  vi.advanceTimersByTime(2000);expect(TimeService.now()).toBe(7000);
  const other=state({runId:'new-run',time:5000,phase:'playground'});syncPhoneClock(other,resumed);
  expect(TimeService.now()).toBe(5000);
});
