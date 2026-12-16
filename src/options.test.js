/// <reference types="vite/client" />
import { beforeEach, describe, expect, it, vi } from 'vitest';
import html from './options.html?raw';
import { init } from './options.js';
import { DEFAULT_OPTIONS } from './lib/options.js';

/** @param {string} selector */
const q = (selector) =>
  /** @type {HTMLInputElement} */ (document.querySelector(selector));

describe('options page', () => {
  /** @type {import('vitest').Mock} */
  let save;

  beforeEach(() => {
    document.body.innerHTML = /<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    save = vi.fn(async () => {});
  });

  it('読み込んだ設定を画面に反映する', async () => {
    await init({
      load: async () => ({
        ...DEFAULT_OPTIONS,
        format: 'markdown',
        target: '_self',
        noopener: true,
        tidyTitle: true,
      }),
      save,
      root: document,
      version: '2.1.0',
    });

    expect(q('input[value="markdown"]').checked).toBe(true);
    expect(q('#target').value).toBe('_self');
    expect(q('#noopener').checked).toBe(true);
    expect(q('#tidy-title').checked).toBe(true);
    expect(q('#show-message').checked).toBe(true);
    expect(q('#close-delay').value).toBe('0.5');
    expect(q('#close-delay').disabled).toBe(false);
    expect(q('#preview').textContent).toBe(
      '[サンプル \\[ページ\\] のタイトル](https://example.com/page?a=1&b=2)',
    );
  });

  it('拡張機能のバージョンを表示する', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });

    expect(q('#version').textContent).toBe('2.1.0');
  });

  it('HTML 以外では target と rel の設定を無効にする', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });
    expect(q('#html-options').disabled).toBe(false);

    q('input[value="url"]').click();

    expect(q('#html-options').disabled).toBe(true);
  });

  it('Wiki を選ぶとプレビューが更新され、保存ボタンで保存される', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });

    q('input[value="wiki"]').click();

    expect(save).not.toHaveBeenCalled();
    expect(q('#preview').textContent).toBe(
      '**  サンプル   [ページ] のタイトル **\nhttps://example.com/page?a=1&b=2\n',
    );
    expect(q('#html-options').disabled).toBe(true);

    q('#save').click();
    await vi.waitFor(() => expect(save).toHaveBeenCalled());

    expect(save).toHaveBeenCalledWith({ ...DEFAULT_OPTIONS, format: 'wiki' });
    expect(q('#status').textContent).toBe('保存しました');
  });

  it('変更しても保存ボタンを押すまで保存しない', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });

    q('#noopener').click();

    expect(save).not.toHaveBeenCalled();
    expect(q('#preview').textContent).toContain('rel="noopener noreferrer"');
    expect(q('#status').textContent).toBe('');

    q('#save').click();
    await vi.waitFor(() => expect(save).toHaveBeenCalled());

    expect(save).toHaveBeenCalledWith({ ...DEFAULT_OPTIONS, noopener: true });
    expect(q('#status').textContent).toBe('保存しました');
  });

  it('コピー後の表示を変更すると保存ボタンで保存する', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });

    q('#close-delay').value = '1.3';
    q('#close-delay').dispatchEvent(new Event('change', { bubbles: true }));
    expect(save).not.toHaveBeenCalled();

    q('#save').click();
    await vi.waitFor(() => expect(save).toHaveBeenCalled());

    expect(save).toHaveBeenCalledWith({
      ...DEFAULT_OPTIONS,
      closeDelaySec: 1.3,
    });
  });

  it('メッセージ表示を OFF にすると表示時間欄を無効にし、ON に戻すと値が残る', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });
    expect(q('#close-delay').disabled).toBe(false);

    q('#show-message').click();
    expect(q('#close-delay').disabled).toBe(true);
    expect(q('#close-delay').value).toBe('0.5');

    q('#show-message').click();
    expect(q('#close-delay').disabled).toBe(false);
    expect(q('#close-delay').value).toBe('0.5');
    expect(save).not.toHaveBeenCalled();

    q('#save').click();
    await vi.waitFor(() => expect(save).toHaveBeenCalled());
    expect(save).toHaveBeenCalledWith(DEFAULT_OPTIONS);
  });

  it('表示時間が範囲外のときは保存ボタンを押しても保存しない', async () => {
    await init({
      load: async () => DEFAULT_OPTIONS,
      save,
      root: document,
      version: '2.1.0',
    });

    q('#close-delay').value = '5.5';
    q('#close-delay').dispatchEvent(new Event('change', { bubbles: true }));
    q('#save').click();

    expect(save).not.toHaveBeenCalled();
    expect(q('#status').textContent).toBe('');
  });

  it('初期値に戻すと画面に反映し、保存ボタンで保存する', async () => {
    await init({
      load: async () => ({ ...DEFAULT_OPTIONS, format: 'title' }),
      save,
      root: document,
      version: '2.1.0',
    });

    q('#reset').click();

    expect(save).not.toHaveBeenCalled();
    expect(q('input[value="html"]').checked).toBe(true);
    expect(q('#show-message').checked).toBe(true);
    expect(q('#close-delay').value).toBe('0.5');

    q('#save').click();
    await vi.waitFor(() => expect(save).toHaveBeenCalled());
    expect(save).toHaveBeenCalledWith(DEFAULT_OPTIONS);
  });
});
