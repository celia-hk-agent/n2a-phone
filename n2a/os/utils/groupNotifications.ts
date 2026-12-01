/** Keep derived approval cards beside their source without changing storage order. */
export function groupNotifications<T extends { id: string; approvalId?: string }>(
  items: T[],
  proposals: { id: string; sourceNotificationId: string }[],
) {
  const sourceIds = new Set(items.filter(item => !item.approvalId).map(item => item.id));
  const proposalSources = new Map(proposals.map(proposal => [proposal.id, proposal.sourceNotificationId]));
  const children = new Map<string, T[]>();
  const roots: T[] = [];
  for (const item of items) {
    const sourceId = item.approvalId ? proposalSources.get(item.approvalId) : undefined;
    if (sourceId && sourceIds.has(sourceId)) {
      const siblings = children.get(sourceId) ?? [];
      siblings.push(item);
      children.set(sourceId, siblings);
    } else {
      // A restored proposal can outlive its volatile source notification.
      roots.push(item);
    }
  }
  return roots.map(notification => ({ notification, approvals: children.get(notification.id) ?? [] }));
}
