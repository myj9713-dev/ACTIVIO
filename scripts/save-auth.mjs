import path from 'node:path';
import { chromium } from 'playwright';
import readline from 'node:readline';

const BASE_URL = process.env.TARGET_URL ?? 'https://activio-v2.vercel.app';
const authFilePath = path.resolve('scripts/auth.json');

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();
const page = await context.newPage();

await page.goto(BASE_URL, { waitUntil: 'networkidle' });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

await new Promise((resolve) => {
  rl.question('브라우저에서 로그인을 마친 뒤 Enter를 누르세요... ', () => {
    rl.close();
    resolve();
  });
});

await context.storageState({ path: authFilePath });
console.log('세션 저장 완료:', authFilePath);
await browser.close();
