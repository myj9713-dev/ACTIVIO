import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const BASE_URL = process.env.TARGET_URL ?? 'https://activio-v2.vercel.app';
const ROUTES = [
  '/dashboard',
  '/news',
  '/community',
  '/competitions',
  '/dojangs',
  '/mypage?tab=posts',
];

const authFilePath = path.resolve('scripts/auth.json');
const hasAuth = fs.existsSync(authFilePath);
console.log('인증 세션 사용 여부:', hasAuth, authFilePath);

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  ...(hasAuth ? { storageState: authFilePath } : {}),
});

try {
  for (const route of ROUTES) {
    const page = await context.newPage();
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });

    const results = await new AxeBuilder({ page }).analyze();
    console.log(`\n=== ${route} | 위반: ${results.violations.length}건 ===`);

    for (const v of results.violations) {
      console.log(
        `- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}개 요소)`,
      );
    }

    await page.close();
  }
} finally {
  await browser.close();
}
