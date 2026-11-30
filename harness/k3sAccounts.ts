import type {Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';

export async function login(page: Page, account: string) {
  const prefix = 'VVUE_TEST_' + account.toUpperCase();
  const username = process.env[prefix + '_USERNAME'] ?? 'vvue-' + account + '-demo';
  const password = process.env[prefix + '_PASSWORD'] ?? await readFile(
    join(homedir(), '.vvue-local', account + '-demo-password'), 'utf8');
  await page.goto('/auth');
  await page.getByRole('button', {name: 'VVUE 계정으로 로그인'}).click();
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password.trim());
  await page.locator('#kc-login').click();
  await page.waitForURL('**/main');
  await page.waitForFunction(() => !!localStorage.getItem('accessToken'));
}

export async function api(page: Page, path: string, method: string, body?: unknown) {
  return page.evaluate(async ({path, method, body}) => {
    const response = await fetch('/back/api' + path, {method,
      headers: {'Content-Type': 'application/json', Authorization: localStorage.accessToken},
      body: body === undefined ? undefined : JSON.stringify(body)});
    if (!response.ok) throw Error(method + ' ' + path + ' HTTP ' + response.status);
    return method === 'DELETE' || response.status === 204 ? null : response.json();
  }, {path, method, body});
}
