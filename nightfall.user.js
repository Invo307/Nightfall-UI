// ==UserScript==
// @name         NIGHTFALL - Narrow One Complete UI
// @namespace    nightfall.narrowone
// @version      1.1.0
// @description  Midnight sky and premium dark UI for Narrow One
// @match        https://narrow.one/*
// @grant        unsafeWindow
// @run-at       document-start
// ==/UserScript==

(() => {
    'use strict';

    const GAME = unsafeWindow;
    const STORAGE = GAME.localStorage;

    const COLORS = {
        skyHighCol: [0.008, 0.015, 0.055],
        skyMidCol:  [0.018, 0.035, 0.105],
        skyLowCol:  [0.045, 0.075, 0.16]
    };

    const uniforms = new Map();

    const getSetting = (key, fallback) => {
        try {
            const value = STORAGE.getItem(key);
            return value === null ? fallback : value;
        } catch {
            return fallback;
        }
    };

    const originalGetContext =
        GAME.HTMLCanvasElement.prototype.getContext;

    GAME.HTMLCanvasElement.prototype.getContext = function (...args) {
        const gl = originalGetContext.apply(this, args);

        if (!gl || !['webgl', 'webgl2'].includes(args[0])) {
            return gl;
        }

        if (gl.__nightfallInstalled) return gl;

        try {
            const originalGetUniformLocation =
                gl.getUniformLocation;

            gl.getUniformLocation = function (program, name) {
                const location =
                    originalGetUniformLocation.call(this, program, name);

                if (location && Object.hasOwn(COLORS, name)) {
                    uniforms.set(location, name);
                    console.log('[NIGHTFALL] Found sky uniform:', name);
                }

                return location;
            };

            const original3f = gl.uniform3f;
            const original4f = gl.uniform4f;
            const original3fv = gl.uniform3fv;
            const original4fv = gl.uniform4fv;

            function getNightColor(location) {
                if (getSetting('nf-night', 'true') !== 'true') {
                    return null;
                }

                const name = uniforms.get(location);
                return name ? COLORS[name] : null;
            }

            gl.uniform3f = function (location, x, y, z) {
                const color = getNightColor(location);

                return color
                    ? original3f.call(this, location, ...color)
                    : original3f.call(this, location, x, y, z);
            };

            gl.uniform4f = function (location, x, y, z, w) {
                const color = getNightColor(location);

                return color
                    ? original4f.call(this, location, ...color, w)
                    : original4f.call(this, location, x, y, z, w);
            };

            gl.uniform3fv = function (location, value) {
                const color = getNightColor(location);

                return color
                    ? original3fv.call(
                        this, location, new Float32Array(color))
                    : original3fv.call(this, location, value);
            };

            gl.uniform4fv = function (location, value) {
                const color = getNightColor(location);

                return color
                    ? original4fv.call(
                        this, location,
                        new Float32Array([...color, value[3]]))
                    : original4fv.call(this, location, value);
            };

            gl.__nightfallInstalled = true;

            console.log('[NIGHTFALL] WebGL controller installed.');

        } catch (error) {
            console.warn('[NIGHTFALL] WebGL hook error:', error);
        }

        return gl;
    };

    const CSS = `
    :root {
        --nf-bg: #080e1b;
        --nf-panel: #101c30;
        --nf-panel2: #152640;
        --nf-border: #263c5b;
        --nf-text: #e7f0ff;
        --nf-muted: #91a7c5;
        --nf-accent: #2563eb;
        --nf-glow: #60a5fa;
    }

    .dialog,
    .itemsTable,
    .menu-buttons-container,
    .shopItem,
    .shop-skin-selection-list,
    .weaponSelectionDialog,
    .playersListContainer,
    .corner-stats-container,
    .elimination-score-container,
    .settings-group-header {
        background: var(--nf-panel) !important;
        color: var(--nf-text) !important;
        border: 1px solid var(--nf-border) !important;
        border-radius: 12px !important;
        box-shadow: 0 8px 25px #0007 !important;
    }

    .dialog-button,
    .main-menu-button,
    button.main-menu-corner-profile {
        background: linear-gradient(
            135deg, #142b4c, #0d1a2e
        ) !important;
        color: var(--nf-text) !important;
        border: 1px solid #31527d !important;
        border-radius: 10px !important;
        transition: .2s ease !important;
    }

    .dialog-button:hover,
    .main-menu-button:hover {
        background: linear-gradient(
            135deg, var(--nf-accent), #122747
        ) !important;
        border-color: var(--nf-glow) !important;
        box-shadow: 0 0 16px #2563eb44 !important;
    }

    .dialog-text-input,
    .dialog-select-input,
    .join-squad-input {
        background: #080f1d !important;
        color: var(--nf-text) !important;
        border: 1px solid var(--nf-border) !important;
        border-radius: 8px !important;
    }

    input::placeholder {
        color: var(--nf-muted) !important;
    }

    .chat-container,
    .chat-log-container {
        background: #080e1bd9 !important;
        color: var(--nf-text) !important;
        border-color: var(--nf-border) !important;
        border-radius: 12px !important;
        backdrop-filter: blur(12px);
    }

    .health-ui-container {
        background: #0b1729cc !important;
        border: 1px solid #294466 !important;
        border-radius: 10px !important;
    }

    * {
        scrollbar-color: #29466c #091322;
        scrollbar-width: thin;
    }

    .dialog-checkbox-input,
    input[type="checkbox"] {
        accent-color: var(--nf-accent) !important;
    }
    `;

    function installCSS() {
        if (!document.documentElement) return;

        if (document.getElementById('nightfall-style')) return;

        const style = document.createElement('style');
        style.id = 'nightfall-style';
        style.textContent = CSS;

        document.documentElement.appendChild(style);
    }

    function start() {
        installCSS();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }

    const observer = new MutationObserver(() => {
        installCSS();
    });

    if (document.documentElement) {
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    console.log(
        '%c NIGHTFALL V1.1 LOADED ',
        'background:#071a38;color:#60a5fa;font-weight:bold;padding:8px'
    );

})();
