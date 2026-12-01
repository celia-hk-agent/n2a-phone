/** Project only App-owned state; never overwrite methods with fixture keys. */
export function projectAppState(appId: string, data: Record<string, any>, current: Record<string, any>): Record<string, any> {
  const projected: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('_') || ['__proto__','constructor','prototype'].includes(key) || typeof current[key] === 'function') continue;
    if (key in current) projected[key] = value;
  }
  if (appId === 'notes' && !data.folders.some((folder: {id: string}) => folder.id === current.selectedFolderId)) {
    projected.selectedFolderId = 'all';
  }
  // Navigation remains local while business data comes from the experiment.
  if (appId === 'notes' && data.folders.some((folder: {id: string}) => folder.id === current.selectedFolderId)) delete projected.selectedFolderId;
  return projected;
}
