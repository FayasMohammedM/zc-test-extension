/**
 * Zoho Creator DOM Scanner & Sample Data Filler.
 * Supports standard inputs, Select2/custom dropdowns, Lookups, Subforms,
 * composite Name/Address fields, 2-pass conditional cascades, and an optional
 * floating quick-fill button.
 */
(function (global) {
  'use strict';

  const ZC_FIELD_TYPE_MAP = {
    '1': 'text',       // Single Line
    '2': 'textarea',   // Multi Line
    '3': 'email',      // Email
    '4': 'tel',        // Phone
    '5': 'number',     // Number
    '6': 'decimal',    // Decimal
    '7': 'currency',   // Currency
    '8': 'percent',    // Percentage
    '9': 'date',       // Date
    '10': 'datetime',  // Date-Time
    '11': 'time',      // Time
    '12': 'url',       // URL
    '13': 'richtext',  // Rich Text
    'email': 'email',
    'phone': 'tel',
    'phonenumber': 'tel',
    'url': 'url',
    'number': 'number',
    'decimal': 'decimal',
    'currency': 'currency',
    'percent': 'percent',
    'percentage': 'percent',
    'date': 'date',
    'datetime': 'datetime',
    'date-time': 'datetime',
    'time': 'time',
    'textarea': 'textarea',
    'multiline': 'textarea',
    'richtext': 'richtext'
  };

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Returns true only when the current page/frame is a Zoho Creator Form
   * (excludes Reports, Dashboards, App Builder, and non-Creator Zoho apps).
   */
  function isZohoCreatorFormContext() {
    const href = window.location.href || '';
    const hash = window.location.hash || '';
    const host = window.location.hostname || '';

    const isCreatorHost =
      /^(creator|creatorapp)\.(zoho|zohopublic)\./i.test(host) ||
      /\.zohocreatorportal\./i.test(host);

    // Check explicit Creator Form DOM markers
    const hasFormDom = Boolean(
      document.querySelector(
        '.zc-form-container, .zc-form, [elname="zc-form"], [elname="formContainer"], form[elname], [formlinkname], .zc-field[fieldtype], [data-fieldtype]'
      )
    );

    // Check URL/hash form indicators (SPA #Form:, permalink /form/, /form-perma/)
    const hasFormUrl =
      /#Form:/i.test(hash) ||
      /\/(form|form-perma)\//i.test(href) ||
      /[?&]formLinkName=/i.test(href);

    if (hasFormDom) return true;
    if (isCreatorHost && hasFormUrl) return true;
    return false;
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.disabled || el.readOnly) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.classList.contains('select2-hidden-accessible')) return false;
    // Fast layout check before expensive getComputedStyle
    if (el.getClientRects().length === 0) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 2 || rect.height <= 2) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    if (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clipPath === 'inset(50%)') {
      return false;
    }
    return true;
  }

  function isSkippedElement(el) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'input') {
      const type = (el.type || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image', 'file'].includes(type)) {
        return true;
      }
    }
    if (el.closest('.zc-formula-field, [data-formula="true"], .zc-autonumber, .g-recaptcha, #zc-sample-filler-pill, .zc-field-fill-group, .zc-regex-popover')) {
      return true;
    }
    const idName = `${el.id || ''} ${el.name || ''} ${el.className || ''}`.toLowerCase();
    if (/\b(captcha|recaptcha|csrf|token|search_box|global_search)\b/.test(idName)) {
      return true;
    }
    if (el.classList.contains('select2-search__field') || el.closest('.select2-search')) {
      return true;
    }
    return false;
  }

  function cleanLabel(text) {
    return (text || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  }

  function getFieldLabel(el) {
    // 1. Explicit <label for="...">
    if (el.id) {
      const explicit = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (explicit && explicit.textContent.trim()) {
        return cleanLabel(explicit.textContent);
      }
    }
    // 2. Wrapping <label>
    const parentLabel = el.closest('label');
    if (parentLabel && parentLabel.textContent.trim()) {
      return cleanLabel(parentLabel.textContent);
    }
    // 3. Composite sub-field hints (e.g. ZC Name / Address sub-inputs)
    const subHint = el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.getAttribute('zcqa') || '';
    if (/\b(first|last|middle|street|address|city|state|province|zip|postal|country)\b/i.test(subHint)) {
      return cleanLabel(subHint);
    }
    // 4. Subform table column header (<td> -> matching <th> by cellIndex)
    const td = el.closest('td');
    if (td && typeof td.cellIndex === 'number') {
      const table = td.closest('table');
      if (table) {
        const headerRow = table.querySelector('thead tr') || table.querySelector('tr');
        if (headerRow && headerRow.children[td.cellIndex]) {
          const thText = cleanLabel(headerRow.children[td.cellIndex].textContent);
          if (thText) return thText;
        }
      }
    }
    // 5. Zoho Creator field container
    const container = el.closest(
      '.zc-field, .zc-form-field, .form-group, .zc-row, .zc-subform-cell, td, .field-wrapper'
    );
    if (container) {
      const lbl = container.querySelector(
        '.zc-label, .zc-field-label, .form-label, label, .label-text, th'
      );
      if (lbl && lbl !== el && !lbl.contains(el) && lbl.textContent.trim()) {
        return cleanLabel(lbl.textContent);
      }
    }
    // 5. Fallback to attributes
    return cleanLabel(
      subHint ||
      el.getAttribute('elname') ||
      el.name ||
      el.id ||
      'Field'
    );
  }

  function isFieldRequired(el) {
    if (el.required || el.getAttribute('aria-required') === 'true') return true;
    if (
      el.getAttribute('mandatory') === 'true' ||
      el.getAttribute('data-mandatory') === 'true' ||
      el.getAttribute('isrequired') === 'true'
    ) {
      return true;
    }

    // Check subform table <th> header for '*' or mandatory indicator
    const td = el.closest('td');
    if (td && typeof td.cellIndex === 'number') {
      const table = td.closest('table');
      if (table) {
        const headerRow = table.querySelector('thead tr') || table.querySelector('tr');
        const th = headerRow && headerRow.children[td.cellIndex];
        if (th && (th.textContent.includes('*') || th.querySelector('.zc-mandatory, .mandatory, .required-star'))) {
          return true;
        }
      }
    }

    const container = el.closest('.zc-field, .zc-form-field, .form-group, .zc-row, [mandatory="true"]');
    if (container) {
      if (container.getAttribute('mandatory') === 'true') return true;
      if (container.querySelector('.zc-mandatory, .mandatory, .required-star, .zc-required')) return true;
      const lbl = container.querySelector('label, .zc-label, .zc-field-label, .form-label');
      if (lbl && lbl.textContent.includes('*')) return true;
    }
    return false;
  }

  function inferKind(el) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'select') return 'select';
    if (tag === 'textarea') return 'textarea';
    if (el.isContentEditable) return 'richtext';

    if (el.getAttribute('role') === 'combobox' && tag !== 'input') {
      return 'custom-dropdown';
    }
    if (
      el.classList.contains('select2-selection') ||
      el.classList.contains('select2-choice') ||
      el.classList.contains('zc-dropdown-btn') ||
      el.classList.contains('zc-lookup-container') ||
      el.getAttribute('aria-haspopup') === 'listbox' ||
      tag === 'lyte-dropdown'
    ) {
      return 'custom-dropdown';
    }

    const inputType = (el.type || 'text').toLowerCase();
    if (inputType === 'checkbox') return 'checkbox';
    if (inputType === 'radio') return 'radio';
    if (inputType === 'email') return 'email';
    if (inputType === 'tel') return 'tel';
    if (inputType === 'url') return 'url';
    if (inputType === 'number') return 'number';
    if (inputType === 'date') return 'date';
    if (inputType === 'datetime-local') return 'datetime';
    if (inputType === 'time') return 'time';

    const zcType = (
      el.getAttribute('fieldtype') ||
      el.getAttribute('data-fieldtype') ||
      (el.closest('[fieldtype]') && el.closest('[fieldtype]').getAttribute('fieldtype')) ||
      ''
    ).toLowerCase().trim();

    if (zcType && ZC_FIELD_TYPE_MAP[zcType]) {
      return ZC_FIELD_TYPE_MAP[zcType];
    }

    const inputMode = (el.getAttribute('inputmode') || '').toLowerCase();
    if (inputMode === 'decimal') return 'decimal';
    if (inputMode === 'numeric') return 'number';

    const cls = `${el.className || ''} ${el.getAttribute('zcqa') || ''}`.toLowerCase();
    if (cls.includes('datetime')) return 'datetime';
    if (cls.includes('datepicker') || cls.includes('hasdate')) return 'date';
    if (cls.includes('timepicker')) return 'time';
    if (cls.includes('currency')) return 'currency';
    if (cls.includes('decimal')) return 'decimal';
    if (cls.includes('number')) return 'number';

    return 'text';
  }

  function setNativeValue(el, value) {
    const tag = el.tagName.toLowerCase();
    const proto = tag === 'textarea'
      ? window.HTMLTextAreaElement.prototype
      : tag === 'select'
        ? window.HTMLSelectElement.prototype
        : window.HTMLInputElement.prototype;

    const lastValue = el.value;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }

    // Support React _valueTracker (including Firefox XrayWrapper via wrappedJSObject)
    try {
      const rawEl = el.wrappedJSObject || el;
      const tracker = rawEl && rawEl._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') {
        tracker.setValue(lastValue);
      }
    } catch (_) {
      // Ignore cross-compartment access errors
    }
  }

  function dispatchFieldEvents(el, value) {
    el.dispatchEvent(new Event('focus', { bubbles: true }));
    try {
      el.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        data: value !== undefined ? String(value) : null,
        inputType: 'insertText'
      }));
    } catch (_) {
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  function flashElement(el) {
    const prevOutline = el.style.outline;
    const prevTransition = el.style.transition;
    el.style.transition = 'outline 0.2s ease';
    el.style.outline = '2px solid #10b981';
    setTimeout(() => {
      el.style.outline = prevOutline;
      el.style.transition = prevTransition;
    }, 1400);
  }

  function showToast(message) {
    const existing = document.getElementById('zc-sample-filler-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'zc-sample-filler-toast';
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '64px',
      right: '20px',
      zIndex: '2147483647',
      background: 'linear-gradient(135deg, #0d9488, #2563eb)',
      color: '#ffffff',
      padding: '10px 16px',
      borderRadius: '8px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fontSize: '13px',
      fontWeight: '600',
      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.22)',
      opacity: '0',
      transform: 'translateY(8px)',
      transition: 'opacity 0.2s ease, transform 0.2s ease',
      pointerEvents: 'none'
    });

    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 250);
    }, 2600);
  }

  async function ensureEmptySubformRows(desiredRows = 1) {
    const targetRows = Math.max(1, Math.min(5, Number(desiredRows) || 1));
    const subforms = document.querySelectorAll(
      '.zc-subform, .zc-subform-container, .zc-subform-wrapper, .zc-inline-form, [data-subform="true"], [fieldtype="subform"], [data-fieldtype="subform"], [elname*="subform"], .subform-container'
    );
    let added = false;
    for (const sf of subforms) {
      if (!isVisible(sf)) continue;
      const btnCandidates = sf.querySelectorAll(
        '.zc-add-row, .zc-add-new, .add-row-btn, [zcqa*="add"], [elname*="add"], button, a, span[role="button"], div[role="button"]'
      );
      const addBtn = Array.from(btnCandidates).find((btn) => {
        if (!isVisible(btn)) return false;
        const txt = (btn.textContent || btn.title || btn.getAttribute('aria-label') || '').trim();
        return /^\+?\s*add(\s+(new|row|entry|item))?$/i.test(txt) || /add\s*new/i.test(txt);
      });
      if (!addBtn) continue;

      const countVisibleRows = () => {
        const rows = sf.querySelectorAll('tbody tr, .zc-subform-row, .subform-row');
        const visibleRows = Array.from(rows).filter((r) =>
          Array.from(r.querySelectorAll('input:not([type="hidden"]), select, textarea, .select2-selection, .select2-choice, [role="combobox"]')).some(isVisible)
        );
        return visibleRows.length;
      };

      let currentRows = countVisibleRows();
      while (currentRows < targetRows) {
        console.info('[ZC Sample Filler] Clicking Add New in subform:', addBtn);
        addBtn.click();
        added = true;
        await sleep(120);
        const nextRows = countVisibleRows();
        if (nextRows <= currentRows) break; // Stop if Add New didn't add another row
        currentRows = nextRows;
      }
    }
    if (added) {
      await sleep(150);
    }
    return added;
  }

  function collectFields() {
    if (!isZohoCreatorFormContext()) return [];
    const candidates = document.querySelectorAll(
      'input, textarea, select, [contenteditable="true"], .select2-selection, .select2-choice, .zc-dropdown-btn, .zc-lookup-container, [role="combobox"], [aria-haspopup="listbox"], lyte-dropdown'
    );
    const items = [];
    const seenRadioGroups = new Set();
    const seenCustomWrappers = new Set();
    const handledSelects = new Set();

    candidates.forEach((el) => {
      if (isSkippedElement(el)) return;

      // Special case: Select2 wraps a hidden <select class="select2-hidden-accessible">.
      // Only set <select> directly if it already has >1 options; lazy AJAX lookups must be clicked!
      if (el.tagName.toLowerCase() === 'select' && el.classList.contains('select2-hidden-accessible')) {
        const s2Container = el.nextElementSibling;
        const hasLoadedOptions = (el.options ? el.options.length : 0) > 1;
        if (hasLoadedOptions && s2Container && s2Container.classList.contains('select2-container') && isVisible(s2Container)) {
          seenCustomWrappers.add(s2Container);
          handledSelects.add(el);
          const label = getFieldLabel(el);
          const required = isFieldRequired(el);
          const filled = Boolean(el.value && el.value.trim().length > 0);
          items.push({ el, kind: 'select', label, required, filled });
          return;
        }
      }

      if (!isVisible(el)) return;

      const kind = inferKind(el);
      if (kind === 'select') {
        handledSelects.add(el);
      }
      if (kind === 'custom-dropdown') {
        const s2Container = el.closest('.select2-container');
        if (s2Container && seenCustomWrappers.has(s2Container)) return;
        const wrapper = el.closest('.zc-field, .zc-form-field, .form-group, td');
        if (wrapper) {
          if (seenCustomWrappers.has(wrapper)) return;
          const innerSelect = wrapper.querySelector('select');
          if (innerSelect && handledSelects.has(innerSelect)) {
            return;
          }
          seenCustomWrappers.add(wrapper);
        }
      }

      if (kind === 'radio') {
        const groupName = el.name || el.id || '__default_radio__';
        if (seenRadioGroups.has(groupName)) return;
        seenRadioGroups.add(groupName);
      }

      const label = getFieldLabel(el);
      const required = isFieldRequired(el);
      let filled = false;
      if (kind === 'checkbox') {
        filled = el.checked;
      } else if (kind === 'radio') {
        const group = el.name
          ? document.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`)
          : [el];
        filled = Array.from(group).some((r) => r.checked);
      } else if (kind === 'richtext') {
        filled = el.textContent.trim().length > 0;
      } else if (kind === 'custom-dropdown') {
        const txt = (el.textContent || '').trim().toLowerCase();
        filled = txt.length > 0 && !/^(-*\s*(select|choose|none|please select)\s*-*)$/.test(txt);
      } else {
        filled = Boolean(el.value && el.value.trim().length > 0);
      }

      items.push({ el, kind, label, required, filled });
    });

    return items;
  }

  function detectPhoneCountryInfo(el) {
    const container = el.closest('.zc-field, .zc-form-field, .form-group, .iti, .intl-tel-input, td, .zc-row');
    if (!container) return { countryCode: '', hasSeparateCountryCode: false };

    // 1. Check intl-tel-input / Zoho Creator dial code badge
    const dialEl = container.querySelector(
      '.iti__selected-dial-code, .selected-dial-code, .zc-country-code, .dial-code, [class*="dial-code"], [class*="country-code"]'
    );
    if (dialEl && dialEl.textContent) {
      const m = dialEl.textContent.match(/\+\d{1,4}/);
      if (m) return { countryCode: m[0], hasSeparateCountryCode: true };
    }

    // 2. Check sibling <select> for country code (e.g., "+91", "India (+91)")
    const codeSelect = Array.from(container.querySelectorAll('select')).find((s) => s !== el);
    if (codeSelect && codeSelect.selectedIndex >= 0) {
      const selectedText = `${codeSelect.value || ''} ${codeSelect.options[codeSelect.selectedIndex]?.textContent || ''}`;
      const m = selectedText.match(/\+\d{1,4}/);
      if (m) return { countryCode: m[0], hasSeparateCountryCode: true };
    }

    return { countryCode: '', hasSeparateCountryCode: false };
  }

  function pickValidSelectOption(selectEl, label, options) {
    const valid = Array.from(selectEl.options || []).filter((opt) => {
      if (opt.disabled) return false;
      const val = (opt.value || '').trim();
      const txt = (opt.textContent || '').trim().toLowerCase();
      if (!val || val === '-1' || val === 'select') return false;
      if (/^(-*\s*(select|choose|none|please select)\s*-*)$/.test(txt)) return false;
      return true;
    });
    if (valid.length === 0) return null;

    // Match Country dropdown to selected Data Locale if possible
    const lbl = (label || '').toLowerCase();
    const locale = (options && options.locale) || 'US';
    if (/\b(country|nation)\b/.test(lbl)) {
      const targetNames = {
        IN: ['india', 'in', '+91'],
        US: ['united states', 'usa', 'us', '+1'],
        UK: ['united kingdom', 'uk', 'great britain', 'gb', '+44']
      }[locale] || [];
      const matched = valid.find((opt) => {
        const txt = (opt.textContent || '').trim().toLowerCase();
        const val = (opt.value || '').trim().toLowerCase();
        return targetNames.some((t) => txt === t || val === t || txt.includes(t));
      });
      if (matched) return matched;
    }

    return global.ZCSampleGenerators.pick(valid);
  }

  async function fillCustomDropdown(el, label, options) {
    const prevX = window.scrollX;
    const prevY = window.scrollY;
    // Select2 v3 listens to mousedown on .select2-choice; standard widgets listen to click
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    el.click();

    // Poll briefly for async lookup / dropdown options without blocking
    let optionEls = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      await sleep(75);
      optionEls = Array.from(
        document.querySelectorAll(
          '.select2-results__option:not(.select2-results__message), .select2-results li.select2-result-selectable, [role="option"], .zc-dropdown-item, .zc-lookup-item, lyte-drop-item, .lyteDropdownItem'
        )
      ).filter((opt) => {
        if (!isVisible(opt)) return false;
        const txt = (opt.textContent || '').trim().toLowerCase();
        if (!txt || /^(-*\s*(select|choose|none|loading|searching|no results|no matches)\s*-*)$/.test(txt)) return false;
        return opt.getAttribute('aria-disabled') !== 'true';
      });
      if (optionEls.length > 0) break;
    }

    if (optionEls.length > 0) {
      let chosen = null;
      // If this looks like a phone dial-code dropdown, prefer the selected locale's dial code
      const sampleText = optionEls.slice(0, 5).map((o) => o.textContent || '').join(' ');
      if (/\+\d{1,4}/.test(sampleText)) {
        const locale = (options && options.locale) || 'US';
        const targetDial = { IN: '+91', US: '+1', UK: '+44' }[locale] || '+1';
        chosen = optionEls.find((o) => (o.textContent || '').includes(targetDial)) || null;
      }
      if (!chosen) {
        chosen = global.ZCSampleGenerators.pick(optionEls);
      }
      chosen.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      chosen.click();
      flashElement(el);
      window.scrollTo(prevX, prevY);
      console.info('[ZC Sample Filler] Lookup/Dropdown:', label, '->', chosen.textContent.trim());
      return true;
    }

    console.info('[ZC Sample Filler] Lookup/Dropdown had no visible options:', label, el);
    document.body.click();
    window.scrollTo(prevX, prevY);
    return false;
  }

  function scanPage() {
    const items = collectFields();
    return {
      url: window.location.href,
      isTopFrame: window === window.top,
      count: items.length,
      fields: items.map((item) => ({
        label: item.label,
        kind: item.kind,
        required: item.required,
        filled: item.filled
      }))
    };
  }

  async function fillSingleItem(item, options, filledSet, sessionContext) {
    const { el, kind, label } = item;

    if (kind === 'custom-dropdown') {
      if (filledSet) filledSet.add(el);
      return await fillCustomDropdown(el, label, options);
    }

    if (kind === 'select') {
      const opt = pickValidSelectOption(el, label, options);
      if (opt) {
        setNativeValue(el, opt.value);
        dispatchFieldEvents(el, opt.value);
        flashElement(el);
        if (filledSet) filledSet.add(el);
        return true;
      }
      return false;
    }

    if (kind === 'radio') {
      const group = el.name
        ? Array.from(document.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`)).filter(isVisible)
        : [el];
      if (group.length > 0) {
        const chosen = global.ZCSampleGenerators.pick(group);
        chosen.checked = true;
        dispatchFieldEvents(chosen, chosen.value);
        flashElement(chosen);
        if (filledSet) filledSet.add(el);
        return true;
      }
      return false;
    }

    if (kind === 'checkbox') {
      if (!el.checked || options.overwrite) {
        el.checked = true;
        dispatchFieldEvents(el, 'true');
        flashElement(el);
        if (filledSet) filledSet.add(el);
        return true;
      }
      return false;
    }

    const phoneInfo = (kind === 'tel' || /\b(phone|mobile|cell|whatsapp|tel)\b/i.test(label))
      ? detectPhoneCountryInfo(el)
      : { countryCode: '', hasSeparateCountryCode: false };

    const meta = {
      kind,
      inputType: (el.type || '').toLowerCase(),
      label,
      name: el.getAttribute('elname') || el.name || el.id || '',
      placeholder: el.getAttribute('placeholder') || '',
      formatHint: el.getAttribute('data-dateformat') || el.getAttribute('dateformat') || '',
      pattern: el.getAttribute('pattern') || el.getAttribute('data-pattern') || el.getAttribute('regex') || '',
      countryCode: phoneInfo.countryCode,
      hasSeparateCountryCode: phoneInfo.hasSeparateCountryCode,
      min: el.min ? Number(el.min) : undefined,
      max: el.max ? Number(el.max) : undefined,
      maxLength: el.maxLength && el.maxLength > 0 ? el.maxLength : undefined
    };

    let value = global.ZCSampleGenerators.generateValue(meta, options);

    // Reuse the primary Email for "Confirm Email" / "Retype Email" fields
    if (sessionContext && (kind === 'email' || /\b(e-?mail|mail_id)\b/i.test(label))) {
      if (/\b(confirm|retype|re-?enter|verify)\b/i.test(label) && sessionContext.lastEmail) {
        value = sessionContext.lastEmail;
      } else {
        sessionContext.lastEmail = value;
      }
    }

    if (kind === 'richtext') {
      if (el.focus) el.focus({ preventScroll: true });
      el.textContent = value;
      dispatchFieldEvents(el, value);
      flashElement(el);
      if (filledSet) filledSet.add(el);
      return true;
    }

    setNativeValue(el, value);
    dispatchFieldEvents(el, value);
    flashElement(el);
    if (filledSet) filledSet.add(el);
    console.info('[ZC Sample Filler] Filled:', label, '->', value);
    return true;
  }

  function getFieldKey(item) {
    return (item.label || item.el.getAttribute('elname') || item.el.name || item.el.id || '').trim();
  }

  async function fillPass(options, filledSet, sessionContext) {
    const overwrite = Boolean(options.overwrite);
    const fillOptional = options.fillOptional !== false;
    const lockedFields = options.lockedFields || {};
    const items = collectFields();
    let count = 0;

    for (const item of items) {
      const { el, required, filled } = item;
      const key = getFieldKey(item);
      if (key && lockedFields[key]) continue;
      if (filledSet.has(el)) continue;
      if (!fillOptional && !required) continue;
      if (!overwrite && filled) continue;

      const didFill = await fillSingleItem(item, options, filledSet, sessionContext);
      if (didFill) count++;
    }

    return { count, totalDetected: items.length };
  }

  async function fillPage(options = {}) {
    if (!options.lockedFields && typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      const res = await chrome.storage.local.get({ lockedFields: {} });
      options.lockedFields = res.lockedFields || {};
    }
    await ensureEmptySubformRows(options.subformRows || 1);

    const filledSet = new Set();
    const sessionContext = {};
    const pass1 = await fillPass(options, filledSet, sessionContext);
    let totalFilled = pass1.count;

    // 2nd pass for Zoho Creator conditional `show`/`hide` fields revealed by `on user input`
    if (options.conditionalCascade !== false && pass1.count > 0) {
      await sleep(250);
      const pass2 = await fillPass(options, filledSet, sessionContext);
      totalFilled += pass2.count;
    }

    if (totalFilled > 0) {
      showToast(`Filled ${totalFilled} field${totalFilled === 1 ? '' : 's'} with sample data`);
    }

    return {
      filledCount: totalFilled,
      totalDetected: pass1.totalDetected
    };
  }

  async function clearPage() {
    let lockedFields = {};
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      const res = await chrome.storage.local.get({ lockedFields: {} });
      lockedFields = res.lockedFields || {};
    }
    const items = collectFields();
    let clearedCount = 0;

    for (const item of items) {
      const { el, kind } = item;
      const key = getFieldKey(item);
      if (key && lockedFields[key]) continue;
      if (kind === 'checkbox') {
        if (el.checked) {
          el.checked = false;
          dispatchFieldEvents(el);
          clearedCount++;
        }
      } else if (kind === 'radio') {
        const group = el.name
          ? document.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`)
          : [el];
        group.forEach((r) => {
          if (r.checked) {
            r.checked = false;
            dispatchFieldEvents(r);
            clearedCount++;
          }
        });
      } else if (kind === 'richtext') {
        if (el.textContent.trim()) {
          el.textContent = '';
          dispatchFieldEvents(el);
          clearedCount++;
        }
      } else if (kind === 'select') {
        if (el.selectedIndex > 0) {
          el.selectedIndex = 0;
          dispatchFieldEvents(el);
          clearedCount++;
        }
      } else if (kind === 'custom-dropdown') {
        const wrapper = el.closest('.zc-field, .zc-form-field, .form-group, .select2-container, td') || el.parentElement;
        const clearIcon = wrapper && wrapper.querySelector(
          '.select2-selection__clear, .select2-search-choice-close, .zc-clear-btn, [aria-label*="clear" i], [title*="clear" i]'
        );
        if (clearIcon) {
          clearIcon.click();
          clearedCount++;
        } else {
          const innerSelect = wrapper && wrapper.querySelector('select');
          if (innerSelect && innerSelect.selectedIndex > 0) {
            innerSelect.selectedIndex = 0;
            dispatchFieldEvents(innerSelect, '');
            clearedCount++;
          }
        }
      } else {
        if (el.value) {
          setNativeValue(el, '');
          dispatchFieldEvents(el, '');
          clearedCount++;
        }
      }
    }

    if (clearedCount > 0) {
      showToast(`Cleared ${clearedCount} field${clearedCount === 1 ? '' : 's'}`);
    }
    return { clearedCount };
  }

  function injectButtonStyles() {
    if (document.getElementById('zc-sample-filler-styles')) return;
    const style = document.createElement('style');
    style.id = 'zc-sample-filler-styles';
    style.textContent = `
      .zc-field-fill-group {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        margin-left: 6px;
        vertical-align: middle;
      }
      .zc-field-fill-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 10.5px;
        font-weight: 600;
        line-height: 1.3;
        color: #0f766e;
        background: #f0fdfa;
        border: 1px solid #99f6e4;
        border-radius: 999px;
        cursor: pointer;
        transition: all 0.15s ease;
        box-shadow: 0 1px 2px rgba(13, 148, 136, 0.08);
      }
      .zc-field-fill-btn.has-regex {
        color: #6d28d9;
        background: #f5f3ff;
        border-color: #c4b5fd;
      }
      .zc-field-fill-btn:hover {
        background: linear-gradient(135deg, #0d9488, #2563eb);
        color: #ffffff;
        border-color: transparent;
        transform: translateY(-1px);
        box-shadow: 0 3px 8px rgba(37, 99, 235, 0.25);
      }
      .zc-field-fill-btn:active {
        transform: scale(0.95);
      }
      .zc-field-regex-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.3;
        color: #64748b;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 999px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .zc-field-regex-btn:hover,
      .zc-field-regex-btn.has-regex {
        color: #6d28d9;
        background: #f5f3ff;
        border-color: #a78bfa;
      }
      .zc-field-lock-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 5px;
        font-size: 10px;
        line-height: 1.3;
        color: #64748b;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 999px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .zc-field-lock-btn:hover,
      .zc-field-lock-btn.locked {
        color: #b45309;
        background: #fef3c7;
        border-color: #fcd34d;
      }
      .zc-regex-popover {
        position: fixed;
        z-index: 2147483647;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 10px;
        width: 260px;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.22);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
        color: #0f172a;
      }
      .zc-regex-popover input {
        width: 100%;
        margin: 6px 0 8px;
        padding: 6px 8px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        box-sizing: border-box;
      }
      .zc-regex-popover-actions {
        display: flex;
        gap: 6px;
        justify-content: flex-end;
      }
      .zc-regex-popover button {
        border: none;
        border-radius: 6px;
        padding: 4px 9px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      #zc-sample-filler-pill {
        position: fixed;
        bottom: 18px;
        right: 18px;
        z-index: 2147483646;
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(15, 23, 42, 0.92);
        backdrop-filter: blur(8px);
        color: #f8fafc;
        padding: 6px 8px 6px 10px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 999px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
        font-weight: 600;
        box-shadow: 0 10px 25px rgba(15, 23, 42, 0.28);
      }
      .zc-pill-action {
        padding: 4px 10px;
        border-radius: 999px;
        background: linear-gradient(135deg, #0d9488, #2563eb);
        color: #ffffff;
        cursor: pointer;
        transition: opacity 0.15s ease, transform 0.1s ease;
      }
      .zc-pill-action:hover {
        opacity: 0.92;
        transform: translateY(-1px);
      }
      .zc-pill-clear {
        padding: 4px 9px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.12);
        color: #e2e8f0;
        font-size: 11px;
        cursor: pointer;
        transition: background 0.15s ease;
      }
      .zc-pill-clear:hover {
        background: rgba(239, 68, 68, 0.85);
        color: #ffffff;
      }
      .zc-pill-close {
        padding: 0 5px;
        font-size: 15px;
        line-height: 1;
        color: #94a3b8;
        cursor: pointer;
      }
      .zc-pill-close:hover {
        color: #ffffff;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function mountFloatingPill(preScannedItems) {
    if (document.getElementById('zc-sample-filler-pill')) return;
    const items = preScannedItems || collectFields();
    if (items.length === 0) return;
    injectButtonStyles();

    const pill = document.createElement('div');
    pill.id = 'zc-sample-filler-pill';

    const fillBtn = document.createElement('span');
    fillBtn.className = 'zc-pill-action';
    fillBtn.textContent = '⚡ Fill Sample';
    fillBtn.addEventListener('click', async () => {
      const settings = await chrome.storage.local.get({
        locale: 'US',
        testMode: 'realistic',
        overwrite: false,
        fillOptional: true,
        conditionalCascade: true,
        subformRows: 1,
        overrides: {}
      });
      await fillPage(settings);
    });

    const clearPillBtn = document.createElement('span');
    clearPillBtn.className = 'zc-pill-clear';
    clearPillBtn.textContent = 'Clear';
    clearPillBtn.title = 'Clear all form fields';
    clearPillBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await clearPage();
    });

    const closeBtn = document.createElement('span');
    closeBtn.className = 'zc-pill-close';
    closeBtn.textContent = '×';
    closeBtn.title = 'Hide quick-fill bar';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pill.remove();
    });

    pill.appendChild(fillBtn);
    pill.appendChild(clearPillBtn);
    pill.appendChild(closeBtn);
    document.body.appendChild(pill);
  }

  function unmountFloatingPill() {
    const pill = document.getElementById('zc-sample-filler-pill');
    if (pill) pill.remove();
  }

  function openRegexPopover(anchorEl, item, onUpdated) {
    const existing = document.querySelector('.zc-regex-popover');
    if (existing) existing.remove();

    const fieldKey = (item.label || item.el.getAttribute('elname') || item.el.name || item.el.id || '').trim();
    const pop = document.createElement('div');
    pop.className = 'zc-regex-popover';

    const rect = anchorEl.getBoundingClientRect();
    pop.style.top = `${Math.min(window.innerHeight - 130, rect.bottom + 6)}px`;
    pop.style.left = `${Math.min(window.innerWidth - 275, Math.max(10, rect.left))}px`;

    const title = document.createElement('div');
    title.style.fontWeight = '600';
    title.textContent = `Regex for "${fieldKey}"`;

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'e.g. ^[A-Z]{3}-\\d{4}$';

    const actions = document.createElement('div');
    actions.className = 'zc-regex-popover-actions';

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Remove';
    clearBtn.style.background = '#fee2e2';
    clearBtn.style.color = '#991b1b';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.background = '#e2e8f0';
    cancelBtn.style.color = '#334155';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = 'Save & Fill';
    saveBtn.style.background = 'linear-gradient(135deg, #0d9488, #2563eb)';
    saveBtn.style.color = '#ffffff';

    actions.append(clearBtn, cancelBtn, saveBtn);
    pop.append(title, input, actions);
    document.body.appendChild(pop);

    // Load current override if saved
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get({ overrides: {} }, (res) => {
        const cur = res.overrides && res.overrides[fieldKey];
        if (cur) {
          input.value = cur.startsWith('/') && cur.endsWith('/') ? cur.slice(1, -1) : cur;
        }
        input.focus();
      });
    }

    const closePop = () => {
      pop.remove();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onOutsideClick);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closePop();
    };
    const onOutsideClick = (e) => {
      if (!pop.contains(e.target) && e.target !== anchorEl) closePop();
    };
    setTimeout(() => {
      document.addEventListener('keydown', onKeyDown);
      document.addEventListener('mousedown', onOutsideClick);
    }, 0);

    cancelBtn.addEventListener('click', closePop);

    clearBtn.addEventListener('click', async () => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const { overrides = {} } = await chrome.storage.local.get({ overrides: {} });
        delete overrides[fieldKey];
        await chrome.storage.local.set({ overrides });
      }
      onUpdated(false);
      closePop();
      showToast(`Removed regex for "${fieldKey}"`);
    });

    saveBtn.addEventListener('click', async () => {
      const raw = input.value.trim();
      if (!raw) {
        closePop();
        return;
      }
      const formatted = raw.startsWith('/') && raw.lastIndexOf('/') > 0 ? raw : `/${raw}/`;
      const settings = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local)
        ? await chrome.storage.local.get({ locale: 'US', testMode: 'realistic', overrides: {} })
        : { locale: 'US', testMode: 'realistic', overrides: {} };
      settings.overrides[fieldKey] = formatted;
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({ overrides: settings.overrides });
      }
      settings.overwrite = true;
      onUpdated(true);
      closePop();
      const ok = await fillSingleItem(item, settings, null);
      if (ok) showToast(`Filled "${fieldKey}" with regex`);
    });
  }

  function mountFieldButtons(preScannedItems) {
    injectButtonStyles();
    const items = preScannedItems || collectFields();
    const applyForEach = (savedOverrides, lockedFields) => {
      items.forEach((item) => {
        const { el, label } = item;
        const anchorContainer = el.closest('.zc-field, .zc-form-field, .form-group, .zc-row, td') || el.parentElement;
        if (!anchorContainer) return;

        const labelEl = anchorContainer.querySelector('.zc-label, .zc-field-label, .form-label, label');
        const hasSeparateLabel = Boolean(labelEl && !labelEl.contains(el) && labelEl.parentElement);
        const checkScope = hasSeparateLabel ? labelEl.parentElement : el.parentElement;
        if (!checkScope || checkScope.querySelector('.zc-field-fill-group')) return;

        const fieldKey = getFieldKey(item);
        const hasRegex = Boolean(savedOverrides && savedOverrides[fieldKey]);
        let isLocked = Boolean(lockedFields && lockedFields[fieldKey]);

        const group = document.createElement('span');
        group.className = 'zc-field-fill-group';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `zc-field-fill-btn${hasRegex ? ' has-regex' : ''}`;
        btn.textContent = hasRegex ? '⚡ Fill .*' : '⚡ Fill';
        btn.title = hasRegex ? `Fill "${label}" using saved regex` : `Fill only "${label}"`;

        const regexBtn = document.createElement('button');
        regexBtn.type = 'button';
        regexBtn.className = `zc-field-regex-btn${hasRegex ? ' has-regex' : ''}`;
        regexBtn.textContent = '.*';
        regexBtn.title = `Set regex pattern for "${label}"`;

        const lockBtn = document.createElement('button');
        lockBtn.type = 'button';
        lockBtn.className = `zc-field-lock-btn${isLocked ? ' locked' : ''}`;
        lockBtn.textContent = isLocked ? '🔒' : '🔓';
        lockBtn.title = isLocked
          ? `Locked: "${label}" is skipped by Fill & Clear (click to unlock)`
          : `Lock "${label}" so Fill & Clear skip it`;

        const stopAll = (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        };

        btn.addEventListener('mousedown', stopAll);
        regexBtn.addEventListener('mousedown', stopAll);
        lockBtn.addEventListener('mousedown', stopAll);

        btn.addEventListener('click', async (e) => {
          stopAll(e);
          const settings = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local)
            ? await chrome.storage.local.get({
              locale: 'US',
              testMode: 'realistic',
              overrides: {}
            })
            : { locale: 'US', testMode: 'realistic', overrides: {} };
          settings.overwrite = true;
          const ok = await fillSingleItem(item, settings, null);
          if (ok) {
            showToast(`Filled "${label}"`);
          }
        });

        regexBtn.addEventListener('click', (e) => {
          stopAll(e);
          openRegexPopover(regexBtn, item, (nowHasRegex) => {
            btn.classList.toggle('has-regex', nowHasRegex);
            regexBtn.classList.toggle('has-regex', nowHasRegex);
            btn.textContent = nowHasRegex ? '⚡ Fill .*' : '⚡ Fill';
          });
        });

        lockBtn.addEventListener('click', async (e) => {
          stopAll(e);
          isLocked = !isLocked;
          lockBtn.classList.toggle('locked', isLocked);
          lockBtn.textContent = isLocked ? '🔒' : '🔓';
          lockBtn.title = isLocked
            ? `Locked: "${label}" is skipped by Fill & Clear (click to unlock)`
            : `Lock "${label}" so Fill & Clear skip it`;
          if (fieldKey && typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            const { lockedFields: cur = {} } = await chrome.storage.local.get({ lockedFields: {} });
            if (isLocked) cur[fieldKey] = true;
            else delete cur[fieldKey];
            await chrome.storage.local.set({ lockedFields: cur });
          }
          showToast(isLocked ? `Locked "${label}"` : `Unlocked "${label}"`);
        });

        group.append(btn, regexBtn, lockBtn);

        if (hasSeparateLabel) {
          labelEl.insertAdjacentElement('afterend', group);
        } else if (el.nextSibling) {
          el.parentElement.insertBefore(group, el.nextSibling);
        } else {
          el.parentElement.appendChild(group);
        }
      });
    };

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get({ overrides: {}, lockedFields: {} }, (res) =>
        applyForEach(res.overrides || {}, res.lockedFields || {})
      );
    } else {
      applyForEach({}, {});
    }
  }

  function unmountFieldButtons() {
    document.querySelectorAll('.zc-field-fill-group, .zc-regex-popover').forEach((el) => el.remove());
  }

  // Auto-mount floating pill & field-level buttons (single debounced scan per navigation)
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    let refreshTimer = null;
    const scheduleRefreshUI = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        if (!isZohoCreatorFormContext()) {
          unmountFloatingPill();
          unmountFieldButtons();
          return;
        }
        chrome.storage.local.get({ showFloatingButton: true, fieldLevelMode: true }, (res) => {
          if (!res.showFloatingButton && !res.fieldLevelMode) return;
          const items = collectFields();
          if (items.length === 0) return;
          if (res.showFloatingButton) mountFloatingPill(items);
          if (res.fieldLevelMode) mountFieldButtons(items);
        });
      }, 750);
    };
    scheduleRefreshUI();
    window.addEventListener('hashchange', scheduleRefreshUI);
    window.addEventListener('popstate', scheduleRefreshUI);
  }

  global.ZCSampleFiller = {
    scanPage,
    fillPage,
    clearPage,
    mountFloatingPill,
    unmountFloatingPill,
    mountFieldButtons,
    unmountFieldButtons
  };
})(typeof window !== 'undefined' ? window : globalThis);
