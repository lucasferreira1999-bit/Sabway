/**
 * i18n do BUNDLE DO JOGO (estático em public/play/subway/).
 *
 * Por que existe: o jogo é uma página estática separada do SPA Vue — não enxerga
 * o `window.Laravel`/i18n do site. E o bundle é ESPELHADO pra todos os clones
 * pelo sync-clones (robocopy /MIR), então não dá pra cravar idioma por pasta.
 * Solução: detecta o locale do clone em RUNTIME e traduz na hora. Mesmo bundle,
 * idioma certo por clone, sobrevive ao sync.
 *
 * Fonte do locale (em ordem):
 *   1. localStorage 'game_locale' — gravado pelo SPA (mesmo domínio).
 *   2. ?locale= na URL (fallback se o jogo for aberto direto).
 *   3. <html lang>. 4. pt-BR (default — clone BR).
 *
 * Uso:
 *   - HTML estático: <h1 data-i18n="win_title">Você ganhou</h1>
 *     (use data-i18n-html quando o valor tiver markup tipo <strong>/<br>).
 *   - JS: window.gt('err_session_title')
 *   - Chame window.applyGameI18n() após injetar/abrir modais dinâmicos.
 */
(function (w, d) {
  'use strict';

  function normalizeLocale(raw) {
    raw = String(raw || '').toLowerCase();
    if (raw.indexOf('pt') === 0) return 'pt-BR';
    if (raw.indexOf('es') === 0) return 'es';
    if (raw.indexOf('en') === 0) return 'en';
    return 'pt-BR';
  }

  function detectLocale() {
    var raw = '';
    try { raw = w.localStorage.getItem('game_locale') || ''; } catch (e) {}
    if (!raw) {
      try { raw = new URLSearchParams(w.location.search).get('locale') || ''; } catch (e) {}
    }
    if (!raw) { raw = (d.documentElement.getAttribute('lang') || ''); }
    return normalizeLocale(raw);
  }

  var LOCALE = detectLocale();

  // ── Moeda do clone (mesma ponte do locale, via localStorage 'game_currency') ──
  function detectCurrency() {
    var c = '';
    try { c = w.localStorage.getItem('game_currency') || ''; } catch (e) {}
    if (!c) { try { c = new URLSearchParams(w.location.search).get('currency') || ''; } catch (e) {} }
    return (c || 'BRL').toUpperCase();
  }
  var CURRENCY = detectCurrency();

  // Casas decimais NATIVAS da moeda (BRL/USD/ARS=2, CLP=0 — peso chileno não
  // tem centavos; forçar 2 mostrava "$25,00" onde o chileno espera "$25").
  var _fracDigits = null;
  function fracDigits() {
    if (_fracDigits !== null) return _fracDigits;
    try {
      _fracDigits = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY })
        .resolvedOptions().maximumFractionDigits;
    } catch (e) { _fracDigits = 2; }
    if (typeof _fracDigits !== 'number') _fracDigits = 2;
    return _fracDigits;
  }

  // Formata número na moeda+locale do clone — espelha o formatMoney do SPA
  // (mesmo Intl.NumberFormat). gmoney(25) → "R$ 25,00" | "$25.00" | "$25" (CLP)…
  function gmoney(value, withSymbol) {
    var n = Number(value || 0);
    if (!isFinite(n)) n = 0;
    try {
      var d = fracDigits();
      return new Intl.NumberFormat(LOCALE, {
        style: (withSymbol === false) ? 'decimal' : 'currency',
        currency: CURRENCY,
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      }).format(n);
    } catch (e) {
      var s = n.toFixed(2).replace('.', ',');
      return (withSymbol === false) ? s : ('R$ ' + s);
    }
  }
  // Só o símbolo (ex.: "R$", "€", "$", "£") — pro overlay do HUD do jogo.
  function gsymbol() {
    try {
      var parts = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY }).formatToParts(0);
      for (var i = 0; i < parts.length; i++) { if (parts[i].type === 'currency') return parts[i].value; }
      return CURRENCY;
    } catch (e) { return 'R$'; }
  }

  var DICT = {
    'pt-BR': {
      loading: 'Carregando',
      // Vitória
      win_title: 'Você ganhou',
      win_praise: '<span class="gv-diamond">✦</span>Parabéns! Suas habilidades<span class="gv-diamond">✦</span><br>são incríveis.',
      win_subtitle: 'Você se destacou nessa partida com maestria!',
      win_perk_strong: 'Quer continuar',
      win_perk_rest: 'sua sequência de vitórias?',
      win_play_again: 'Jogar Novamente',
      win_withdraw: 'Sacar meus ganhos',
      create_account: 'Criar Conta',
      // Derrota
      lose_title: 'Você estava quase lá!',
      lose_subtitle: 'Faltou pouco para bater sua meta. Jogadores que tentam de novo têm <strong>3x MAIS CHANCE DE LUCRAR!</strong>',
      lose_hint: 'Sua próxima corrida pode ser a que muda tudo. <strong>Vai deixar passar?</strong>',
      lose_bonus_title: 'Bônus Exclusivo',
      lose_bonus_sub: 'Deposite agora e ganhe',
      lose_perk1: '<strong>+ 3 Pranchas</strong> para impulsionar sua próxima jogada!',
      lose_perk2: '<strong>+ 2 Vidas Extras</strong> para você ir ainda mais longe!',
      lose_back: 'Voltar ao Início',
      lose_deposit: 'Depositar Novamente',
      // Encerrar aposta
      endbet_title: 'Encerrar Aposta',
      endbet_desc: 'Tem certeza que deseja encerrar esta aposta? Você estava indo tão bem!',
      endbet_confirm: 'Sim, Encerrar',
      endbet_cancel: 'Continuar Jogando',
      // Botões genéricos de erro
      btn_retry: 'Tentar novamente',
      btn_back: 'Voltar ao início',
      // Telas de erro
      err_load_title: 'Não foi possível carregar o jogo',
      err_unstable_msg: 'A conexão está instável. Tente recarregar — sua aposta continua ativa.',
      err_components_msg: 'Não conseguimos carregar os componentes do jogo. Verifique sua conexão e tente novamente — sua aposta continua registrada.',
      err_open_title: 'Não foi possível abrir o jogo',
      err_open_msg: 'O jogo carregou, mas o cenário não apareceu corretamente. Tente novamente — sua aposta continua registrada.',
      err_confirm_win_msg: 'O servidor não confirmou essa vitória. Inicie uma nova partida.',
      err_session_title: 'Sessão expirada',
      err_session_msg: 'Sua sessão expirou. Faça login novamente para continuar jogando.',
      err_bet_notfound_title: 'Aposta não encontrada',
      err_bet_notfound_msg: 'Não conseguimos carregar sua aposta. Isso pode acontecer se a conexão caiu ou a aposta já foi finalizada.',
      err_bet_finished_title: 'Aposta já finalizada',
      err_bet_invalid_title: 'Aposta inválida',
      err_bet_invalid_msg: 'O link de acesso ao jogo expirou ou é inválido. Por segurança, inicie uma nova aposta.',
      err_confirm_win_title: 'Não foi possível confirmar o ganho',
      err_bet_finished_msg: 'Essa aposta já foi jogada. Volte ao início para iniciar uma nova.',
      err_play_notfound_msg: 'Não encontramos essa aposta na sua conta. Inicie uma nova partida.',
      err_game_notfound_title: 'Jogo indisponível',
      err_game_notfound_msg: 'Esse jogo não está disponível no momento.',
      // Controle de sessão
      sc_finished_title: '🚫 Jogo Finalizado',
      sc_finished_msg1: 'Este jogo já foi finalizado.',
      sc_finished_msg2: 'Para jogar novamente, inicie uma nova partida.',
      sc_redirect: 'Redirecionando em 3 segundos...',
      // ── DEMO/presell — exclusivos da página deslogada ──
      // Botão "Retirar" do HUD (canto da tela)
      demo_withdraw: 'Retirar',
      // HUD do jogo real (game.html): label META + botão Retirar
      hud_meta: String.fromCodePoint(0x1F3AF) + ' META:',
      hud_withdraw: 'Retirar ' + String.fromCodePoint(0x1F911),
      // Modal "Você poderia ter ganho" (visitante anônimo)
      demo_couldwin_title: 'Você poderia<br>ter ganho',
      demo_couldwin_praise: '<span class="gv-diamond">✦</span>Parabéns! Suas habilidades<span class="gv-diamond">✦</span><br>são impecáveis.',
      demo_couldwin_subtitle: 'Você se destacou entre os melhores que tentaram a rodada grátis!',
      demo_couldwin_perk1: '<strong>Que tal transformar</strong>essa chance em uma vitória real?<br>Eleve o desafio e jogue pra valer!',
      demo_couldwin_perk2: '<strong>Cadastre-se, deposite</strong>e libere seus ganhos direto no pix',
      demo_couldwin_perk3: '<strong>Milhares já estão lucrando.</strong>Falta só você!',
      // Banners inferiores dos modais de derrota (demo deslogado / real logado)
      demo_lose_banner_register: '<strong>Crie sua conta e ganhe</strong>3 Pranchas + 2 Vidas extras para sua próxima corrida!',
      demo_lose_banner_deposit: '<strong>Deposite agora e ganhe</strong>3 Pranchas + 2 Vidas extras para sua próxima corrida!',
    },
    es: {
      loading: 'Cargando',
      win_title: '¡Ganaste!',
      win_praise: '<span class="gv-diamond">✦</span>¡Felicidades! Tus habilidades<span class="gv-diamond">✦</span><br>son increíbles.',
      win_subtitle: '¡Jugaste esta partida con maestría!',
      win_perk_strong: '¿Quieres seguir',
      win_perk_rest: 'tu racha de victorias?',
      win_play_again: 'Jugar de nuevo',
      win_withdraw: 'Retirar mis ganancias',
      create_account: 'Crear cuenta',
      lose_title: '¡Estuviste muy cerca!',
      lose_subtitle: 'Te faltó poco para tu meta. Los jugadores que vuelven a intentarlo tienen <strong>¡3x MÁS PROBABILIDAD DE GANAR!</strong>',
      lose_hint: 'Tu próxima carrera puede ser la que lo cambie todo. <strong>¿Vas a dejarla pasar?</strong>',
      lose_bonus_title: 'Bono Exclusivo',
      lose_bonus_sub: 'Deposita ahora y gana',
      lose_perk1: '<strong>+ 3 Tablas</strong> ¡para impulsar tu próxima jugada!',
      lose_perk2: '<strong>+ 2 Vidas Extra</strong> ¡para llegar aún más lejos!',
      lose_back: 'Volver al inicio',
      lose_deposit: 'Depositar de nuevo',
      endbet_title: 'Terminar apuesta',
      endbet_desc: '¿Seguro que quieres terminar esta apuesta? ¡Ibas muy bien!',
      endbet_confirm: 'Sí, terminar',
      endbet_cancel: 'Seguir jugando',
      btn_retry: 'Reintentar',
      btn_back: 'Volver al inicio',
      err_load_title: 'No se pudo cargar el juego',
      err_unstable_msg: 'La conexión está inestable. Intenta recargar — tu apuesta sigue activa.',
      err_components_msg: 'No pudimos cargar los componentes del juego. Revisa tu conexión e inténtalo de nuevo — tu apuesta sigue registrada.',
      err_open_title: 'No se pudo abrir el juego',
      err_open_msg: 'El juego cargó, pero la escena no apareció correctamente. Inténtalo de nuevo — tu apuesta sigue registrada.',
      err_confirm_win_msg: 'El servidor no confirmó esta victoria. Inicia una nueva partida.',
      err_session_title: 'Sesión expirada',
      err_session_msg: 'Tu sesión expiró. Inicia sesión de nuevo para seguir jugando.',
      err_bet_notfound_title: 'Apuesta no encontrada',
      err_bet_notfound_msg: 'No pudimos cargar tu apuesta. Puede pasar si se cayó la conexión o la apuesta ya finalizó.',
      err_bet_finished_title: 'Apuesta ya finalizada',
      err_bet_invalid_title: 'Apuesta inválida',
      err_bet_invalid_msg: 'El enlace de acceso al juego expiró o no es válido. Por seguridad, inicia una nueva apuesta.',
      err_confirm_win_title: 'No se pudo confirmar la ganancia',
      err_bet_finished_msg: 'Esta apuesta ya fue jugada. Vuelve al inicio para iniciar una nueva.',
      err_play_notfound_msg: 'No encontramos esa apuesta en tu cuenta. Inicia una nueva partida.',
      err_game_notfound_title: 'Juego no disponible',
      err_game_notfound_msg: 'Este juego no está disponible por ahora.',
      sc_finished_title: '🚫 Juego finalizado',
      sc_finished_msg1: 'Este juego ya finalizó.',
      sc_finished_msg2: 'Para jugar de nuevo, inicia una nueva partida.',
      sc_redirect: 'Redirigiendo en 3 segundos...',
      // ── DEMO/presell ──
      demo_withdraw: 'Retirar',
      hud_meta: String.fromCodePoint(0x1F3AF) + ' META:',
      hud_withdraw: 'Retirar ' + String.fromCodePoint(0x1F911),
      demo_couldwin_title: 'Podrías haber<br>ganado',
      demo_couldwin_praise: '<span class="gv-diamond">✦</span>¡Felicidades! Tus habilidades<span class="gv-diamond">✦</span><br>son impecables.',
      demo_couldwin_subtitle: '¡Destacaste entre los mejores que probaron la ronda gratis!',
      demo_couldwin_perk1: '<strong>¿Qué tal convertir</strong>esta oportunidad en una victoria real?<br>¡Sube el desafío y juega en serio!',
      demo_couldwin_perk2: '<strong>Regístrate, deposita</strong>y libera tus ganancias directo por pix',
      demo_couldwin_perk3: '<strong>Miles ya están ganando.</strong>¡Solo faltas tú!',
      demo_lose_banner_register: '<strong>Crea tu cuenta y gana</strong>¡3 Tablas + 2 Vidas extra para tu próxima carrera!',
      demo_lose_banner_deposit: '<strong>Deposita ahora y gana</strong>¡3 Tablas + 2 Vidas extra para tu próxima carrera!',
    },
    en: {
      loading: 'Loading',
      win_title: 'You won',
      win_praise: '<span class="gv-diamond">✦</span>Congratulations! Your skills<span class="gv-diamond">✦</span><br>are amazing.',
      win_subtitle: 'You played this match like a pro!',
      win_perk_strong: 'Want to keep',
      win_perk_rest: 'your winning streak going?',
      win_play_again: 'Play Again',
      win_withdraw: 'Withdraw my winnings',
      create_account: 'Create Account',
      lose_title: 'You were so close!',
      lose_subtitle: 'You just missed your goal. Players who try again have <strong>3x MORE CHANCE TO WIN!</strong>',
      lose_hint: 'Your next run could be the one that changes everything. <strong>Gonna let it slip?</strong>',
      lose_bonus_title: 'Exclusive Bonus',
      lose_bonus_sub: 'Deposit now and get',
      lose_perk1: '<strong>+ 3 Boards</strong> to power up your next run!',
      lose_perk2: '<strong>+ 2 Extra Lives</strong> to go even further!',
      lose_back: 'Back to Home',
      lose_deposit: 'Deposit Again',
      endbet_title: 'End Bet',
      endbet_desc: 'Are you sure you want to end this bet? You were doing so well!',
      endbet_confirm: 'Yes, End',
      endbet_cancel: 'Keep Playing',
      btn_retry: 'Try again',
      btn_back: 'Back to home',
      err_load_title: 'Couldn’t load the game',
      err_unstable_msg: 'Your connection is unstable. Try reloading — your bet is still active.',
      err_components_msg: 'We couldn’t load the game components. Check your connection and try again — your bet is still recorded.',
      err_open_title: 'Couldn’t open the game',
      err_open_msg: 'The game loaded, but the scene didn’t appear correctly. Try again — your bet is still recorded.',
      err_confirm_win_msg: 'The server didn’t confirm this win. Start a new match.',
      err_session_title: 'Session expired',
      err_session_msg: 'Your session expired. Please log in again to keep playing.',
      err_bet_notfound_title: 'Bet not found',
      err_bet_notfound_msg: 'We couldn’t load your bet. This can happen if the connection dropped or the bet was already finished.',
      err_bet_finished_title: 'Bet already finished',
      err_bet_invalid_title: 'Invalid bet',
      err_bet_invalid_msg: 'The game access link has expired or is invalid. For security, please start a new bet.',
      err_confirm_win_title: 'Couldn’t confirm the win',
      err_bet_finished_msg: 'This bet was already played. Go back home to start a new one.',
      err_play_notfound_msg: 'We couldn’t find that bet on your account. Start a new match.',
      err_game_notfound_title: 'Game unavailable',
      err_game_notfound_msg: 'This game isn’t available right now.',
      sc_finished_title: '🚫 Game Over',
      sc_finished_msg1: 'This game has already finished.',
      sc_finished_msg2: 'To play again, start a new match.',
      sc_redirect: 'Redirecting in 3 seconds...',
      // ── DEMO/presell ──
      demo_withdraw: 'Cash Out',
      hud_meta: String.fromCodePoint(0x1F3AF) + ' GOAL:',
      hud_withdraw: 'Cash Out ' + String.fromCodePoint(0x1F911),
      demo_couldwin_title: 'You could<br>have won',
      demo_couldwin_praise: '<span class="gv-diamond">✦</span>Congratulations! Your skills<span class="gv-diamond">✦</span><br>are flawless.',
      demo_couldwin_subtitle: 'You stood out among the best who tried the free round!',
      demo_couldwin_perk1: '<strong>How about turning</strong>this chance into a real win?<br>Raise the stakes and play for real!',
      demo_couldwin_perk2: '<strong>Sign up, deposit</strong>and unlock your winnings straight to pix',
      demo_couldwin_perk3: '<strong>Thousands are already profiting.</strong>You\'re the only one missing!',
      demo_lose_banner_register: '<strong>Create your account and get</strong>3 Boards + 2 Extra Lives for your next run!',
      demo_lose_banner_deposit: '<strong>Deposit now and get</strong>3 Boards + 2 Extra Lives for your next run!',
    },
  };

  function gt(key) {
    var L = DICT[LOCALE] || DICT['pt-BR'];
    if (L[key] != null) return L[key];
    if (DICT['pt-BR'][key] != null) return DICT['pt-BR'][key];
    return key;
  }

  function applyGameI18n(root) {
    var scope = root || d;
    var els = scope.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-i18n');
      if (k) els[i].textContent = gt(k);
    }
    var htmlEls = scope.querySelectorAll('[data-i18n-html]');
    for (var j = 0; j < htmlEls.length; j++) {
      var k2 = htmlEls[j].getAttribute('data-i18n-html');
      if (k2) htmlEls[j].innerHTML = gt(k2);
    }
  }

  /**
   * Corrige o idioma em RUNTIME com o valor FRESCO do clone (vindo da API de
   * config no boot do jogo). Existe porque o localStorage 'game_locale' pode
   * estar VELHO (ex.: 'en' gravado quando o site entregava EN) e ele é a 1ª
   * fonte do detectLocale — o jogador ficava preso no idioma errado mesmo com
   * o painel em pt-BR. Chamar ANTES do boot do bundle: o interceptor de lang
   * (game.html/presell) decide o arquivo NO MOMENTO do fetch.
   */
  w.__setGameLocale = function (raw) {
    var L = normalizeLocale(raw);
    if (L === LOCALE) return L;
    LOCALE = L;
    w.GAME_LOCALE = L;
    try { w.localStorage.setItem('game_locale', L); } catch (e) {}
    try { d.documentElement.setAttribute('lang', L === 'pt-BR' ? 'pt-br' : L); } catch (e) {}
    try { applyGameI18n(); } catch (e) {}
    return L;
  };

  // Expõe pro resto do bundle.
  w.GAME_LOCALE = LOCALE;
  w.GAME_CURRENCY = CURRENCY;
  w.gt = gt;
  w.gmoney = gmoney;
  w.gsymbol = gsymbol;
  w.applyGameI18n = applyGameI18n;

  try { d.documentElement.setAttribute('lang', LOCALE === 'pt-BR' ? 'pt-br' : LOCALE); } catch (e) {}

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', function () { applyGameI18n(); });
  } else {
    applyGameI18n();
  }
})(window, document);
