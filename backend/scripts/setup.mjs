// Creates backend/.env from .env.example if it does not exist yet. Works on macOS, Windows and Linux
// (instead of `cp`, which Windows' Command Prompt does not have).
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = join(root, '.env');
if (existsSync(env)) console.log('.env already exists; left as it is.');
else { copyFileSync(join(root, '.env.example'), env); console.log('Created .env from .env.example.'); }
