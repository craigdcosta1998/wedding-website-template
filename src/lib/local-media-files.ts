// ABOUTME: Resolve fixed local media paths without allowing traversal or symlink escapes.
import 'server-only';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';

export async function resolveLocalMediaFile(relativeFile: string) {
  try {
    const root = await realpath(/* turbopackIgnore: true */ process.env.WEDDING_LOCAL_PHOTO_ROOT || path.join(process.cwd(), 'pictures_to_use'));
    const file = await realpath(path.join(root, relativeFile));
    const relative = path.relative(root, file);
    if (!relative || relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) return null;
    const info = await stat(file);
    return info.isFile() ? { file, size: info.size } : null;
  } catch {
    return null;
  }
}