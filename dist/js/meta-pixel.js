/**
 * Meta Pixel client-side com dedup de event_id.
 *
 * Uso (no <head> de qualquer página onde queira o pixel):
 *   <script src="/js/meta-pixel.js" defer></script>
 *
 * Disparar evento de venda (após confirmação no front):
 *   metaPixel.purchase({ event_id: 'subway:tx:1234', value: 49.90, currency: 'BRL' });
 *
 * O event_id DEVE ser o mesmo que o backend usa no CAPI — Meta deduplica.
 */
(function (window) {
    'use strict';

    const API_BASE = (window.META_PIXEL_API_BASE || '/api');
    // Moeda do clone (window.Laravel.config.currency: EUR/USD/etc). Fallback BRL
    // só se a config não estiver injetada — nunca crava BRL num clone internacional.
    const cloneCurrency = () => ((window.Laravel && window.Laravel.config && window.Laravel.config.currency) || 'BRL').toUpperCase();
    let pixelId = null;
    let initialized = false;
    let queue = [];

    function loadFbq() {
        if (window.fbq) return;
        // Snippet oficial Meta
        (function (f, b, e, v, n, t, s) {
            if (f.fbq) return;
            n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
            if (!f._fbq) f._fbq = n;
            n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
            t = b.createElement(e); t.async = !0;
            t.src = v;
            s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
        })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    }

    async function init() {
        if (initialized) return pixelId;
        initialized = true;
        // Se snippet server-rendered já rodou (blade <x-meta-pixel />), fbq existe e PageView
        // já foi disparado com event_id determinístico → não duplicar. Só drenar a queue.
        if (window.fbq && window._fbq && window._fbq.loaded) {
            // Tenta inferir pixelId já em uso pelo fbq pra ativar safeCall
            try { pixelId = (window.fbq.instance && window.fbq.instance._pixels && Object.keys(window.fbq.instance._pixels)[0]) || 'server-rendered'; }
            catch (e) { pixelId = 'server-rendered'; }
            queue.forEach(fn => { try { fn(); } catch (e) {} });
            queue = [];
            return pixelId;
        }
        try {
            const resp = await fetch(API_BASE + '/meta-pixel', { credentials: 'omit' });
            if (!resp.ok) return null;
            const cfg = await resp.json();
            if (!cfg.enabled || !cfg.pixel_id) return null;
            pixelId = cfg.pixel_id;
            loadFbq();
            window.fbq('init', pixelId);
            window.fbq('track', 'PageView');
            // Drain
            queue.forEach(fn => { try { fn(); } catch (e) {} });
            queue = [];
            return pixelId;
        } catch (e) {
            return null;
        }
    }

    function safeCall(fn) {
        if (initialized && pixelId) { try { fn(); } catch (e) {} }
        else queue.push(fn);
    }

    const api = {
        ready: init,
        track: function (eventName, params, opts) {
            safeCall(() => window.fbq('track', eventName, params || {}, opts || {}));
        },
        // Purchase com event_id explícito pra dedup com CAPI server-side
        purchase: function (data) {
            if (!data || !data.event_id) {
                console.warn('[meta-pixel] purchase requer event_id (mesmo do CAPI)');
                return;
            }
            const params = {
                value: Number(data.value) || 0,
                currency: data.currency || cloneCurrency(),
                content_ids: data.content_ids || [String(data.event_id)],
                content_type: 'product',
                content_name: data.content_name || 'Compra',
            };
            safeCall(() => window.fbq('track', 'Purchase', params, { eventID: data.event_id }));
        },
        registration: function (data) {
            const opts = (data && data.event_id) ? { eventID: data.event_id } : {};
            const params = {
                content_name: (data && data.content_name) || 'Cadastro',
                status: 'completed',
                ...(data && data.value ? { value: Number(data.value) || 0, currency: data.currency || cloneCurrency() } : {}),
            };
            safeCall(() => window.fbq('track', 'CompleteRegistration', params, opts));
        },
        // Lead: clicou em "Criar conta" / iniciou registro
        lead: function (data) {
            const opts = (data && data.event_id) ? { eventID: data.event_id } : {};
            const params = {
                content_name: (data && data.content_name) || 'Lead',
                ...(data && data.value !== undefined ? { value: Number(data.value) || 0, currency: data.currency || cloneCurrency() } : {}),
            };
            safeCall(() => window.fbq('track', 'Lead', params, opts));
        },
        // InitiateCheckout: gerou PIX/iniciou pagamento
        checkout: function (data) {
            if (!data || !data.event_id) {
                console.warn('[meta-pixel] checkout requer event_id');
                return;
            }
            const params = {
                value: Number(data.value) || 0,
                currency: data.currency || cloneCurrency(),
                content_ids: data.content_ids || [String(data.event_id)],
                content_type: 'product',
                content_name: data.content_name || 'Checkout',
            };
            safeCall(() => window.fbq('track', 'InitiateCheckout', params, { eventID: data.event_id }));
        },
    };

    window.metaPixel = api;
    document.addEventListener('DOMContentLoaded', init);
})(window);
