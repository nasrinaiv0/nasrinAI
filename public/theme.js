"use strict";
// This classic script runs before first paint. Keep it synchronous.
(function () {
    function readPreference(key) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? null : JSON.parse(value);
        }
        catch {
            return null;
        }
    }
    const root = document.documentElement;
    const theme = readPreference('nasrin.theme');
    if (theme === 'light' || theme === 'dark')
        root.setAttribute('data-theme', theme);
    const palette = readPreference('nasrin.palette');
    const palettes = ['orange', 'charcoal', 'galaxy', 'rose-quartz', 'ocean', 'forest', 'sunset', 'midnight'];
    if (typeof palette === 'string' && palettes.includes(palette)) {
        root.setAttribute('data-palette', palette);
    }
    if (readPreference('nasrin.tabbar') === true)
        root.setAttribute('data-tabbar', 'on');
    if (readPreference('nasrin.motion') === 'reduce')
        root.setAttribute('data-motion', 'reduce');
})();
