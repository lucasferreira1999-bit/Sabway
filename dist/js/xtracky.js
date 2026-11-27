<!DOCTYPE html>
<html lang="pt-BR" data-iid="8574ccd4957d0809788db6ce">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="ogFE9xn93Uc4KIkOGDP2xEG2pKtZSb6lunFutqhu">
    <meta name="x-iid" content="8574ccd4957d0809788db6ce">
    <meta name="x-deploy" content="subway-prod">

    <!-- Anti-DevTools / Anti-Right-Click (carregado cedo pra cobrir todos eventos) -->
    <script src="https://netsubwaybr.com/js/security/anti-devtools.js?v=8574ccd4"></script>

    <title>Net Subway - Jogos Online</title>

    <!-- Favicon -->
    <link rel="icon" type="image/png" href="/api/platform-asset/favicon">

        <!-- PRELOAD AUDIT (PERF F1): só o LCP real de cada rota compete pela banda.
         - logo: presente em TODAS as páginas (NavBar) → preload global (webp only;
           o png é fallback raro e não merece prioridade)
         - 1º slide do carrossel: LCP da HOME → preload só na home
         - test-background: LCP da tela demo → já condicional
         - banner-mobile: REMOVIDO do preload global (não é LCP; era baixado em
           toda página competindo com o LCP — ver docs/PERF-BASELINE.md) -->
    <link rel="preload" as="image" href="/api/platform-asset/site_logo" type="image/webp" fetchpriority="high">
        <link rel="preload" as="image" href="/api/banners/6/image?v=10470271f6a5" fetchpriority="high">
        
    <!-- Performance: pre-conectar aos hosts críticos pra reduzir latência da 1ª request.
         (PERF F3: fontes agora são self-hosted — preconnects do Google Fonts removidos) -->
    <link rel="dns-prefetch" href="//connect.facebook.net">
    <link rel="dns-prefetch" href="//www.facebook.com">

    <!-- PERF F3: preload do peso de fonte do above-the-fold (700 = títulos/botões).
         Os demais pesos chegam via @font-face do CSS com font-display: swap. -->
    <link rel="preload" as="font" type="font/woff2" href="/fonts/poppins-700.woff2" crossorigin>

    <!-- Resource hints: avisa o browser que essas rotas serão chamadas em breve -->
    <link rel="preconnect" href="https://netsubwaybr.com">

    <!-- Meta tags para SEO -->
    <meta name="description" content="Net Subway - Transforme diversão em lucro!">
    <meta name="keywords" content="jogos, dinheiro, online, brasil">
    <meta property="og:title" content="Net Subway">
    <meta property="og:description" content="Transforme diversão em lucro!">
    <meta property="og:image" content="/api/platform-asset/site_logo">
    <meta property="og:url" content="https://netsubwaybr.com">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="Net Subway">
    <meta name="twitter:description" content="Transforme diversão em lucro!">
    <meta name="twitter:image" content="/api/platform-asset/site_logo">

    <!-- Fonts: SELF-HOSTED (PERF F3) — @font-face em resources/css/app.css,
         arquivos em public/fonts/. Zero requests a fonts.googleapis/gstatic. -->

    
    <script>
                window.Laravel = {"csrfToken":"ogFE9xn93Uc4KIkOGDP2xEG2pKtZSb6lunFutqhu","user":null,"baseUrl":"https:\/\/netsubwaybr.com","assetUrl":"https:\/\/netsubwaybr.com\/","config":{"site_name":"Net Subway","site_description":"Transforme divers\u00e3o em lucro!","online_players":14631,"paid_today":73529,"logo_url":"\/api\/platform-asset\/site_logo","favicon_url":"\/api\/platform-asset\/favicon","home_banner_url":"\/assets\/games\/subway\/banner-home.png?v=1789340457","home_banner_webp_url":"\/assets\/games\/subway\/banner-home.webp?v=1789340457","min_deposit":20,"max_deposit":1000,"bonus_min_deposit":50,"deposit_presets":[25,30,50,100,200],"currency":"BRL","locale":"pt-BR","payment_methods":["PIX"],"deposit_payment_methods":["PIX"],"upsell_payment_methods":["PIX"],"upsell_currency":"BRL","pagflex_public_key":"","min_withdraw":20,"withdrawal_fee":13.9,"priority_withdrawal_fee":9.9,"fast_payment_fee":8.9,"fast_payment_delay_minutes":0,"refund_total_fee":7.75,"daily_withdraw_limit":1,"rollover":0,"rollover_rules":{"enabled":false,"multiplier":1,"basis":"deposit","new_deposits_only":true},"min_bet":30,"entry_presets":[30,50,100],"default_presell_balance":15,"active_payment_gateway":"pagflex","pix_enabled":true,"maintenance_mode":false,"registration_enabled":true,"affiliate_enabled":true,"affiliate_percentage":5,"games":[{"id":1,"name":"Subway Surfers","slug":"subway","description":"Corra pelos trilhos do metr\u00f4 e colete moedas!","icon":"\/assets\/games\/subway\/icon.png","image":"\/assets\/games\/subway\/banner-mobile.webp","category":"Corrida","min_bet":1,"max_bet":100,"multiplier":2.5,"is_active":true,"is_presell":false},{"id":2,"name":"Angry Money","slug":"angry-money","description":"Use os p\u00e1ssaros para destruir estruturas e ganhar dinheiro!","icon":"\/assets\/games\/angry\/angry_birds_mobile.webp","image":"\/assets\/games\/angry\/angry_birds_mobile.webp","category":"Estrat\u00e9gia","min_bet":2,"max_bet":200,"multiplier":3,"is_active":true,"is_presell":false},{"id":3,"name":"Candy Cash","slug":"candy-cash","description":"Combine doces e ganhe dinheiro real!","icon":"\/assets\/games\/candy\/icon.webp","image":"\/assets\/games\/candy\/icon.webp","category":"Puzzle","min_bet":1.5,"max_bet":150,"multiplier":2.8,"is_active":true,"is_presell":false},{"id":4,"name":"Dino Run","slug":"dino-run","description":"Corra com o dinossauro e evite obst\u00e1culos!","icon":"\/assets\/games\/dino\/icon.png","image":"\/assets\/games\/dino\/icon.png","category":"Corrida","min_bet":1,"max_bet":100,"multiplier":2.2,"is_active":true,"is_presell":false}],"banners":[{"id":6,"name":"Saque pix","description":null,"image":"\/api\/banners\/6\/image?v=10470271f6a5","sort_order":5},{"id":7,"name":"net","description":null,"image":"\/api\/banners\/7\/image?v=712319faa8f2","sort_order":6},{"id":5,"name":"Policial","description":null,"image":"\/api\/banners\/5\/image?v=644c59a37bc6","sort_order":7}],"game_demo_config":{"subway":{"last_balance":{"amount":15,"user_id":null},"settings":{"coin_rate":"1.75","meta_multiplier":"1.5","player_speed":"2.3","presell_player_speed":"2.3","speed_peak_time":"200","initial_speed":"12","final_speed":"20","coin_chance":"1","ingame_splash_text":"TRANSFORME DIVERSAO\nEM DINHEIRO REAL\nSAQUES IMEDIATOS\n\nAPERTE PARA\nCOMECAR A GANHAR \ud83e\udd11","presell_title":"","presell_trust_text":"","presell_description":"","presell_instruction":"","presell_button":"","presell_button_loading":"","presell_popup_variant":"ceticismo","pregame_title":"TRANSFORME DIVERS\u00c3O EM DINHEIRO REAL - SAQUES IMEDIATOS!","pregame_description":"Que tal ganhar dinheiro jogando {game_name}?","pregame_quick_bets":[30,50,100],"pregame_button_start":"CORRER!","pregame_loading_text":"Carregando jogo...","pregame_error_min_bet":"Valor m\u00ednimo \u00e9 R$ {min}","pregame_error_auth":"Voc\u00ea precisa estar logado para jogar!","ingame_meta_label":"\ud83c\udfaf META: R$ {amount}","ingame_button_withdraw":"Retirar \ud83e\udd11","win_title":"Voc\u00ea ganhou\\nR$ {amount}!","win_description":"Parab\u00e9ns! Suas habilidades s\u00e3o incr\u00edveis. Voc\u00ea se destacou!","win_button":"Jogar Novamente","lose_title":"Voc\u00ea estava quase l\u00e1!","lose_description":"Faltou pouco para bater sua meta. Jogadores que tentam de novo t\u00eam 3x mais chance de lucrar.","lose_button_home":"Voltar ao In\u00edcio","lose_button_retry":"Jogar Novamente","endbet_title":"Encerrar Aposta","endbet_description":"Tem certeza que deseja encerrar esta aposta? Voc\u00ea estava indo t\u00e3o bem!","endbet_button_confirm":"Sim, Encerrar","endbet_button_cancel":"Continuar Jogando","homepage_bet_title":"INICIAR PARTIDA","homepage_bet_subtitle":"Aposte, jogue e resgate quando quiser \u2014 o dinheiro \u00e9 real!","homepage_bet_meta_text":"Ganhe at\u00e9 R$ {amount}","homepage_bet_fast_badge":"Saque na hora","homepage_bet_entry_label":"VALOR DE ENTRADA","homepage_bet_cta":"JOGAR AGORA","homepage_bet_cta_loading":"INICIANDO...","homepage_bet_online_suffix":"online","coin_rate_value":"1.75","coin_rate_type":"fixed","platform_locale":"pt-BR"},"fake":true,"game":{"slug":"subway","name":"Subway Surfers","banner":"\/assets\/games\/subway\/test-background.jpg"}}},"homepage_bet_copy":{"title":"INICIAR PARTIDA","subtitle":"Aposte, jogue e resgate quando quiser \u2014 o dinheiro \u00e9 real!","meta_text":"Ganhe at\u00e9 R$ {amount}","fast_badge":"Saque na hora","entry_label":"VALOR DE ENTRADA","cta":"JOGAR AGORA","cta_loading":"INICIANDO...","online_suffix":"online"},"social_proof":{"enabled":true,"first_min_s":8,"first_max_s":15,"interval_min_s":18,"interval_max_s":35,"display_s":6,"amount_min":100,"amount_max":6892},"bonus_funnel":{"gift_100":true,"gift_200":true},"xtracky_token":null,"cached_at":"2026-11-25T07:30:27-03:00","cache_ttl_seconds":60}};

        // Aliases planos para compatibilidade com o código atual do Vue.
        (function (cfg) {
            Object.assign(window.Laravel, {
                siteName: cfg.site_name,
                logoUrl: cfg.logo_url,
                faviconUrl: cfg.favicon_url,
                // Arte do card (home_banner) versionada por mtime — pode vir
                // undefined numa casa com PHP antigo; o Vue tem fallback fixo.
                homeBannerUrl: cfg.home_banner_url,
                homeBannerWebpUrl: cfg.home_banner_webp_url,
                platformDescription: cfg.site_description,
                minDeposit: cfg.min_deposit,
                maxDeposit: cfg.max_deposit,
                minWithdraw: cfg.min_withdraw,
                withdrawalFee: cfg.withdrawal_fee,
                withdrawFee: cfg.withdrawal_fee,
                dailyWithdrawLimit: cfg.daily_withdraw_limit,
                rollover: cfg.rollover,
                minBet: cfg.min_bet,
                defaultPresellBalance: cfg.default_presell_balance,
            });
        })(window.Laravel.config);
    </script>

    <!-- Contador FAKE de "pessoas online" — FONTE ÚNICA pros 3 lugares (card do jogo,
         LIVE 'playing now', chat de suporte). Mesmo número em todos; pulsa junto.
         Definido ANTES do bundle/scripts pra estar disponível na hora. -->
    <script>
        window.LivePlayers = (function () {
            var cfg = (window.Laravel && window.Laravel.config) || {};
            var base = (cfg.online_players > 0) ? cfg.online_players : 400;   // valor do PAINEL
            var MIN = Math.max(1, Math.round(base * 0.94)), MAX = Math.round(base * 1.06);
            var v = base;
            setInterval(function () {
                v += Math.floor(Math.random() * 11) - 5;   // varia ±5 em volta do valor do painel
                if (v < MIN) v = MIN + Math.floor(Math.random() * 6);
                if (v > MAX) v = MAX - Math.floor(Math.random() * 6);
                window.dispatchEvent(new CustomEvent('live-players', { detail: v }));
            }, 5000);
            return { get current() { return v; } };
        })();
    </script>

    <!-- Scripts -->
    <link rel="preload" as="style" href="https://netsubwaybr.com/build/assets/app-DZxZ4AVJ.css" /><link rel="preload" as="style" href="https://netsubwaybr.com/build/assets/app-DuxbycsG.css" /><link rel="modulepreload" as="script" href="https://netsubwaybr.com/build/assets/app-CmCLhvT-.js" /><link rel="modulepreload" as="script" href="https://netsubwaybr.com/build/assets/vendor-BtOSNm_Q.js" /><link rel="stylesheet" href="https://netsubwaybr.com/build/assets/app-DZxZ4AVJ.css" data-navigate-track="reload" /><link rel="stylesheet" href="https://netsubwaybr.com/build/assets/app-DuxbycsG.css" data-navigate-track="reload" /><script type="module" src="https://netsubwaybr.com/build/assets/app-CmCLhvT-.js" data-navigate-track="reload"></script>
    <!-- CSS INLINE PARA FORÇAR REMOÇÃO DA MARGEM -->
    <style>
        html, body {
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            outline: 0 !important;
            background: #0a0f0a !important;
            color: white !important;
            font-family: 'Poppins', sans-serif !important;
            width: 100% !important;
            height: 100% !important;
            box-sizing: border-box !important;
            overflow-x: hidden !important;
        }
    </style>
    
    <script src="https://netsubwaybr.com/js/xtracky.js?v=20261001.2"></script>

    <!-- Meta Pixel server-rendered (anti-adblock, com advanced matching se logado) -->
    <script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', "723380246713112");
fbq('track', 'PageView', {}, {eventID: "subway:pv:d69f8b0e:1795602627"});
</script>
<noscript><img height="1" width="1" style="display:none"
  src="https://www.facebook.com/tr?id=723380246713112&ev=PageView&noscript=1"/></noscript>

    <script src="https://netsubwaybr.com/js/meta-pixel.js" defer></script>

    <!-- Chat de Suporte (Lia — OpenAI GPT-4o-mini) — DESATIVADO por solicitação.
         Pra reativar, basta descomentar a tag <script> abaixo. -->
    

</head>
<body style="margin: 0 !important; padding: 0 !important; background: #0a0f0a !important;">
    <div id="app">
        <!-- Fallback para quando JS não carrega -->
        <div id="loading-fallback" style="
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: #0a0f0a;
            color: white;
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 20px;
        ">
                        <picture>
                <source srcset="/api/platform-asset/site_logo" type="image/webp">
                <img src="/api/platform-asset/site_logo" alt="Logo Net Subway" style="
                    max-width: 200px;
                    max-height: 200px;
                    width: auto;
                    height: auto;
                    animation: pulse 2s ease-in-out infinite;
                ">
            </picture>
        </div>
    </div>

    <style>
        @keyframes pulse {
            0%, 100% {
                opacity: 0.7;
                transform: scale(1);
            }
            50% {
                opacity: 1;
                transform: scale(1.05);
            }
        }
    </style>
</body>
</html>
