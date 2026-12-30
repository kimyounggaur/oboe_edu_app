// Start the app first, then run node scripts/check-ui.mjs.
// APP_URL and CHROMIUM_PATH can point to another local server or Chromium binary.
import { chromium, expect } from '@playwright/test';

const url = process.env.APP_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const errors = [];
const banks = [
  ['Control', 'C4 D4 E4 F4 G4 A4 B4 C5'],
  ['Shift', 'C5 D5 E5 F5 G5 A5 B5 C6'],
  ['Alt', 'C♯4 E♭4 F♯4 G♯4 B♭4 C♯5 E♭5 F♯5 G♯5 B♭5'],
];
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function open(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 },
    isMobile: mobile, hasTouch: mobile,
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.addInitScript(() => {
    localStorage.setItem('oboe-fingering-settings', JSON.stringify({ flat: true }));
  });
  await page.goto(url);
  await expect(page.locator('.pitch-name b')).toHaveText('C4');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page;
}

async function checkPitch(page, pitch) {
  await expect(page.locator('.pitch-name b')).toHaveText(pitch);
  await expect(page.locator('.pad[aria-pressed=true] small')).toHaveText(pitch);
  const id = pitch.replace('♯', 's').replace('♭', 'b');
  const photo = page.locator('.scene img.pic');
  await expect(photo).toHaveAttribute('src', new RegExp(`/pic/${id}\\.webp$`));
  await photo.evaluate(img => img.decode());
}

async function checkWidth(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

async function keyboard() {
  const page = await open(false);
  await page.keyboard.press('2');
  await checkPitch(page, 'D4');
  for (const [modifier, notes] of banks) {
    for (const [index, pitch] of notes.split(' ').entries()) {
      const digit = (index + 1) % 10;
      await page.keyboard.press(`${modifier}+Digit${digit}`);
      await checkPitch(page, pitch);
      // C5 belongs to two banks. The pitch alone cannot distinguish Ctrl+8 and Shift+1.
      await expect(page.locator('.pad[aria-pressed=true]')).toHaveAttribute('aria-keyshortcuts', `${modifier}+${digit} ${digit}`);
    }
    await checkWidth(page);
  }
  await page.keyboard.press('Shift+Slash');
  await expect(page.getByRole('dialog', { name: '단축키 안내' })).toBeVisible();
  await page.keyboard.press('1');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await checkPitch(page, 'B♭5');
  await page.keyboard.press('1');
  await checkPitch(page, 'C♯4');
  await page.close();
  console.log('Keyboard passed (25 pitches, 26 shortcuts, active-bank fallback, dialog)');
}

async function touch() {
  const page = await open(true);
  const tap = name => button(page, name).tap();
  await checkWidth(page);
  await tap('높은 계이름');
  await checkPitch(page, 'C5');
  await tap('높은 레 D5');
  await checkPitch(page, 'D5');
  await tap('반음');
  await expect(page.locator('.pad')).toHaveCount(10);
  await tap('높은 시♭ B♭5');
  await checkPitch(page, 'B♭5');
  await checkWidth(page);
  await tap('낮은 계이름');
  await tap('파 F4');
  await tap('다른 운지');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /포크 파/ }).tap();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.scene img.pic')).toHaveAttribute('src', /\/pic\/F4_alt2\.webp$/);
  await tap('음계 연주');
  await checkPitch(page, 'D4');
  await tap('음계 연주 정지');
  await tap('설정 및 도움말');
  await dialog.getByRole('button', { name: /레 → 높은 레/ }).tap();
  await tap('되풀이해서 보기');
  await expect(page.locator('.pair .active-pose')).toContainText('D5');
  await tap('멈추기');
  await tap('음 배우기로 돌아가기');
  await checkPitch(page, 'D5');
  await tap('퀴즈');
  await tap('10문제 시작');
  const choices = page.getByRole('group', { name: '보기' }).getByRole('button');
  await expect(choices).toHaveCount(4);
  await choices.first().tap();
  await expect(page.locator('[data-result=right]')).toHaveCount(1);
  await tap('다음 문제');
  await expect(page.locator('.head .count')).toContainText('2 / 10');
  await tap('음 배우기로 돌아가기');
  await checkPitch(page, 'D5');
  await page.close();
  console.log('Touch passed (390×844, banks, alternate fingering, scale, linked practice, quiz)');
}

try {
  await keyboard();
  await touch();
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
