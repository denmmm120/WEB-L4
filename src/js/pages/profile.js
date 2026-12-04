import { qs, qsa } from '../core/dom.js';
import { FormValidator } from '../core/FormValidator.js';
import { Toast } from '../components/Toast.js';

const STORAGE_KEY = 'cryptotrack:profile';

function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function fillForm(form, values) {
  [...form.elements].forEach((field) => {
    if (!field.name || !(field.name in values)) {
      return;
    }
    if (field.type === 'checkbox') {
      field.checked = Boolean(values[field.name]);
    } else {
      field.value = values[field.name];
    }
  });
}

function commitDefaults(form) {
  [...form.elements].forEach((field) => {
    if (field.type === 'checkbox') {
      field.defaultChecked = field.checked;
    } else if (field.tagName === 'SELECT') {
      [...field.options].forEach((option) => { option.defaultSelected = option.selected; });
    } else if (field.tagName === 'INPUT' && field.type !== 'submit' && field.type !== 'reset') {
      field.defaultValue = field.value;
    }
  });
}

function renderUserCard({ fullName, email }) {
  if (fullName) {
    qs('.user-card__name').textContent = fullName;
    qs('.user-card__avatar-img').alt = `${fullName} profile picture`;
    qs('.header__avatar')?.setAttribute('aria-label', `User profile: ${fullName}`);
  }
  if (email) {
    qs('.user-card__email').textContent = email;
  }
}

export function initProfilePage() {
  const saved = loadProfile();
  renderUserCard(saved);

  qsa('form[data-settings-form]').forEach((form) => {
    fillForm(form, saved);

    new FormValidator(form, {
      onSubmit: (data) => {
        const profile = { ...loadProfile(), ...data, updatedAt: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        renderUserCard(profile);
        commitDefaults(form);
        Toast.success(`${form.dataset.settingsForm} settings saved.`);
      },
    });

    commitDefaults(form);
  });
}
