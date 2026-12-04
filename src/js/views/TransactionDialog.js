import dayjs from 'dayjs';
import { h, qs, qsa } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import { FormValidator } from '../core/FormValidator.js';
import { assetService, transactionService } from '../services/ItemService.js';
import { Toast } from '../components/Toast.js';

const DRAFT_KEY = 'cryptotrack:transaction-draft';
const DATE_FORMAT = 'YYYY-MM-DDTHH:mm';

export class TransactionDialog {
  constructor(dialog) {
    this.dialog = dialog;
    this.form = qs('form', dialog);
    this.assetSelect = this.form.elements.assetId;
    this.alert = qs('[data-form-alert]', this.form);
    this.submitButton = qs('[data-submit]', this.form);
    this.total = this.form.elements.total;
    this.counter = qs('#tx-note-counter', this.form);
    this.assets = [];
    this.opener = null;

    this.validator = new FormValidator(this.form, { onSubmit: (data) => this.#submit(data) });
    this.validator.addRule('date', (field) => (
      dayjs(field.value).isAfter(dayjs()) ? "The date can't be in the future." : ''));
    this.validator.addRule('amount', (field, form) => {
      const asset = this.assets.find((a) => a.id === form.elements.assetId.value);
      const value = Number(field.value) * Number(form.elements.price.value || asset?.price || 0);
      return value > 100_000_000 ? 'A single transaction is limited to $100,000,000.' : '';
    });

    qsa('[data-dialog-close]', dialog).forEach((btn) => btn.addEventListener('click', () => this.close()));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        this.close();
      }
    });
    dialog.addEventListener('close', () => this.opener?.focus());

    this.form.addEventListener('input', () => this.#onInput());
    this.assetSelect.addEventListener('change', () => this.#prefillPrice(true));
  }

  async open({ assetId = '', opener = document.activeElement } = {}) {
    this.opener = opener;
    this.alert.hidden = true;
    this.dialog.showModal();
    await this.#loadAssets();
    this.#restoreDraft(assetId);
    this.#onInput(false);
    (assetId ? this.form.elements.amount : this.assetSelect).focus();
  }

  close() {
    this.dialog.close();
  }

  async #loadAssets() {
    if (this.assets.length) {
      return;
    }
    this.assetSelect.disabled = true;
    try {
      const { items } = await assetService.list({ _sort: 'marketCap', _order: 'desc' });
      this.assets = items;
      this.assetSelect.replaceChildren(
        h('option', { value: '' }, 'Choose an asset…'),
        ...items.map((a) => h('option', { value: a.id }, `${a.name} (${a.symbol})`)),
      );
    } catch (error) {
      this.#showAlert(`Couldn't load the list of assets. ${error.message}`);
    } finally {
      this.assetSelect.disabled = false;
    }
  }

  #restoreDraft(assetId) {
    let draft = {};
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}');
    } catch {
      draft = {};
    }
    const { elements } = this.form;
    elements.assetId.value = assetId || draft.assetId || '';
    elements.type.value = draft.type || 'buy';
    elements.amount.value = draft.amount ?? '';
    elements.wallet.value = draft.wallet ?? '';
    elements.note.value = draft.note ?? '';
    elements.date.max = dayjs().format(DATE_FORMAT);
    elements.date.value = draft.date || dayjs().format(DATE_FORMAT);
    elements.price.value = draft.assetId === elements.assetId.value ? draft.price ?? '' : '';
    this.#prefillPrice(false);
    this.validator.clear();
  }

  #prefillPrice(force) {
    const asset = this.assets.find((a) => a.id === this.assetSelect.value);
    if (asset && (force || !this.form.elements.price.value)) {
      this.form.elements.price.value = asset.price;
    }
    this.#updateTotal();
  }

  #onInput(saveDraft = true) {
    this.#updateTotal();
    this.counter.textContent = `${this.form.elements.note.value.length} / 140`;
    if (saveDraft) {
      const { assetId, type, amount, price, date, wallet, note } = Object.fromEntries(new FormData(this.form));
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ assetId, type, amount, price, date, wallet, note }));
    }
  }

  #updateTotal() {
    const total = Number(this.form.elements.amount.value) * Number(this.form.elements.price.value);
    this.total.value = Number.isFinite(total) ? formatPrice(total) : '$0.00';
  }

  #showAlert(message) {
    this.alert.textContent = message;
    this.alert.hidden = !message;
  }

  async #submit(data) {
    this.#showAlert('');
    this.submitButton.disabled = true;
    this.submitButton.textContent = 'Saving…';
    const transaction = {
      assetId: data.assetId,
      type: data.type,
      amount: Number(data.amount),
      price: Number(data.price),
      date: dayjs(data.date).format('YYYY-MM-DDTHH:mm:ss'),
      wallet: data.wallet.trim(),
      note: data.note.trim(),
    };
    try {
      const saved = await transactionService.create(transaction);
      localStorage.removeItem(DRAFT_KEY);
      this.form.reset();
      this.close();
      const asset = this.assets.find((a) => a.id === saved.assetId);
      Toast.success(`${saved.type === 'sell' ? 'Sale' : 'Purchase'} of ${saved.amount} ${asset?.symbol ?? ''} saved.`);
      document.dispatchEvent(new CustomEvent('transactions:changed', { detail: saved }));
    } catch (error) {
      this.#showAlert(`Couldn't save the transaction. ${error.message} Your draft is kept.`);
    } finally {
      this.submitButton.disabled = false;
      this.submitButton.textContent = 'Save Transaction';
    }
  }
}
