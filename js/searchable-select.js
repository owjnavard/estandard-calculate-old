// ============================================
// SearchSelect — انتخابگر جستجوپذیر (پروژه / قرارداد)
// ============================================
(function () {
  'use strict';

  let instanceCounter = 0;

  function normalize(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/[يىئ]/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function SearchSelect(root, config) {
    const settings = Object.assign({
      options: [],
      value: '',
      placeholder: 'جستجو و انتخاب…',
      id: '',
      emptyText: 'موردی پیدا نشد',
      clearable: true
    }, config || {});
    const listId = 'search-select-list-' + (++instanceCounter);
    let options = [];
    let value = '';
    let activeIndex = -1;
    let filtered = [];

    const wrapper = document.createElement('div');
    wrapper.className = 'search-select';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'search-select-input';
    input.role = 'combobox';
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', listId);
    input.setAttribute('autocomplete', 'off');
    input.placeholder = settings.placeholder;
    if (settings.id) input.id = settings.id;
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.className = 'search-select-value';
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'search-select-clear';
    clearBtn.setAttribute('aria-label', 'پاک کردن انتخاب');
    clearBtn.innerHTML = '&times;';
    clearBtn.hidden = true;
    const list = document.createElement('ul');
    list.className = 'search-select-list';
    list.id = listId;
    list.role = 'listbox';
    list.hidden = true;
    wrapper.appendChild(input);
    wrapper.appendChild(clearBtn);
    wrapper.appendChild(hidden);
    wrapper.appendChild(list);
    root.innerHTML = '';
    root.appendChild(wrapper);

    function findOption(val) {
      return options.find(option => String(option.value) === String(val));
    }

    function selectedLabel() {
      const found = findOption(value);
      return found ? found.label : '';
    }

    function renderList(term) {
      const query = normalize(term);
      filtered = options.filter(option => !query || normalize(option.label + ' ' + (option.hint || '')).includes(query));
      activeIndex = filtered.length ? 0 : -1;
      list.innerHTML = filtered.length
        ? filtered.map((option, index) => `
            <li class="search-select-option${index === activeIndex ? ' active' : ''}" role="option" aria-selected="${String(option.value) === String(value) ? 'true' : 'false'}" data-value="${escapeAttr(option.value)}" data-index="${index}">
              <span>${escapeHtml(option.label)}</span>
              ${option.hint ? `<small>${escapeHtml(option.hint)}</small>` : ''}
            </li>`).join('')
        : `<li class="search-select-empty">${escapeHtml(settings.emptyText)}</li>`;
    }

    function escapeHtml(text) {
      return String(text === undefined || text === null ? '' : text)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function escapeAttr(text) { return escapeHtml(text); }

    function open(term) {
      renderList(term);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
    }

    function highlight(index) {
      const items = Array.from(list.querySelectorAll('.search-select-option'));
      if (!items.length) return;
      activeIndex = (index + items.length) % items.length;
      items.forEach((item, i) => item.classList.toggle('active', i === activeIndex));
      const active = items[activeIndex];
      if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    }

    function applyValue(next, silent) {
      const found = findOption(next);
      value = found ? String(found.value) : '';
      hidden.value = value;
      input.value = found ? found.label : '';
      clearBtn.hidden = !(value && settings.clearable);
      if (!silent && typeof settings.onChange === 'function') settings.onChange(value, found || null);
    }

    function select(next) {
      applyValue(next, false);
      close();
      input.blur();
    }

    input.addEventListener('focus', () => {
      input.select();
      open('');
    });
    input.addEventListener('input', () => {
      open(input.value);
      if (!input.value.trim() && value) {
        value = '';
        hidden.value = '';
        clearBtn.hidden = true;
        if (typeof settings.onChange === 'function') settings.onChange('', null);
      }
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (list.hidden) open(input.value);
        highlight(activeIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (list.hidden) open(input.value);
        highlight(activeIndex - 1);
      } else if (event.key === 'Enter') {
        if (!list.hidden && activeIndex >= 0 && filtered[activeIndex]) {
          event.preventDefault();
          select(filtered[activeIndex].value);
        }
      } else if (event.key === 'Escape') {
        if (!list.hidden) {
          event.preventDefault();
          event.stopPropagation();
          close();
          input.value = selectedLabel();
        }
      } else if (event.key === 'Tab') {
        close();
        input.value = selectedLabel();
      }
    });
    input.addEventListener('blur', () => {
      setTimeout(() => {
        close();
        if (!document.activeElement || !wrapper.contains(document.activeElement)) {
          input.value = selectedLabel();
        }
      }, 120);
    });
    list.addEventListener('mousedown', event => {
      const item = event.target.closest('[data-value]');
      if (!item) return;
      event.preventDefault();
      select(item.dataset.value);
    });
    clearBtn.addEventListener('click', () => {
      applyValue('', false);
      input.focus();
    });

    function setOptions(nextOptions, nextValue) {
      options = Array.isArray(nextOptions) ? nextOptions.slice() : [];
      const candidate = nextValue !== undefined ? nextValue : value;
      const found = findOption(candidate);
      value = found ? String(found.value) : '';
      hidden.value = value;
      input.value = found ? found.label : '';
      clearBtn.hidden = !(value && settings.clearable);
      if (!list.hidden) renderList(input.value);
    }

    setOptions(settings.options, settings.value);

    return {
      root: wrapper,
      open: () => open(''),
      close,
      setOptions,
      setValue: val => applyValue(val, true),
      getValue: () => value,
      getLabel: selectedLabel
    };
  }

  window.SearchSelect = SearchSelect;
})();
