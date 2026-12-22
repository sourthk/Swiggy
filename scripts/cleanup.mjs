// Runs before "npm run dev": stops any mcp-remote left over from an earlier run
// (for example after closing Terminal without Ctrl+C). Leftovers can block the
// Swiggy login and show "MCP error -32000: Connection closed".
// With --logout it also deletes the saved Swiggy login, so the browser asks for
// your phone number and OTP again.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

try {
  if (process.platform === 'win32') execSync('taskkill /F /FI "COMMANDLINE eq *mcp-remote*" >NUL 2>&1', { stdio: 'ignore' });
  else execSync("pkill -f 'mcp-remote https://mcp.swiggy.com' || true", { stdio: 'ignore' });
} catch { /* nothing to stop */ }

if (process.argv.includes('--logout')) {
  const dir = path.join(os.homedir(), '.mcp-auth');
  try { fs.rmSync(dir, { recursive: true, force: true }); console.log('Cleared the saved Swiggy login. A browser tab will ask you to log in again.'); }
  catch (e) { console.log('Could not clear the saved login:', e.message); }
}
