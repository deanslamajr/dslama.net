// Picks the skin and the mode before the first paint. scripts/build-skins.js
// fills in the skin list and writes the result to public/skin-boot.js.
// _document.tsx loads it as a blocking script. Plain ES5: nothing compiles it.
// src/contexts/Skin.tsx uses the same storage keys and the same mode rule.
(function () {
  var DEFAULT_SKIN = __DEFAULT_SKIN__;
  var SKINS = __SKINS__;
  var root = document.documentElement;

  // Storage can be missing or throw, for example in a private window.
  function read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function findSkin(id) {
    for (var i = 0; i < SKINS.length; i += 1) {
      if (SKINS[i].id === id) return SKINS[i];
    }
    return null;
  }

  function systemMode() {
    if (!window.matchMedia) return null;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return null;
  }

  var match = /[?&]skin=([^&]*)/.exec(window.location.search);
  var requested = match && findSkin(match[1]);
  if (requested) {
    try {
      window.localStorage.setItem('skin', requested.id);
    } catch (error) {
      // The choice then lasts only for this page load.
    }
  }
  var storedId = read('skin');
  var storedSkin = findSkin(storedId);
  if (storedId !== null && !storedSkin) {
    // This build does not have the skin. Without this, the old choice would
    // come back if a later build has it again.
    try {
      window.localStorage.removeItem('skin');
    } catch (error) {
      // The next page load tries again.
    }
  }
  var skin = requested || storedSkin || findSkin(DEFAULT_SKIN);

  var stored = read('themeMode');
  var mode = stored === 'light' || stored === 'dark' ? stored : systemMode();
  if (skin.modes.indexOf(mode) === -1) mode = skin.modes[0];

  // Only the toggle changes the look. A visitor who chose a mode before the
  // look existed left the default look if that mode is not the system setting.
  // Keep the answer, because the system setting can change before the next load.
  var look = read('look');
  if (look !== 'default' && look !== 'alternate') {
    look = 'default';
    if (stored === 'light' || stored === 'dark') {
      if (stored !== systemMode()) look = 'alternate';
      try {
        window.localStorage.setItem('look', look);
      } catch (error) {
        // The next page load works it out again.
      }
    }
  }

  root.setAttribute('data-skin', skin.id);
  root.setAttribute('data-mode', mode);
  root.setAttribute('data-modes', String(skin.modes.length));
  root.setAttribute('data-look', look);

  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = skin.stylesheet;
  link.setAttribute('data-skin-css', skin.id);
  // Chromium paints before a stylesheet that a script adds. This makes it wait.
  link.setAttribute('blocking', 'render');
  document.head.appendChild(link);
})();
