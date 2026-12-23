/* Finds a Chromium-family browser for the preview pictures: named path, environment, usual install folders, PATH, then the
 * copies Playwright and Puppeteer download. Returns null when there is none. */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

export function findBrowser(named) {
  const env = process.env, home = homedir();
  if (named && !existsSync(named)) console.error(`--browser ${named} does not exist, looking for another one`);
  const fixed = [named, env.CHROME_PATH, env.PUPPETEER_EXECUTABLE_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'];
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable'];
  const onPath = list => (env.PATH || '').split(delimiter).filter(Boolean).flatMap(d => list.map(n => join(d, n)));
  // newest download first: folder names end in a build number
  const newest = d => { try { return readdirSync(d).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map(n => join(d, n)); } catch { return []; } };
  const caches = [env.PLAYWRIGHT_BROWSERS_PATH, join(home, '.cache/ms-playwright'), join(home, 'Library/Caches/ms-playwright'), join(home, 'AppData/Local/ms-playwright')].filter(Boolean);
  const downloads = [...caches.flatMap(newest).filter(d => /chromium-\d+$/.test(d)), ...newest(join(home, '.cache/puppeteer/chrome'))]
    .flatMap(d => ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'].map(f => join(d, f)));
  // Brave last: it works, but starts slower and may show first-run pages
  return [...fixed, ...onPath(names), ...downloads, ...onPath(['brave', 'brave-browser', 'vivaldi-stable'])].find(p => p && existsSync(p)) || null;
}
