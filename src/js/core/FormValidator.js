export class FormValidator {
  constructor(form, { onSubmit } = {}) {
    this.form = form;
    this.onSubmit = onSubmit;
    this.rules = new Map();
    this.form.noValidate = true;

    this.form.addEventListener('submit', (event) => this.#handleSubmit(event));
    this.form.addEventListener('blur', (event) => this.#handleBlur(event), true);
    this.form.addEventListener('input', (event) => this.#handleInput(event));
    this.form.addEventListener('reset', () => setTimeout(() => this.clear()));
  }

  get fields() {
    return [...this.form.elements].filter((el) => el.name && el.willValidate);
  }

  addRule(name, check) {
    this.rules.set(name, check);
    return this;
  }

  static message(field) {
    const { validity, dataset } = field;
    const label = field.labels?.[0]?.textContent.trim().replace(/\s*(\*|\(optional\))$/i, '') ?? 'This field';
    if (validity.valueMissing) {
      return dataset.msgRequired ?? (field.type === 'radio' ? 'Please choose an option.' : `${label} is required.`);
    }
    if (validity.typeMismatch) {
      return dataset.msgType ?? (field.type === 'email' ? 'Enter an email like name@example.com.' : `Enter a valid ${field.type}.`);
    }
    if (validity.patternMismatch) {
      return dataset.msgPattern ?? 'Please match the requested format.';
    }
    if (validity.badInput) {
      return 'Enter a number.';
    }
    if (validity.rangeUnderflow) {
      return dataset.msgMin ?? `Must be at least ${field.min}.`;
    }
    if (validity.rangeOverflow) {
      return dataset.msgMax ?? `Must be at most ${field.max}.`;
    }
    if (validity.stepMismatch) {
      return dataset.msgStep ?? `Use steps of ${field.step}.`;
    }
    if (validity.tooShort) {
      return `Use at least ${field.minLength} characters (now ${field.value.length}).`;
    }
    if (validity.tooLong) {
      return `Use at most ${field.maxLength} characters (now ${field.value.length}).`;
    }
    return field.validationMessage;
  }

  validateField(field) {
    field.setCustomValidity('');
    if (field.checkValidity()) {
      const custom = this.rules.get(field.name)?.(field, this.form) ?? '';
      field.setCustomValidity(custom);
    }
    const valid = field.validity.valid;
    this.#showError(field, valid ? '' : FormValidator.message(field));
    return valid;
  }

  validate() {
    return this.fields.map((field) => this.validateField(field)).every(Boolean);
  }

  clear() {
    this.fields.forEach((field) => {
      field.setCustomValidity('');
      field.dataset.touched = '';
      this.#showError(field, '');
    });
  }

  #errorElement(field) {
    const id = `${field.type === 'radio' ? field.name : field.id}-error`;
    let el = this.form.querySelector(`#${CSS.escape(id)}`);
    if (!el) {
      el = document.createElement('p');
      el.id = id;
      el.className = 'form__error';
      const anchor = field.type === 'radio' ? field.closest('fieldset') : field.closest('.form__field') ?? field;
      anchor.append(el);
    }
    return el;
  }

  #showError(field, message) {
    const group = field.type === 'radio' ? this.form.querySelectorAll(`[name="${CSS.escape(field.name)}"]`) : [field];
    const el = this.#errorElement(field);
    el.textContent = message;
    el.hidden = !message;
    group.forEach((input) => {
      const ids = new Set((input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean));
      ids.add(el.id);
      input.setAttribute('aria-describedby', [...ids].join(' '));
      if (message) {
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
    });
  }

  #handleBlur(event) {
    const field = event.target;
    if (field.name && field.willValidate && field.type !== 'radio' && field.value !== '') {
      field.dataset.touched = 'true';
      this.validateField(field);
    }
  }

  #handleInput(event) {
    const field = event.target;
    if (field.name && field.willValidate && (field.dataset.touched === 'true' || field.getAttribute('aria-invalid'))) {
      this.validateField(field);
    }
  }

  async #handleSubmit(event) {
    event.preventDefault();
    this.fields.forEach((field) => { field.dataset.touched = 'true'; });
    if (!this.validate()) {
      this.fields.find((field) => !field.validity.valid)?.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(this.form));
    this.form.querySelectorAll('input[type="checkbox"][name]').forEach((box) => { data[box.name] = box.checked; });
    await this.onSubmit?.(data, this.form);
  }
}
