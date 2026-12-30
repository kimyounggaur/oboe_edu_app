// Run after npm run build and npm start. Uses a fresh profile to test first load, WebGL and offline.
import { chromium, expect } from '@playwright/test';

const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-unsafe-swiftshader']
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
page.on('pageerror', error => errors.push(error.message));
page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
const button = name => page.getByRole('button', {name, exact:true});
const wait3D = () => page.locator('.scene.ready canvas').waitFor({timeout:60000});
const save = async name => {
  if (process.env.SHOT_DIR) await page.screenshot({path:process.env.SHOT_DIR + '/' + name + '.png'});
};
try {
  await page.goto(base);
  await wait3D();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {timeout:60000});
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await save('mobile');
  const canvas = page.locator('.scene canvas');
  const c4 = await canvas.screenshot();
  await button('소리 듣기').tap();
  await expect(button('소리 정지')).toBeVisible();
  await expect(button('소리 듣기')).toBeVisible({timeout:8000});
  await button('높은 계이름').tap();
  await button('높은 레 D5').tap();
  await expect(page.locator('.pitch-name b')).toHaveText('D5');
  await expect(page.locator('.legend .half')).toBeVisible();
  await page.waitForTimeout(1600);
  expect((await canvas.screenshot()).equals(c4)).toBe(false);
  await button('느리게 보기').tap();
  await button('동작 다시 보기').tap();
  await page.locator('.view-picker select').selectOption('key-half');
  await page.waitForTimeout(1400);
  await save('half');
  await button('손을 반투명하게 보기').tap();
  await button('크게 보기').tap();
  await expect(page.locator('.view.expanded')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.view.expanded')).toHaveCount(0);
  await button('시점 초기화').tap();
  await expect(page.locator('.view-picker select')).toHaveValue('front');
  console.log('Mobile WebGL, replay, audio, half-hole and camera controls passed');
  await page.context().setOffline(true);
  await page.setViewportSize({width:1440,height:900});
  await page.reload();
  await wait3D();
  await page.waitForTimeout(800);
  await save('desktop');
  await page.keyboard.press('Alt+Digit0');
  await expect(page.locator('.pitch-name b')).toHaveText('B♭5');
  await button('확대').click();
  await expect(page.locator('.view-picker select')).toHaveValue('free');
  await button('시점 초기화').click();
  await page.goto(new URL('./?mode=quiz', base).href);
  await expect(button('10문제 시작')).toBeVisible();
  await button('10문제 시작').click();
  await wait3D();
  await expect(page.locator('.choices button')).toHaveCount(4);
  expect(errors).toEqual([]);
  console.log('Offline reload with WebGL, Alt+0, zoom, quiz shortcut passed');
} finally {
  await browser.close();
}
