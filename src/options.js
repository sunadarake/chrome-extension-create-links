import { createLink } from './lib/create-link.js';
import { DEFAULT_OPTIONS, loadOptions, saveOptions } from './lib/options.js';

// プレビューに使うサンプル。空白の整形が見えるよう、タイトルには余分な空白を入れる
const SAMPLE_URL = 'https://example.com/page?a=1&b=2';
const SAMPLE_TITLE = '  サンプル   [ページ] のタイトル ';

/**
 * 設定を画面に反映し、保存ボタンで保存する。
 * @param {object} deps
 * @param {() => Promise<import('./lib/options.js').Options>} deps.load
 * @param {(options: import('./lib/options.js').Options) => Promise<void>} deps.save
 * @param {ParentNode} deps.root
 * @param {string} deps.version 表示する拡張機能のバージョン
 */
export async function init({ load, save, root, version }) {
  /** @param {string} selector */
  const $ = (selector) =>
    /** @type {HTMLInputElement} */ (root.querySelector(selector));
  const target = /** @type {HTMLSelectElement} */ (
    root.querySelector('#target')
  );
  const noopener = $('#noopener');
  const tidyTitle = $('#tidy-title');
  const showMessage = $('#show-message');
  const closeDelay = $('#close-delay');
  const formats = /** @type {NodeListOf<HTMLInputElement>} */ (
    root.querySelectorAll('input[name="format"]')
  );
  const htmlOptions = /** @type {HTMLFieldSetElement} */ (
    root.querySelector('#html-options')
  );
  const preview = /** @type {HTMLElement} */ (root.querySelector('#preview'));
  const status = /** @type {HTMLElement} */ (root.querySelector('#status'));
  const saveButton = /** @type {HTMLButtonElement} */ (
    root.querySelector('#save')
  );
  const versionEl = /** @type {HTMLElement} */ (root.querySelector('#version'));

  /** @returns {import('./lib/options.js').Options} */
  const read = () => ({
    format: /** @type {import('./lib/options.js').Options['format']} */ (
      [...formats].find((radio) => radio.checked)?.value
    ),
    target: /** @type {import('./lib/options.js').Options['target']} */ (
      target.value
    ),
    noopener: noopener.checked,
    tidyTitle: tidyTitle.checked,
    showMessage: showMessage.checked,
    closeDelaySec: Number(closeDelay.value),
  });

  /** @param {import('./lib/options.js').Options} options */
  const render = (options) => {
    formats.forEach((radio) => {
      radio.checked = radio.value === options.format;
    });
    target.value = options.target;
    noopener.checked = options.noopener;
    tidyTitle.checked = options.tidyTitle;
    showMessage.checked = options.showMessage;
    closeDelay.value = String(options.closeDelaySec);
    closeDelay.disabled = !options.showMessage;
    htmlOptions.disabled = options.format !== 'html';
    preview.textContent = createLink(SAMPLE_URL, SAMPLE_TITLE, options);
  };

  render(await load());
  versionEl.textContent = version;

  root.addEventListener('change', () => {
    render(read());
    status.textContent = '';
  });

  saveButton.addEventListener('click', async () => {
    if (!closeDelay.validity.valid) return;
    await save(read());
    status.textContent = '保存しました';
  });

  root.querySelector('#reset')?.addEventListener('click', () => {
    render(DEFAULT_OPTIONS);
    status.textContent = '';
  });
}

document.addEventListener('DOMContentLoaded', () =>
  init({
    load: loadOptions,
    save: saveOptions,
    root: document,
    version: chrome.runtime.getManifest().version,
  }),
);
