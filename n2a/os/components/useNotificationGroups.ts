import { useSyncExternalStore } from 'react';
import { AgentApprovalService } from '../AgentApprovalService';
import type { OSNotification } from '../types';
import { groupNotifications } from '../utils/groupNotifications';

export function useNotificationGroups(items: OSNotification[]) {
  const { proposals } = useSyncExternalStore(AgentApprovalService.subscribe, AgentApprovalService.getState);
  return groupNotifications(items, proposals);
}
