import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { run } from './popup.js';
import { DEFAULT_OPTIONS } from './lib/options.js';

const loadOptions = async () => DEFAULT_OPTIONS;

describe('run', () => {
  /** @type {HTMLElement} */
  let messageEl;
  /** @type {HTMLElement} */
  let messageTextEl;
  /** @type {import('vitest').Mock} */
  let close;

  beforeEach(() => {
    vi.useFakeTimers();
    messageEl = document.createElement('div');
    messageTextEl = document.createElement('span');
    messageEl.append(messageTextEl);
    close = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('リンクをコピーし、メッセージを表示して一定時間後に閉じる', async () => {
    const copy = vi.fn(() => true);
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions,
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(copy).toHaveBeenCalledWith(
      '<a href="https://example.com/" target="_blank">Example</a>',
    );
    expect(messageTextEl.textContent).toBe('コピーしました');
    expect(messageEl.className).toBe('success');
    expect(close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(499);
    expect(close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(close).toHaveBeenCalledOnce();
  });

  it('タブがなければエラーを表示し、コピーも close もしない', async () => {
    const copy = vi.fn();

    await run({
      queryTabs: async () => [],
      loadOptions,
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(messageTextEl.textContent).toBe('エラー: タブが見つかりません');
    expect(messageEl.className).toBe('error');
    expect(copy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(close).not.toHaveBeenCalled();
  });

  it('コピーに失敗したらエラーを表示し、close しない', async () => {
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions,
      copy: () => false,
      messageEl,
      messageTextEl,
      close,
    });

    expect(messageTextEl.textContent).toBe('エラー: コピーに失敗しました');
    expect(messageEl.className).toBe('error');
    vi.advanceTimersByTime(500);
    expect(close).not.toHaveBeenCalled();
  });

  it('設定された形式でコピーする', async () => {
    const copy = vi.fn(() => true);
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions: async () => ({ ...DEFAULT_OPTIONS, format: 'markdown' }),
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(copy).toHaveBeenCalledWith('[Example](https://example.com/)');
  });

  it('format=wiki のとき Wiki 形式をコピーする', async () => {
    const copy = vi.fn(() => true);
    const queryTabs = async () => [
      { url: 'https://sample.com/foobar', title: 'タイトル' },
    ];

    await run({
      queryTabs,
      loadOptions: async () => ({ ...DEFAULT_OPTIONS, format: 'wiki' }),
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(copy).toHaveBeenCalledWith(
      '**タイトル**\nhttps://sample.com/foobar\n',
    );
  });

  it('closeDelaySec に合わせて閉じる（秒×1000 の誤差を丸める）', async () => {
    const copy = vi.fn(() => true);
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions: async () => ({ ...DEFAULT_OPTIONS, closeDelaySec: 1.3 }),
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(messageTextEl.textContent).toBe('コピーしました');
    vi.advanceTimersByTime(1299);
    expect(close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(close).toHaveBeenCalledOnce();
  });

  it('closeDelaySec が 0 のときはメッセージを出さず即閉じる', async () => {
    const copy = vi.fn(() => true);
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions: async () => ({ ...DEFAULT_OPTIONS, closeDelaySec: 0 }),
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(copy).toHaveBeenCalledOnce();
    expect(messageTextEl.textContent).toBe('');
    expect(messageEl.className).toBe('');
    expect(close).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(500);
    expect(close).toHaveBeenCalledOnce();
  });

  it('showMessage が false のときもメッセージを出さず即閉じる', async () => {
    const copy = vi.fn(() => true);
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions: async () => ({ ...DEFAULT_OPTIONS, showMessage: false }),
      copy,
      messageEl,
      messageTextEl,
      close,
    });

    expect(copy).toHaveBeenCalledOnce();
    expect(messageTextEl.textContent).toBe('');
    expect(messageEl.className).toBe('');
    expect(close).toHaveBeenCalledOnce();
  });

  it('showMessage が false でもコピー失敗時はエラーを表示し閉じない', async () => {
    const queryTabs = async () => [
      { url: 'https://example.com/', title: 'Example' },
    ];

    await run({
      queryTabs,
      loadOptions: async () => ({ ...DEFAULT_OPTIONS, showMessage: false }),
      copy: () => false,
      messageEl,
      messageTextEl,
      close,
    });

    expect(messageTextEl.textContent).toBe('エラー: コピーに失敗しました');
    expect(messageEl.className).toBe('error');
    vi.advanceTimersByTime(500);
    expect(close).not.toHaveBeenCalled();
  });
});
