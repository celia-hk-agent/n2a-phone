/** Read preset metadata only; live run files and write permissions are unchanged. */
// API 响应结构
interface ScanResult {
  totalFiles: number;
  totalDirectories: number;
  files: {
    path: string;
    uri: string;
    name: string;
    mimeType: string;
    size: number;
    modifiedAt?: number;
  }[];
  directories: {
    path: string;
    name: string;
    modifiedAt?: number;
  }[];
}

export async function scanSdcard(): Promise<ScanResult | null> {
  // Only a Vite development server owns this scanning endpoint. Production
  // Studio/static builds use the manifest emitted by the same build plugin.
  if (import.meta.env.DEV) {
    try {
      const response = await fetch('/api/sdcard');
      if (response.ok) {
        const result = await response.json();
        console.log(`[FileSystem] Scanned ${result.totalFiles} files from /api/sdcard`);
        return result;
      }
      console.warn(`[FileSystem] SD card scan API returned HTTP ${response.status}; trying the static manifest`);
    } catch (error) {
      console.warn('[FileSystem] SD card scan API unavailable; trying the static manifest', error);
    }
  }

  try {
    const response = await fetch(`${import.meta.env.BASE_URL}sdcard/manifest.json`);
    if (response.ok) {
      const result = await response.json();
      console.log(`[FileSystem] Loaded ${result.totalFiles} files from static manifest.json`);
      return result;
    }
    console.warn(`[FileSystem] SD card manifest returned HTTP ${response.status}`);
  } catch (error) {
    console.warn('[FileSystem] SD card manifest unavailable', error);
  }
  return null;
}
