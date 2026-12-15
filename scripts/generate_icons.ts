import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const result = Bun.spawnSync([
  process.execPath,
  join(root, 'node_modules/@tauri-apps/cli/tauri.js'),
  'icon',
  'src-tauri/icon-manifest.json',
], { cwd: root, stdout: 'inherit', stderr: 'inherit' });

if (result.exitCode !== 0) process.exit(result.exitCode || 1);

await Promise.all([
  copyFile(
    join(root, 'src-tauri/gen/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'),
    join(root, 'src-tauri/gen/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml'),
  ),
  copyFile(join(root, 'src-tauri/icons/32x32.png'), join(root, 'public/favicon-32x32.png')),
  copyFile(join(root, 'src-tauri/icons/ios/AppIcon-60x60@3x.png'), join(root, 'public/apple-touch-icon.png')),
]);

console.log('KINETIQ icons generated for Tauri, the web favicon and Apple touch icon.');
