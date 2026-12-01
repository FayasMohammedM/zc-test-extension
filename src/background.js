/**
 * Background service worker for keyboard shortcut (Alt+Shift+F) support.
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'fill-sample-data') return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;

  const settings = await chrome.storage.local.get({
    locale: 'US',
    testMode: 'realistic',
    overwrite: false,
    fillOptional: true,
    conditionalCascade: true,
    subformRows: 1,
    overrides: {}
  });

  try {
    // Broadcast to all frames in the active tab
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: (opts) => {
        if (window.ZCSampleFiller && typeof window.ZCSampleFiller.fillPage === 'function') {
          window.ZCSampleFiller.fillPage(opts);
        }
      },
      args: [settings]
    });
  } catch (err) {
    console.warn('ZC Sample Data Filler shortcut error:', err);
  }
});
