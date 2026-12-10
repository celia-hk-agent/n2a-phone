import fs from 'node:fs';
import path from 'node:path';
import type {Plugin} from 'vite';

/**
 * Vite plugin for file system scanning with caching
 * Provides /api/sdcard endpoint - scans only when files change
 */
export function fileSystemPlugin(projectRoot: string): Plugin {
  const SDCARD_DIR = path.resolve(projectRoot, 'public/sdcard');

  // 缓存扫描结果
  let cachedResult: {
    totalFiles: number;
    totalDirectories: number;
    files: any[];
    directories: any[];
  } | null = null;
  let cacheValid = false;

  const MIME_TYPES: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.flac': 'audio/flac',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.txt': 'text/plain',
    '.json': 'application/json',
    '.zip': 'application/zip',
    '.apk': 'application/vnd.android.package-archive',
  };

  function getMimeType(fileName: string) {
    const ext = path.extname(fileName).toLowerCase();
    return MIME_TYPES[ext] || 'application/octet-stream';
  }

  function scanDirectory(dir: string, basePath = ''): { files: any[]; directories: any[] } {
    const result = { files: [] as any[], directories: [] as any[] };
    if (!fs.existsSync(dir)) return result;

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relativePath = basePath ? `${basePath}/${entry.name}` : entry.name;

      // Do not skip system dot directories (e.g. `.data`, `.cache`).
      // Only skip known noisy OS/generated files.
      if (entry.name === '.DS_Store' || entry.name === 'manifest.json') continue;

      if (entry.isDirectory()) {
        const stats = fs.statSync(fullPath);
        // 添加目录本身
        result.directories.push({
          path: '/sdcard/' + relativePath,
          name: entry.name,
          modifiedAt: stats.mtimeMs,
        });
        // 递归扫描子目录
        const sub = scanDirectory(fullPath, relativePath);
        result.files.push(...sub.files);
        result.directories.push(...sub.directories);
      } else if (entry.isFile()) {
        const stats = fs.statSync(fullPath);
        result.files.push({
          path: '/sdcard/' + relativePath,
          uri: '/sdcard/' + relativePath,
          name: entry.name,
          mimeType: getMimeType(entry.name),
          size: stats.size,
          modifiedAt: stats.mtimeMs,
        });
      }
    }
    return result;
  }

  function refreshCache() {
    if (!fs.existsSync(SDCARD_DIR)) {
      fs.mkdirSync(SDCARD_DIR, { recursive: true });
    }
    const { files, directories } = scanDirectory(SDCARD_DIR);
    cachedResult = {
      totalFiles: files.length,
      totalDirectories: directories.length,
      files,
      directories
    };
    cacheValid = true;
    console.log(`[sdcard] Scanned ${files.length} files, ${directories.length} directories`);
  }

  return {
    name: 'filesystem-api',

    // Build: emit static manifest so FileSystemService can discover files without /api/sdcard
    generateBundle() {
      const { files, directories } = scanDirectory(SDCARD_DIR);
      const manifest = {
        totalFiles: files.length,
        totalDirectories: directories.length,
        files,
        directories,
      };
      this.emitFile({
        type: 'asset',
        fileName: 'sdcard/manifest.json',
        source: JSON.stringify(manifest),
      });
      console.log(`[sdcard] Emitted manifest.json (${files.length} files, ${directories.length} dirs)`);
    },

    configureServer(server) {
      // 初始扫描
      refreshCache();

      // 监视文件变化，使缓存失效
      server.watcher.add(SDCARD_DIR);
      server.watcher.on('all', (event, filePath) => {
        if (filePath.startsWith(SDCARD_DIR)) {
          const basename = path.basename(filePath);
          // Only skip known OS-generated noise files, not system dot-directories like .data
          if (basename === '.DS_Store' || basename === 'manifest.json') return;
          cacheValid = false;
          console.log(`[sdcard] ${event}: ${path.relative(SDCARD_DIR, filePath)}`);
        }
      });

      // API 端点 - 使用缓存
      server.middlewares.use('/api/sdcard', (_req, res) => {
        try {
          // 只在缓存失效时重新扫描
          if (!cacheValid) {
            refreshCache();
          }

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(cachedResult));
        } catch (err: any) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
        }
      });
    },
  };
}
