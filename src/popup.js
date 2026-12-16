import { createLink } from './lib/create-link.js';
import { loadOptions } from './lib/options.js';
import { copyText } from './lib/copy-text.js';

/**
 * 現在のタブのリンクをコピーし、結果を表示する。
 * @param {object} deps
 * @param {() => Promise<{url: string, title: string}[]>} deps.queryTabs
 * @param {() => Promise<import('./lib/options.js').Options>} deps.loadOptions
 * @param {(text: string) => boolean} deps.copy
 * @param {HTMLElement} deps.messageEl
 * @param {HTMLElement} deps.messageTextEl
 * @param {() => void} deps.close
 */
export async function run({
  queryTabs,
  loadOptions,
  copy,
  messageEl,
  messageTextEl,
  close,
}) {
  try {
    const [[tab], options] = await Promise.all([queryTabs(), loadOptions()]);

    if (!tab) {
      throw new Error('タブが見つかりません');
    }

    if (!copy(createLink(tab.url, tab.title, options))) {
      throw new Error('コピーに失敗しました');
    }

    if (options.showMessage && options.closeDelaySec > 0) {
      messageEl.className = 'success';
      messageTextEl.textContent = 'コピーしました';
      // 秒→ms の浮動小数誤差を除くため丸める
      setTimeout(close, Math.round(options.closeDelaySec * 1000));
    } else {
      close();
    }
  } catch (error) {
    messageEl.className = 'error';
    messageTextEl.textContent = `エラー: ${/** @type {Error} */ (error).message}`;
  }
}

document.addEventListener('DOMContentLoaded', () =>
  run({
    // activeTab 権限でポップアップを開いたタブは url と title が必ず取れる
    queryTabs: () =>
      /** @type {Promise<{url: string, title: string}[]>} */ (
        chrome.tabs.query({ active: true, currentWindow: true })
      ),
    loadOptions,
    copy: copyText,
    messageEl: /** @type {HTMLElement} */ (document.getElementById('message')),
    messageTextEl: /** @type {HTMLElement} */ (
      document.getElementById('message-text')
    ),
    close: () => window.close(),
  }),
);
