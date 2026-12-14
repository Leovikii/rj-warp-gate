import { expect, it, vi } from 'vitest';
import { localize, localizeError } from '../../src/config/localization';

it.each([
  ['zh-CN', '重试', '复制标题', '已复制', '☀️ 白天模式', '🌙 夜间模式', '队列繁忙，请稍后重试', '未登录', '登入'],
  ['zh-TW', '重試', '複製標題', '已複製', '☀️ 白天模式', '🌙 夜間模式', '佇列繁忙，請稍後重試', '未登入', '登入'],
  ['en-US', 'Retry', 'Copy title', 'Copied', '☀️ Light Mode', '🌙 Dark Mode', 'Queue busy, retry later', 'Not signed in', 'Sign in'],
])('uses concise actions and status text in %s', (language, ...expected) => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
  expect([
    localize('click_to_retry'), localize('click_to_copy_title'), localize('diagnostics_copied'),
    localize('switch_to_light_mode'), localize('switch_to_dark_mode'), localize('search_queue_timeout'),
    localizeError('unauthorized'), localize('sign_in'),
  ]).toEqual(expected);
});

it.each([
  ['zh-CN', '待检索', '可试听', '3 条结果'],
  ['zh-TW', '待檢索', '可試聽', '3 筆結果'],
  ['en-US', 'Pending', 'Available', 'Results: 3'],
])('localizes the initial, available and count states in %s', (language, pending, available, count) => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
  expect(localize('pending')).toBe(pending);
  expect(localize('available')).toBe(available);
  expect(localize('result_count').replace('{count}', '3')).toBe(count);
});
