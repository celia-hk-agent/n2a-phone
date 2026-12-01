import { useEffect, useState } from 'react';
import * as TimeService from '../TimeService';
import BroadcastBus, { ACTION_TIME_SET } from '../BroadcastBus';

/** Update immediately on a time jump, as well as during ordinary clock ticks. */
export function useSystemTime() {
  const [timestamp, setTimestamp] = useState(TimeService.now);
  useEffect(() => {
    const update = () => setTimestamp(TimeService.now());
    const stop = BroadcastBus.registerReceiver(ACTION_TIME_SET, update);
    const timer = window.setInterval(update, 1000);
    update();
    return () => { stop(); window.clearInterval(timer); };
  }, []);
  return timestamp;
}
