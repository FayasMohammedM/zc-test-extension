(function () {
  'use strict';

  const fillBtn = document.getElementById('fillBtn');
  const clearBtn = document.getElementById('clearBtn');
  const rescanBtn = document.getElementById('rescanBtn');
  const localeSelect = document.getElementById('localeSelect');
  const testModeSelect = document.getElementById('testModeSelect');
  const subformRowsSelect = document.getElementById('subformRowsSelect');
  const requiredOnlyCheck = document.getElementById('requiredOnlyCheck');
  const overwriteCheck = document.getElementById('overwriteCheck');
  const cascadeCheck = document.getElementById('cascadeCheck');
  const floatingBtnCheck = document.getElementById('floatingBtnCheck');
  const fieldLevelCheck = document.getElementById('fieldLevelCheck');
  const fieldCountBadge = document.getElementById('fieldCountBadge');
  const detectedSummaryCount = document.getElementById('detectedSummaryCount');
  const fieldsList = document.getElementById('fieldsList');
  const statusMsg = document.getElementById('statusMsg');

  function showStatus(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.classList.toggle('error', isError);
    statusMsg.classList.remove('hidden');
  }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  /**
   * Ensures generators.js and content.js are loaded in all frames of the active tab.
   * This allows the extension to also work on custom-domain Zoho Creator portals!
   */
  async function ensureScriptsInjected(tabId) {
    const checkResults = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => Boolean(window.ZCSampleFiller)
    });

    const needsInjection = checkResults.some((r) => !r.result);
    if (needsInjection) {
      await chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        files: ['src/generators.js', 'src/content.js']
      });
    }
  }

  async function scanActiveTab() {
    fieldCountBadge.textContent = 'Scanning…';
    fieldCountBadge.classList.remove('ready');

    try {
      const tab = await getActiveTab();
      if (!tab || !tab.id || /^(chrome|edge|about):/i.test(tab.url || '')) {
        fieldCountBadge.textContent = 'Unsupported page';
        return;
      }

      await ensureScriptsInjected(tab.id);

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => (window.ZCSampleFiller ? window.ZCSampleFiller.scanPage() : { count: 0, fields: [] })
      });

      const allFields = [];
      for (const frameRes of results) {
        if (frameRes.result && Array.isArray(frameRes.result.fields)) {
          allFields.push(...frameRes.result.fields);
        }
      }

      fieldCountBadge.textContent = `${allFields.length} field${allFields.length === 1 ? '' : 's'}`;
      if (allFields.length > 0) fieldCountBadge.classList.add('ready');
      detectedSummaryCount.textContent = String(allFields.length);

      fieldsList.innerHTML = '';
      if (allFields.length === 0) {
        fieldsList.innerHTML = '<li class="empty">No editable form fields found on this page.</li>';
      } else {
        allFields.forEach((f) => {
          const li = document.createElement('li');
          const lbl = document.createElement('span');
          lbl.className = 'field-label';
          lbl.textContent = f.label || 'Unnamed';
          if (f.required) {
            const star = document.createElement('span');
            star.className = 'req-star';
            star.textContent = ' *';
            lbl.appendChild(star);
          }

          const kind = document.createElement('span');
          kind.className = 'field-kind';
          kind.textContent = f.kind;

          li.appendChild(lbl);
          li.appendChild(kind);
          fieldsList.appendChild(li);
        });
      }
    } catch (err) {
      fieldCountBadge.textContent = 'Error';
      showStatus(`Cannot access this page: ${err.message}`, true);
    }
  }

  async function getOptions() {
    const stored = await chrome.storage.local.get({
      locale: 'US',
      testMode: 'realistic',
      subformRows: 1,
      overwrite: false,
      fillOptional: true,
      conditionalCascade: true,
      showFloatingButton: true,
      fieldLevelMode: true,
      overrides: {}
    });
    return {
      locale: localeSelect.value || stored.locale,
      testMode: testModeSelect.value || stored.testMode,
      subformRows: Number(subformRowsSelect.value) || 1,
      overwrite: overwriteCheck.checked,
      fillOptional: !requiredOnlyCheck.checked,
      conditionalCascade: cascadeCheck.checked,
      showFloatingButton: floatingBtnCheck.checked,
      fieldLevelMode: fieldLevelCheck.checked,
      overrides: stored.overrides || {}
    };
  }

  async function saveSettings() {
    const opts = await getOptions();
    await chrome.storage.local.set(opts);
    // Sync floating pill visibility on active tab
    try {
      const tab = await getActiveTab();
      if (tab && tab.id && !/^(chrome|edge|about):/i.test(tab.url || '')) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          func: (showPill, showFieldBtns) => {
            if (!window.ZCSampleFiller) return;
            if (showPill) window.ZCSampleFiller.mountFloatingPill();
            else window.ZCSampleFiller.unmountFloatingPill();
            if (showFieldBtns) window.ZCSampleFiller.mountFieldButtons();
            else window.ZCSampleFiller.unmountFieldButtons();
          },
          args: [opts.showFloatingButton, opts.fieldLevelMode]
        });
      }
    } catch (_) {
      // Ignore on restricted pages
    }
  }

  async function loadSettings() {
    const stored = await chrome.storage.local.get({
      locale: 'US',
      testMode: 'realistic',
      subformRows: 1,
      overwrite: false,
      fillOptional: true,
      conditionalCascade: true,
      showFloatingButton: true,
      fieldLevelMode: true
    });
    localeSelect.value = stored.locale;
    testModeSelect.value = stored.testMode;
    subformRowsSelect.value = String(stored.subformRows || 1);
    overwriteCheck.checked = Boolean(stored.overwrite);
    requiredOnlyCheck.checked = stored.fillOptional === false;
    cascadeCheck.checked = stored.conditionalCascade !== false;
    floatingBtnCheck.checked = stored.showFloatingButton !== false;
    fieldLevelCheck.checked = stored.fieldLevelMode !== false;
  }

  fillBtn.addEventListener('click', async () => {
    try {
      const tab = await getActiveTab();
      if (!tab || !tab.id) return;
      await ensureScriptsInjected(tab.id);
      const opts = await getOptions();
      await chrome.storage.local.set(opts);

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: async (options) => {
          if (window.ZCSampleFiller) {
            return await window.ZCSampleFiller.fillPage(options);
          }
          return { filledCount: 0 };
        },
        args: [opts]
      });

      const totalFilled = results.reduce((sum, r) => sum + ((r.result && r.result.filledCount) || 0), 0);
      if (totalFilled > 0) {
        showStatus(`Filled ${totalFilled} field${totalFilled === 1 ? '' : 's'} with sample data.`);
      } else {
        showStatus('No empty fields to fill. Enable "Overwrite" to replace existing values.');
      }
    } catch (err) {
      showStatus(`Fill failed: ${err.message}`, true);
    }
  });

  clearBtn.addEventListener('click', async () => {
    try {
      const tab = await getActiveTab();
      if (!tab || !tab.id) return;
      await ensureScriptsInjected(tab.id);

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: async () => (window.ZCSampleFiller ? await window.ZCSampleFiller.clearPage() : { clearedCount: 0 })
      });

      const totalCleared = results.reduce((sum, r) => sum + ((r.result && r.result.clearedCount) || 0), 0);
      showStatus(`Cleared ${totalCleared} field${totalCleared === 1 ? '' : 's'}.`);
    } catch (err) {
      showStatus(`Clear failed: ${err.message}`, true);
    }
  });

  [localeSelect, testModeSelect, subformRowsSelect, overwriteCheck, requiredOnlyCheck, cascadeCheck, floatingBtnCheck, fieldLevelCheck].forEach((el) => {
    el.addEventListener('change', saveSettings);
  });

  rescanBtn.addEventListener('click', scanActiveTab);

  (async function init() {
    await loadSettings();
    await scanActiveTab();
  })();
})();
