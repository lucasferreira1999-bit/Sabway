/* eslint-disable func-names */
/* eslint-disable no-var */

/**
 * Robust script loader: <script src> com retry/timeout + cache-friendly.
 *
 * Historico:
 * 1. Inline script (script.textContent = code; appendChild) FALHOU porque
 *    Phaser webpack bundle entra em sync XHR / sync ops na execucao
 *    sincrona. Bloqueava o appendChild indefinidamente. Bar travava 45%.
 * 2. Blob URL com <script src=blob:...> tinha onload nao disparando.
 * 3. <script src> normal (versao original do xampp) FUNCIONA — execucao
 *    fica fora do call stack do appendChild, sync XHR nao bloqueia.
 *
 * Mudancas vs original:
 *   - timeout: corta script tag travada e retenta
 *   - retries: ate 3 tentativas com backoff exponencial
 *   - cache buster SO no retry: 1a tentativa usa URL limpa (cache hit
 *     CDN/browser); retry adiciona ?_a=N pra forcar fresh
 */
function loadScript(path, onComplete, opts) {
    opts = opts || {};
    var timeoutMs = opts.timeoutMs || 30000;
    var retries = (opts.retries == null) ? 3 : opts.retries;
    var label = opts.label || path.split('/').pop();
    var attempt = 0;

    function tryOnce() {
        attempt++;
        var bust = (attempt > 1)
            ? (path.indexOf('?') >= 0 ? '&' : '?') + '_a=' + attempt + '&_t=' + Date.now()
            : '';
        var url = path + bust;

        console.warn('[boot.loadScript]', label, '— tentativa', attempt, '/', retries + 1);
        var script = document.createElement('script');
        var done = false;
        var timer = setTimeout(function () {
            if (done) return;
            done = true;
            console.warn('[boot.loadScript]', label, '— timeout (', timeoutMs, 'ms)');
            try { script.remove(); } catch (_) {}
            retryOrFail();
        }, timeoutMs);

        script.onload = function () {
            if (done) return;
            done = true;
            clearTimeout(timer);
            console.warn('[boot.loadScript]', label, '— OK');
            if (opts.onProgress) { try { opts.onProgress(); } catch (_) {} }
            if (onComplete) onComplete();
        };

        script.onerror = function () {
            if (done) return;
            done = true;
            clearTimeout(timer);
            console.warn('[boot.loadScript]', label, '— onerror');
            try { script.remove(); } catch (_) {}
            retryOrFail();
        };

        script.src = url;
        document.head.appendChild(script);
    }

    function retryOrFail() {
        if (attempt > retries) {
            console.error('[boot.loadScript]', label, '— desistindo apos', attempt, 'tentativas');
            try {
                if (typeof showErrorScreen === 'function') {
                    showErrorScreen({
                        title: 'Falha ao carregar o jogo',
                        message: 'Nao conseguimos baixar os componentes do jogo. Verifique sua conexao e tente novamente.',
                        primaryLabel: 'Tentar novamente',
                        onPrimary: function () { location.reload(); },
                        secondaryLabel: 'Voltar ao início',
                        onSecondary: function () { window.location.href = '/'; }
                    });
                }
            } catch (_) {}
            if (onComplete) onComplete(new Error('script load failed: ' + label));
            return;
        }
        var wait = 400 * Math.pow(3, attempt - 1);
        setTimeout(tryOnce, wait);
    }

    tryOnce();
}

/**
 * Helper pra mexer na barra de loading entre 45% (boot) e 100% (Phaser pronto).
 * Usa window.loadingBar definido em /play/subway/js/loading.js.
 */
function _bootSetProgress(ratio) {
    try {
        if (window.loadingBar && typeof window.loadingBar.setProgress === 'function') {
            window.loadingBar.setProgress(ratio);
        }
    } catch (_) { /* defensivo */ }
}

/** Start up Poki SDK */
function initPokiSDK(onComplete)
{
    console.log('Inicializando Poki SDK...');
    var PokiSDK = window.PokiSDK;

    // No PokiSDK available, move on.
    if (!PokiSDK) {
        console.log('Poki SDK não disponível, continuando...');
        return onComplete();
    }

    // Promise callback, should be dispatched either way
    function onInitComplete(adBlockerOn)
    {
        console.log('Poki SDK inicializado, adBlocker:', adBlockerOn);
        PokiSDK.adBlockerOn = adBlockerOn;
        PokiSDK.gameLoadingStart();
        if (onComplete) onComplete();
    }

    // Init the SDK and notify about loading start
    return PokiSDK.init()
        .then(function ()
        {
            onInitComplete(false);
        })
        .catch(function ()
        {
            onInitComplete(true);
        });
}

/** Init app */
function initApp()
{
    console.log('Iniciando aplicação...');
    
    // Configurar velocidade do jogador globalmente
    if (typeof playerSpeed !== 'undefined') {
        console.log('Configurando velocidade do jogador:', playerSpeed);
        window.PLAYER_SPEED = playerSpeed;
        
        // Definir configurações globais do jogo
        window.GAME_CONFIG = window.GAME_CONFIG || {};
        window.GAME_CONFIG.playerSpeed = playerSpeed;
        window.GAME_CONFIG.speed = playerSpeed;
    }

    // Set SDK debug mode
    if (window.PokiSDK && window.GAME_CONFIG && window.GAME_CONFIG.pokiSdkDebug !== undefined)
    {
        window.PokiSDK.setDebug(window.GAME_CONFIG.pokiSdkDebug);
    }

    console.log('Carregando dependências...');
    // IMPORTANTE: removido o `?dummy=${Math.random()}` da 1a tentativa.
    // O cache-buster antigo forcava re-download de 3.3MB em TODA visita,
    // gastando rede do usuario e bypassando cache do Cloudflare.
    // Agora a 1a tentativa usa URL limpa (cache hit) e so o retry adiciona
    // ?_a=N pra forcar fresh em caso de bundle cacheado quebrado.
    //
    // ATENCAO: NAO chamar _bootSetProgress(...) aqui depois que os scripts
    // carregarem. O Phaser (dentro do index.js) chama window.loadingBar
    // .setProgress diretamente. Se sobrescrevermos manualmente apos o Phaser
    // ter avancado, o bar TRAVA no nosso valor manual e nao chega em 100%.
    // Bug observado: bar ficava preso em 85% porque setamos manualmente
    // DEPOIS do Phaser ter passado de 95%.
    loadScript('/play/subway/js/dependencies.bundle.js', function (err) {
        if (err) return; // showErrorScreen ja foi disparado dentro do loadScript
        console.log('Dependências carregadas, carregando jogo principal...');
        var mainUrl = window.MAIN ? window.MAIN : '/play/subway/js/index.js?v=2';
        loadScript(mainUrl, null, { label: 'index.js', timeoutMs: 25000, retries: 3 });
    }, { label: 'dependencies.bundle.js', timeoutMs: 30000, retries: 3 });
}

/** Prevent arrows and space from scrolling browser */
function preventDefaultKeyboardEvents()
{
    const keys = [
        ' ',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
    ];

    function onKey(e)
    {
        e.preventDefault();
        if (keys.indexOf(e.key) < 0) return;
    }

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
}

function registerServiceWorker(onComplete)
{
    console.log('Registrando service worker...');
    // Service worker desabilitado para presell
    if (onComplete)
    {
        console.log('Service worker desabilitado, continuando...');
        onComplete();
    }
}

/** Prevent default keyboard events */
console.log('Prevenindo eventos de teclado padrão...');
preventDefaultKeyboardEvents();

/** Register service worker if available */
console.log('Iniciando sequência de boot...');
registerServiceWorker(function ()
{
    initPokiSDK(function ()
    {
        initApp();
    });
});
