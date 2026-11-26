/**
 * Anti-DevTools / Anti-Right-Click — proteção front-end
 *
 * Bloqueios:
 *   - Menu de contexto (right-click)
 *   - F12, Ctrl+Shift+I/J/C (DevTools)
 *   - Ctrl+U (view source)
 *   - Ctrl+S (save page)
 *
 * Detecção de DevTools aberto:
 *   - Diff de window.outer vs inner (DevTools dock side/bottom)
 *
 * Bypass debug (não bloqueia):
 *   - URL contém ?debug=true ou ?dev=true
 *   - localStorage.getItem('__bg_debug') === '1'
 *   - hostname é localhost / 127.0.0.1 / *.local
 *
 * Observação: nenhum anti-devtools client-side é à prova de bala.
 * Esta camada serve pra dificultar — não substitui validações server-side.
 */
(function () {
    'use strict';

    // ────────────────────────────────────────────────────────────
    // Bypass: dev local, ?debug=true, ou flag manual no localStorage
    // ────────────────────────────────────────────────────────────
    var qs = (function () {
        try { return new URLSearchParams(window.location.search); } catch (e) { return null; }
    })();
    var isDebug =
        (qs && (qs.get('debug') === 'true' || qs.get('dev') === 'true')) ||
        (function () { try { return localStorage.getItem('__bg_debug') === '1'; } catch (e) { return false; } })();

    var host = (window.location && window.location.hostname) || '';
    var isLocal =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host.endsWith('.local') ||
        host.endsWith('.test');

    if (isDebug || isLocal) {
        return; // sai sem nem registrar — desenvolvedor passa livre
    }

    // Evita registro duplo se script carregar 2x
    if (window.__antiDevtoolsLoaded) return;
    window.__antiDevtoolsLoaded = true;

    // ────────────────────────────────────────────────────────────
    // 1. Bloqueia menu de contexto (right-click)
    // ────────────────────────────────────────────────────────────
    document.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        return false;
    }, false);

    // ────────────────────────────────────────────────────────────
    // 2. Bloqueia teclas de DevTools / view source / save
    // ────────────────────────────────────────────────────────────
    document.addEventListener('keydown', function (e) {
        var key = e.key || '';
        var keyCode = e.keyCode || e.which || 0;

        // F12
        if (key === 'F12' || keyCode === 123) {
            e.preventDefault();
            e.stopPropagation();
            return false;
        }

        // Ctrl+Shift+I / J / C / K (DevTools / Console / Inspector / Browser Console)
        if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
            var k = key.toUpperCase();
            if (k === 'I' || k === 'J' || k === 'C' || k === 'K') {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
        }

        // Ctrl+U (view source) e Ctrl+S (save page)
        if ((e.ctrlKey || e.metaKey) && (key === 'u' || key === 'U' || key === 's' || key === 'S')) {
            e.preventDefault();
            e.stopPropagation();
            return false;
        }
    }, false);

    // ────────────────────────────────────────────────────────────
    // 3. Bloqueia drag/drop de imagens (anti-roubo de assets)
    // ────────────────────────────────────────────────────────────
    document.addEventListener('dragstart', function (e) {
        if (e.target && (e.target.tagName === 'IMG' || e.target.tagName === 'CANVAS')) {
            e.preventDefault();
            return false;
        }
    }, false);

    // ────────────────────────────────────────────────────────────
    // 4. Detecção heurística de DevTools aberto
    // (não bloqueia, só registra um warn) — opt-in via flag pra produção
    // ────────────────────────────────────────────────────────────
    var DETECT_DEVTOOLS_OPEN = false; // troca pra true quando quiser registrar
    if (DETECT_DEVTOOLS_OPEN) {
        var threshold = 160;
        var devtoolsOpen = false;
        setInterval(function () {
            try {
                var widthDiff = window.outerWidth - window.innerWidth;
                var heightDiff = window.outerHeight - window.innerHeight;
                var open = widthDiff > threshold || heightDiff > threshold;
                if (open && !devtoolsOpen) {
                    devtoolsOpen = true;
                    // Hook customizável (quando quiser fazer killswitch, troca aqui)
                    try { window.dispatchEvent(new CustomEvent('devtools:open')); } catch (e) {}
                } else if (!open && devtoolsOpen) {
                    devtoolsOpen = false;
                    try { window.dispatchEvent(new CustomEvent('devtools:close')); } catch (e) {}
                }
            } catch (e) { /* silent */ }
        }, 1500);
    }

    // ────────────────────────────────────────────────────────────
    // 5. Aviso silencioso no console (mensagem padrão tipo Facebook)
    // ────────────────────────────────────────────────────────────
    try {
        var msg = '%cPARE!';
        var sub = '%cEsta é uma área para desenvolvedores. Não cole nada aqui — isso pode comprometer sua conta.';
        console.log(msg, 'color:#ef4444; font-size:36px; font-weight:900; text-shadow:0 2px 4px rgba(0,0,0,.3);');
        console.log(sub, 'color:#1565C0; font-size:14px; font-weight:600;');
    } catch (e) { /* silent */ }
})();
