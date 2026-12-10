import { describe, expect, it } from 'vitest';
import { isStale, presentationFacts } from '../phone/ui/freshness';
import { executionModel } from '../phone/ui/celia-v2/model';
import { domains } from '../phone/ui/xiaoyi-v3/model';
import type { PhoneState } from '../shared/types';
import meeting from '../public/ui-replays/meeting-task.json';
import world from '../public/ui-replays/luma-world-task.json';
const worldState = () => structuredClone(world.stages[0].state) as unknown as PhoneState;
describe('optional presentation freshness shares the simulated clock', () => {
  it('retains invalidated meeting briefings as history after both replies execute', () => {
    const state = structuredClone(meeting.stages[4].state) as unknown as PhoneState;
    const before = structuredClone(state), model = executionModel(state);
    expect(model.pending).toHaveLength(0); expect(model.receipts).toHaveLength(2);
    expect(model.currentBriefs).toHaveLength(0); expect(model.historicalBriefs).toHaveLength(2);
    expect(model.historicalBriefs[0].conclusion).toContain('等待你的确认'); expect(state).toEqual(before);
  });
  it('expires all domains at the simulated deadline, preserving detail records', () => {
    const state = worldState(); expect(Object.values(domains(state)).filter(Boolean)).toHaveLength(4);
    state.time = state.briefings![0].validUntil;
    expect(Object.values(domains(state)).filter(Boolean)).toHaveLength(0);
    expect(executionModel(state).currentBriefs).toHaveLength(0);
    const history = domains(state, 'all');
    expect(history.build?.stale).toBe(true); expect(history.portfolio?.stale).toBe(true);
    expect(history.build?.data.passed).toBe(48);
    expect(history.portfolio?.data).toEqual(state.observations!.find(o => o.kind === 'portfolio')?.data);
    expect(presentationFacts(state).observations.all.map(o => o.id)).toEqual(state.observations!.map(o => o.id));
  });
  it('honors service invalidation even with future expiry', () => {
    const state = worldState(); state.observations!.find(o => o.kind === 'build')!.stale = true;
    expect(domains(state).build).toBeUndefined(); expect(domains(state).portfolio).toBeDefined();
    expect(isStale({stale:true, validUntil: state.time + 1000}, state.time)).toBe(true);
  });
  it('keeps missing-expiry legacy facts and rejects invalid explicit expiry', () => {
    expect(isStale({}, 9999999999999)).toBe(false); expect(isStale({stale: true}, 1)).toBe(true);
    expect(isStale({validUntil:'invalid'}, 1)).toBe(true);
    expect(isStale({validUntil: 100}, 99)).toBe(false); expect(isStale({validUntil: 100}, 100)).toBe(true);
    expect(isStale({validUntil:'2026-11-06T17:30:00+08:00'}, 1793957399999)).toBe(false);
    expect(isStale({validUntil:'2026-11-06T17:30:00+08:00'}, 1793957400000)).toBe(true);
  });
  it('selects the newest current observation instead of array position', () => {
    const state = worldState(), build = structuredClone(state.observations!.find(o => o.kind === 'build')!);
    build.id = 'new-build'; build.observedAt = '2026-11-06T16:36:00+08:00'; state.observations!.push(build);
    expect(domains(state).build?.id).toBe('new-build');
  });
});
