/* eslint-disable func-names */
/* eslint-disable no-var */
/** Load script file */
function loadScript(path, onComplete)
{
    console.log('Carregando script:', path);
    var script = document.createElement('script');

    script.onload = function() {
        console.log('Script carregado com sucesso:', path);
        if (onComplete) onComplete();
    };

    script.onerror = function() {
        console.error('Erro ao carregar script:', path);
        if (onComplete) onComplete(); // Continue mesmo com erro
    };

    script.src = path;
    document.head.appendChild(script);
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
    // PERF: era `?dummy=${Math.random()}` — URL única por visita forçava
    // re-download de ~2.4MB do dependencies.bundle em TODO clique (inclusive
    // tráfego pago, em 4G). Trocado por `?v=N` FIXO: cacheável pelo navegador/CDN
    // (immutable 1 ano) E bumpável — como o boot.js é carregado FRESCO (timestamp)
    // do index.html no-cache, bumpar N fura o cache immutable de TODOS na hora.
    //
    // BUMP jul/2026 (v2→v3): tráfego de ads reclamava que no demo o "criar conta"
    // entrava em outra partida em vez da tela de cadastro — sintoma de presell
    // VELHO preso no cache do aparelho (o fluxo atual no index.html já está certo).
    // Este bump força todos a re-baixarem os bundles atuais e zera o cache stale.
    loadScript('/presell/subway/js/dependencies.bundle.js?v=3', function() {
        console.log('Dependências carregadas, carregando jogo principal...');
        loadScript(window.MAIN ? window.MAIN : '/presell/subway/js/index.js?v=3');
    });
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

