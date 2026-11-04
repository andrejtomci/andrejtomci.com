// @vitest-environment happy-dom
import { test, expect, vi } from 'vitest';
import { enhanceCopy } from './copy';

function setup(writeText: (t: string) => Promise<void>): HTMLButtonElement {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  document.body.innerHTML =
    '<p class="contact"><a href="mailto:a@b.c">a@b.c</a></p><button class="copy" data-copy="a@b.c" hidden>Copy address</button><span data-copy-status role="status"></span>';
  const btn = document.querySelector<HTMLButtonElement>('.copy');
  if (!btn) throw new Error('missing button');
  enhanceCopy(btn);
  return btn;
}

test('un-hides the button', () => {
  const btn = setup(vi.fn().mockResolvedValue(undefined));
  expect(btn.hidden).toBe(false);
});

test('copies, shows Copied, then restores the label after 1600 ms', async () => {
  vi.useFakeTimers();
  const writeText = vi.fn().mockResolvedValue(undefined);
  const btn = setup(writeText);
  btn.click();
  await vi.advanceTimersByTimeAsync(0);
  expect(writeText).toHaveBeenCalledWith('a@b.c');
  expect(btn.textContent).toBe('Copied');
  const status = document.querySelector('[data-copy-status]');
  expect(status?.textContent).toBe('Email address copied');
  vi.advanceTimersByTime(1599);
  expect(btn.textContent).toBe('Copied');
  vi.advanceTimersByTime(1);
  expect(btn.textContent).toBe('Copy address');
  expect(status?.textContent).toBe('');
  vi.useRealTimers();
});

test('on rejection shows Press Ctrl+C and selects the previous sibling text', async () => {
  vi.useFakeTimers();
  const btn = setup(vi.fn().mockRejectedValue(new Error('denied')));
  btn.click();
  await vi.advanceTimersByTimeAsync(0);
  expect(btn.textContent).toBe('Press Ctrl+C');
  expect(document.querySelector('[data-copy-status]')?.textContent).toBe('Address selected, press Ctrl+C to copy');
  expect(window.getSelection()?.toString()).toBe(btn.previousElementSibling?.textContent);
  vi.advanceTimersByTime(1600);
  expect(btn.textContent).toBe('Copy address');
  vi.useRealTimers();
});
