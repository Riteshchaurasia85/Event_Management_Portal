import fs from 'fs';
import os from 'os';
import path from 'path';

export function getCachedMongodBinaryPath(): string | undefined {
  const candidate = path.join(os.homedir(), '.cache', 'mongodb-binaries', 'mongod-7.0.24.exe');
  if (fs.existsSync(candidate)) {
    return candidate;
  }
  return undefined;
}
