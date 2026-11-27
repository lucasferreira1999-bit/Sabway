/**
 * Net Subway - Main Application Controller
 * Integração completa da interface, modais funcionais, autenticação,
 * sistema de saldo, depósito PIX, saque PIX, histórico e seleção de apostas.
 */

(function() {
  'use strict';

  const state = window.NetSubwayState;

  // --- 1. Inicialização de Elementos Dinâmicos ---
  function initHeaderAndNav() {
    renderUserHeader();
    bindActionButtons();
  }

  // Renderiza o cabeçalho dinamicamente de acordo com o estado do usuário
  function renderUserHeader() {
    const user = state.getUser();
    const authContainer = document.querySelector('.header-actions, .nav-actions') || 
                          document.querySelector('header .flex.items-center.gap-2') ||
                          document.querySelector('header');

    // Seletor para os botões ENTRAR e CRIAR CONTA no topo
    const entrarBtn = Array.from(document.querySelectorAll('button, a')).find(b => b.textContent.trim().toUpperCase() === 'ENTRAR');
    const criarBtn = Array.from(document.querySelectorAll('button, a')).find(b => b.textContent.trim().toUpperCase() === 'CRIAR CONTA');

    // Remover barra de usuário anterior se existir
    const existingBar = document.getElementById('ns-user-header-bar');
    if (existingBar) existingBar.remove();

    if (user) {
      if (entrarBtn) entrarBtn.style.display = 'none';
      if (criarBtn) criarBtn.style.display = 'none';

      const userBar = document.createElement('div');
      userBar.id = 'ns-user-header-bar';
      userBar.style.cssText = 'display:flex; align-items:center; gap:10px; margin-left:auto;';
      userBar.innerHTML = `
        <div id="ns-balance-pill" onclick="window.openDepositModal()" style="display:flex; align-items:center; gap:6px; background:#0d1c11; border:1px solid #00e87a; padding:6px 12px; border-radius:20px; cursor:pointer; box-shadow:0 0 12px rgba(0,232,122,0.2);">
          <span style="font-size:12px; color:#00e87a; font-weight:700;">SALDO:</span>
          <span id="ns-header-balance-val" style="font-size:14px; color:#fff; font-weight:800; font-family:'Roboto Mono', monospace;">R$ ${user.balance.toFixed(2).replace('.', ',')}</span>
          <span style="background:#00e87a; color:#051408; font-weight:900; font-size:13px; width:18px; height:18px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; line-height:1; margin-left:2px;">+</span>
        </div>
        <button onclick="window.openWithdrawModal()" style="background:#132016; border:1px solid #233e28; color:#00e87a; font-size:12px; font-weight:700; padding:7px 12px; border-radius:10px; cursor:pointer; transition:all 0.2s;">
          SACAR
        </button>
        <div onclick="window.openProfileModal()" style="display:flex; align-items:center; gap:6px; cursor:pointer; padding:4px 8px; border-radius:10px; background:rgba(255,255,255,0.05);">
          <img src="${user.avatar || '/assets/pessoas/homens/h04.jpg'}" style="width:28px; height:28px; border-radius:50%; border:1px solid #00e87a; object-fit:cover;">
          <span style="font-size:12px; font-weight:700; color:#fff; max-width:90px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${user.name.split(' ')[0]}</span>
        </div>
      `;

      if (entrarBtn && entrarBtn.parentElement) {
        entrarBtn.parentElement.appendChild(userBar);
      } else if (authContainer) {
        authContainer.appendChild(userBar);
      }
    } else {
      if (entrarBtn) entrarBtn.style.display = 'inline-block';
      if (criarBtn) criarBtn.style.display = 'inline-block';
    }
  }

  // Atualizar saldo visual no header e outros lugares
  state.on('balance-changed', (bal) => {
    const el = document.getElementById('ns-header-balance-val');
    if (el) el.textContent = `R$ ${parseFloat(bal).toFixed(2).replace('.', ',')}`;
    const modalBal = document.getElementById('ns-bet-current-balance');
    if (modalBal) modalBal.textContent = `R$ ${parseFloat(bal).toFixed(2).replace('.', ',')}`;
    const withdrawBal = document.getElementById('ns-withdraw-avail-balance');
    if (withdrawBal) withdrawBal.textContent = `R$ ${parseFloat(bal).toFixed(2).replace('.', ',')}`;
  });

  state.on('user-changed', () => {
    renderUserHeader();
  });

  // --- 2. Live Players & Tickers ---
  let liveCount = 14631;
  const playerStats = document.querySelectorAll('.hp-stat-val');
  setInterval(() => {
    liveCount += Math.floor(Math.random() * 7) - 3;
    if (liveCount < 14200) liveCount = 14250;
    if (liveCount > 15100) liveCount = 15000;
    if (playerStats && playerStats[0]) {
      playerStats[0].textContent = liveCount.toLocaleString('pt-BR');
    }
  }, 4000);

  // --- 3. Carrossel de Banners ---
  const track = document.querySelector('.carousel-track');
  const slides = document.querySelectorAll('.carousel-slide');
  const indicators = document.querySelectorAll('.carousel-indicators .indicator');
  const prevBtn = document.querySelector('.carousel-nav.prev');
  const nextBtn = document.querySelector('.carousel-nav.next');
  let currentSlide = 0;
  const totalSlides = slides ? slides.length : 0;

  function goToSlide(index) {
    if (totalSlides === 0) return;
    currentSlide = (index + totalSlides) % totalSlides;
    if (track) {
      track.style.transform = `translateX(-${currentSlide * 100}%)`;
      track.style.transition = 'transform 0.5s ease-in-out';
    }
    indicators.forEach((ind, i) => {
      if (i === currentSlide) ind.classList.add('active');
      else ind.classList.remove('active');
    });
  }

  if (nextBtn) nextBtn.addEventListener('click', (e) => { e.preventDefault(); goToSlide(currentSlide + 1); });
  if (prevBtn) prevBtn.addEventListener('click', (e) => { e.preventDefault(); goToSlide(currentSlide - 1); });
  indicators.forEach((ind, i) => {
    ind.addEventListener('click', (e) => { e.preventDefault(); goToSlide(i); });
  });
  if (totalSlides > 1) {
    setInterval(() => goToSlide(currentSlide + 1), 4500);
  }

  // --- 4. Prova Social Flutuante (Toast) ---
  const winners = [
    { name: 'Antonio D.', loc: 'Recife, PE', val: 'R$ 1.309,71', img: '/assets/pessoas/homens/h04.jpg' },
    { name: 'Juliana M.', loc: 'Campinas, SP', val: 'R$ 845,00', img: '/assets/pessoas/mulheres/m01.jpg' },
    { name: 'Lucas P.', loc: 'Rio de Janeiro, RJ', val: 'R$ 530,00', img: '/assets/pessoas/homens/h02.webp' },
    { name: 'Camila F.', loc: 'Curitiba, PR', val: 'R$ 1.120,50', img: '/assets/pessoas/mulheres/m04.jpg' },
    { name: 'Rodrigo S.', loc: 'Fortaleza, CE', val: 'R$ 750,00', img: '/assets/pessoas/homens/h05.jpeg' },
    { name: 'Beatriz L.', loc: 'Belo Horizonte, MG', val: 'R$ 960,25', img: '/assets/pessoas/mulheres/m05.jpg' },
    { name: 'Gabriel K.', loc: 'Salvador, BA', val: 'R$ 2.450,00', img: '/assets/pessoas/homens/h09.jpg' }
  ];

  let toastIdx = 0;
  const spToast = document.querySelector('.sp-container');
  if (spToast) {
    setInterval(() => {
      spToast.style.opacity = '0';
      spToast.style.transform = 'translateY(15px)';
      spToast.style.transition = 'all 0.4s ease';

      setTimeout(() => {
        toastIdx = (toastIdx + 1) % winners.length;
        const w = winners[toastIdx];

        const img = spToast.querySelector('.sp-avatar-img');
        if (img) img.src = w.img;
        const name = spToast.querySelector('.sp-nome');
        if (name) name.textContent = w.name;
        const loc = spToast.querySelector('.sp-local');
        if (loc) loc.textContent = `${w.loc} • agora mesmo`;
        const val = spToast.querySelector('.sp-valor-text');
        if (val) val.textContent = `+${w.val}`;

        spToast.style.opacity = '1';
        spToast.style.transform = 'translateY(0)';
      }, 500);
    }, 7000);
  }

  // --- 5. FAQ Accordion Toggle ---
  const faqItems = document.querySelectorAll('.hp-faq-item');
  const faqAnswers = [
    "A Net Subway é a principal plataforma de jogos rápidos com saques reais via PIX. Você joga Subway Surfers, desvia dos obstáculos e trens, coleta moedas pelo caminho que valem saldo real e saca imediatamente via PIX!",
    "Basta acumular o valor mínimo na sua conta de jogo e clicar em 'Sacar'. Você informa sua chave PIX (CPF, telefone, e-mail ou aleatória) e o dinheiro é transferido de forma instantânea em segundos.",
    "O depósito mínimo na Net Subway é de apenas R$ 20,00. Na sua primeira recarga, você ganha 100% de bônus automático para jogar com o dobro de saldo!",
    "Totalmente seguro! Nossa plataforma utiliza criptografia militar SSL 256 bits, garantindo total privacidade dos seus dados e segurança em todos os pagamentos e saques via PIX."
  ];

  faqItems.forEach((item, index) => {
    const question = item.querySelector('.hp-faq-question');
    let answerDiv = item.querySelector('.hp-faq-answer');
    if (!answerDiv) {
      answerDiv = document.createElement('div');
      answerDiv.className = 'hp-faq-answer';
      answerDiv.style.display = 'none';
      answerDiv.style.padding = '12px 16px 16px';
      answerDiv.style.color = '#a0aec0';
      answerDiv.style.fontSize = '14px';
      answerDiv.style.lineHeight = '1.6';
      answerDiv.style.borderTop = '1px solid rgba(255,255,255,0.05)';
      answerDiv.textContent = faqAnswers[index] || faqAnswers[0];
      item.appendChild(answerDiv);
    }
    if (question) {
      question.style.cursor = 'pointer';
      question.addEventListener('click', () => {
        const isOpen = answerDiv.style.display === 'block';
        faqItems.forEach(i => {
          const a = i.querySelector('.hp-faq-answer');
          if (a) a.style.display = 'none';
          const toggle = i.querySelector('.hp-faq-toggle svg');
          if (toggle) toggle.style.transform = 'rotate(0deg)';
        });
        if (!isOpen) {
          answerDiv.style.display = 'block';
          const toggle = question.querySelector('.hp-faq-toggle svg');
          if (toggle) toggle.style.transform = 'rotate(90deg)';
        }
      });
    }
  });

  // --- 6. Interações e Modais Funcionais do Sistema ---

  function createModalsDom() {
    const existing = document.getElementById('ns-modals-system');
    if (existing) existing.remove();

    const container = document.createElement('div');
    container.id = 'ns-modals-system';
    container.innerHTML = `
      <div id="ns-modal-overlay" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.85); backdrop-filter:blur(6px); z-index:999999; justify-content:center; align-items:center; padding:16px;">

        <!-- 1. Modal INICIAR PARTIDA / APOSTA -->
        <div id="ns-modal-bet" class="ns-modal-card" style="display:none; max-width:440px;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:18px;">
            <div style="display:inline-block; background:rgba(0,232,122,0.15); border:1px solid #00e87a; color:#00e87a; font-size:11px; font-weight:800; padding:4px 12px; border-radius:20px; margin-bottom:8px;">
              ⚡ SAQUE NA HORA
            </div>
            <h2 style="font-size:24px; font-weight:900; color:#fff; margin:0; text-transform:uppercase;">INICIAR PARTIDA</h2>
            <p style="font-size:13px; color:#9ca3af; margin:4px 0 0;">Aposte, corra e resgate quando quiser — o dinheiro é real!</p>
          </div>

          <div style="background:#09120b; border:1px solid #1a2f1e; border-radius:12px; padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:13px; color:#9ca3af; font-weight:600;">Seu Saldo Disponível:</span>
            <span id="ns-bet-current-balance" style="font-size:16px; font-weight:900; color:#00e87a; font-family:'Roboto Mono', monospace;">R$ 0,00</span>
          </div>

          <div style="margin-bottom:16px;">
            <label style="display:block; font-size:12px; font-weight:700; color:#d1d5db; margin-bottom:8px; text-transform:uppercase;">VALOR DE ENTRADA</label>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:12px;">
              <button type="button" class="ns-bet-preset-btn" onclick="window.selectBetPreset(5)">R$ 5</button>
              <button type="button" class="ns-bet-preset-btn" onclick="window.selectBetPreset(10)">R$ 10</button>
              <button type="button" class="ns-bet-preset-btn" onclick="window.selectBetPreset(20)">R$ 20</button>
              <button type="button" class="ns-bet-preset-btn ns-bet-active" onclick="window.selectBetPreset(30)">R$ 30 ⭐</button>
              <button type="button" class="ns-bet-preset-btn" onclick="window.selectBetPreset(50)">R$ 50</button>
              <button type="button" class="ns-bet-preset-btn" onclick="window.selectBetPreset(100)">R$ 100</button>
            </div>
            <input type="number" id="ns-bet-input" value="30" min="1" max="1000" class="ns-input" oninput="window.updateBetCalculation()" placeholder="Ou digite o valor">
          </div>

          <!-- Previsão de Ganho -->
          <div style="background:linear-gradient(135deg, rgba(0,232,122,0.1), rgba(232,168,23,0.1)); border:1px solid rgba(0,232,122,0.3); border-radius:12px; padding:14px; text-align:center; margin-bottom:20px;">
            <div style="font-size:12px; color:#9ca3af; font-weight:600;">ALCANCE A META DA CORRIDA E GANHE:</div>
            <div id="ns-bet-potential-win" style="font-size:26px; font-weight:900; color:#00e87a; font-family:'Roboto Mono', monospace; margin:4px 0;">R$ 45,00</div>
            <div style="font-size:11px; color:#e8a817; font-weight:700;">Multiplicador 1.5x • Cada moeda soma R$ 1,75</div>
          </div>

          <div id="ns-bet-error-msg" style="display:none; color:#ef4444; font-size:12px; font-weight:700; text-align:center; margin-bottom:12px;"></div>

          <button id="ns-btn-start-run" onclick="window.confirmStartRun()" class="ns-btn-submit" style="font-size:17px; padding:16px;">
            🏃‍♂️ CORRER AGORA!
          </button>
          
          <button onclick="window.startDemoRun()" style="width:100%; background:none; border:none; color:#9ca3af; font-size:13px; font-weight:600; padding:10px; cursor:pointer; margin-top:8px;">
            Ou testar rodada grátis sem apostar
          </button>
        </div>

        <!-- 2. Modal DEPÓSITO PIX -->
        <div id="ns-modal-deposit" class="ns-modal-card" style="display:none; max-width:440px;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:16px;">
            <h2 style="font-size:22px; font-weight:900; color:#fff; margin:0;">DEPÓSITO VIA PIX</h2>
            <p style="font-size:13px; color:#9ca3af; margin:4px 0 0;">Crédito instantâneo com aprovação em segundos</p>
          </div>

          <div style="margin-bottom:14px;">
            <label style="display:block; font-size:12px; font-weight:700; color:#d1d5db; margin-bottom:8px;">ESCOLHA O VALOR DO DEPÓSITO:</label>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
              <button type="button" class="ns-dep-preset-btn" onclick="window.selectDepositPreset(25)">R$ 25</button>
              <button type="button" class="ns-dep-preset-btn" onclick="window.selectDepositPreset(30)">R$ 30</button>
              <button type="button" class="ns-dep-preset-btn ns-dep-active" onclick="window.selectDepositPreset(50)">R$ 50 ⭐</button>
              <button type="button" class="ns-dep-preset-btn" onclick="window.selectDepositPreset(100)">R$ 100</button>
              <button type="button" class="ns-dep-preset-btn" onclick="window.selectDepositPreset(200)">R$ 200</button>
              <button type="button" class="ns-dep-preset-btn" onclick="window.selectDepositPreset(500)">R$ 500</button>
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <label style="display:block; font-size:12px; font-weight:600; color:#d1d5db; margin-bottom:6px;">Ou digite outro valor (mínimo R$ 20)</label>
            <input type="number" id="ns-deposit-val-input" value="50" min="20" class="ns-input">
          </div>

          <button onclick="window.handleGeneratePix()" class="ns-btn-submit" style="padding:14px;">
            GERAR PAGAMENTO PIX
          </button>

          <!-- Área do QR Code gerado -->
          <div id="ns-deposit-pix-result" style="display:none; margin-top:16px; background:#0b140d; border:1px solid #1a2f1e; border-radius:12px; padding:16px; text-align:center;">
            <div style="color:#00e87a; font-weight:800; font-size:13px; margin-bottom:10px;">
              ✔ PIX GERADO! PAGUE PARA LIBERAR O SALDO
            </div>
            <div style="background:#fff; padding:10px; border-radius:8px; display:inline-block;">
              <img id="ns-pix-qr-img" src="" style="width:160px; height:160px; display:block;">
            </div>
            <div style="margin-top:12px;">
              <input type="text" id="ns-pix-copy-input" readonly class="ns-input" style="font-size:11px; text-align:center; padding:8px;">
              <button onclick="window.copyPixCode()" style="margin-top:8px; width:100%; background:#10b981; color:#fff; font-weight:800; border:none; border-radius:8px; padding:10px; cursor:pointer;">
                📋 COPIAR CÓDIGO PIX COPIA E COLA
              </button>
            </div>

            <!-- Botão de Simulação Instantânea para Teste -->
            <button onclick="window.simulatePixPaid()" style="margin-top:12px; width:100%; background:linear-gradient(135deg, #00e87a, #00c868); color:#051408; font-weight:900; border:none; border-radius:8px; padding:12px; cursor:pointer; font-size:13px;">
              ⚡ APROVAR PAGAMENTO IMEDIATAMENTE (TESTE)
            </button>
            <div style="font-size:11px; color:#9ca3af; margin-top:6px;">Simule o pagamento para testar com saldo real na hora.</div>
          </div>
        </div>

        <!-- 3. Modal SAQUE PIX -->
        <div id="ns-modal-withdraw" class="ns-modal-card" style="display:none; max-width:440px;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:16px;">
            <h2 style="font-size:22px; font-weight:900; color:#fff; margin:0;">SAQUE RÁPIDO VIA PIX</h2>
            <p style="font-size:13px; color:#9ca3af; margin:4px 0 0;">Transferência instantânea direto na sua conta bancária</p>
          </div>

          <div style="background:#09120b; border:1px solid #1a2f1e; border-radius:12px; padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:13px; color:#9ca3af; font-weight:600;">Saldo Disponível para Saque:</span>
            <span id="ns-withdraw-avail-balance" style="font-size:17px; font-weight:900; color:#00e87a; font-family:'Roboto Mono', monospace;">R$ 0,00</span>
          </div>

          <div style="margin-bottom:14px;">
            <label style="display:block; font-size:12px; font-weight:700; color:#d1d5db; margin-bottom:6px;">TIPO DE CHAVE PIX</label>
            <select id="ns-withdraw-key-type" class="ns-input" style="cursor:pointer;">
              <option value="CPF">CPF</option>
              <option value="Celular">Celular / WhatsApp</option>
              <option value="E-mail">E-mail</option>
              <option value="Chave Aleatória">Chave Aleatória (EVP)</option>
            </select>
          </div>

          <div style="margin-bottom:14px;">
            <label style="display:block; font-size:12px; font-weight:700; color:#d1d5db; margin-bottom:6px;">SUA CHAVE PIX</label>
            <input type="text" id="ns-withdraw-key-val" placeholder="Digite sua chave PIX aqui" class="ns-input">
          </div>

          <div style="margin-bottom:18px;">
            <label style="display:block; font-size:12px; font-weight:700; color:#d1d5db; margin-bottom:6px;">VALOR DO SAQUE (MÍNIMO R$ 20)</label>
            <input type="number" id="ns-withdraw-amount" value="30" min="20" class="ns-input">
          </div>

          <div id="ns-withdraw-error-msg" style="display:none; color:#ef4444; font-size:12px; font-weight:700; text-align:center; margin-bottom:12px;"></div>

          <button onclick="window.handleWithdrawSubmit()" class="ns-btn-submit" style="padding:14px;">
            SOLICITAR SAQUE IMEDIATO
          </button>

          <!-- Animação de processamento bancário -->
          <div id="ns-withdraw-processing" style="display:none; text-align:center; margin-top:16px; padding:16px; background:#0c180e; border:1px solid #1a2f1e; border-radius:12px;">
            <div class="ns-spinner" style="margin:0 auto 10px;"></div>
            <div id="ns-withdraw-step-text" style="font-size:13px; color:#00e87a; font-weight:700;">Conectando ao Banco Central...</div>
          </div>
        </div>

        <!-- 4. Modal HISTÓRICO DE TRANSAÇÕES E JOGOS -->
        <div id="ns-modal-history" class="ns-modal-card" style="display:none; max-width:480px; max-height:85vh; display:flex; flex-direction:column;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:14px;">
            <h2 style="font-size:22px; font-weight:900; color:#fff; margin:0;">HISTÓRICO DA CONTA</h2>
            <p style="font-size:13px; color:#9ca3af; margin:4px 0 0;">Partidas, vitórias, depósitos e saques</p>
          </div>
          <div id="ns-history-list" style="overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:8px; padding-right:4px;">
            <!-- Itens de histórico gerados dinamicamente -->
          </div>
        </div>

        <!-- 5. Modal PERFIL / CONTA -->
        <div id="ns-modal-profile" class="ns-modal-card" style="display:none; max-width:420px;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:18px;">
            <img id="ns-prof-avatar" src="/assets/pessoas/homens/h04.jpg" style="width:70px; height:70px; border-radius:50%; border:2px solid #00e87a; margin:0 auto 10px; object-fit:cover;">
            <h2 id="ns-prof-name" style="font-size:20px; font-weight:800; color:#fff; margin:0;">Jogador VIP</h2>
            <span style="display:inline-block; background:rgba(0,232,122,0.15); border:1px solid #00e87a; color:#00e87a; font-size:11px; font-weight:700; padding:2px 10px; border-radius:12px; margin-top:4px;">STATUS: CONTA VERIFICADA</span>
          </div>

          <div style="background:#09120b; border:1px solid #1a2f1e; border-radius:12px; padding:14px; margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span style="font-size:12px; color:#9ca3af;">Saldo em Conta:</span>
              <strong id="ns-prof-bal" style="color:#00e87a; font-size:14px;">R$ 0,00</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span style="font-size:12px; color:#9ca3af;">E-mail:</span>
              <strong id="ns-prof-email" style="color:#fff; font-size:12px;">-</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="font-size:12px; color:#9ca3af;">CPF:</span>
              <strong id="ns-prof-cpf" style="color:#fff; font-size:12px;">-</strong>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px;">
            <button onclick="window.openDepositModal()" class="ns-btn-submit" style="padding:10px; font-size:13px;">+ DEPOSITAR</button>
            <button onclick="window.openWithdrawModal()" style="background:#132016; border:1px solid #233e28; color:#00e87a; font-size:13px; font-weight:800; border-radius:10px; cursor:pointer;">SACAR PIX</button>
          </div>

          <button onclick="window.openHistoryModal()" style="width:100%; background:#18241b; border:1px solid #283e2e; color:#fff; font-weight:700; padding:10px; border-radius:8px; cursor:pointer; margin-bottom:8px;">
            📜 Ver Histórico Completo
          </button>

          <button onclick="window.handleLogout()" style="width:100%; background:none; border:none; color:#ef4444; font-size:13px; font-weight:700; padding:8px; cursor:pointer;">
            Sair da Conta (Logout)
          </button>
        </div>

        <!-- 6. Modal LOGIN -->
        <div id="ns-modal-login" class="ns-modal-card" style="display:none; max-width:400px;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:20px;">
            <img src="/assets/platform/logo.png" style="max-height:55px; margin:0 auto 10px;">
            <h2 style="font-size:22px; font-weight:800; color:#fff; margin:0;">Acessar Conta</h2>
            <p style="font-size:13px; color:#9ca3af; margin-top:4px;">Entre para jogar e gerenciar seus lucros</p>
          </div>
          <div id="ns-login-error-msg" style="display:none; color:#ef4444; background:rgba(239,68,68,0.1); border:1px solid #ef4444; border-radius:8px; padding:10px; font-size:12px; font-weight:700; text-align:center; margin-bottom:14px;"></div>
          <form onsubmit="window.submitLogin(event)">
            <div style="margin-bottom:12px;">
              <label style="display:block; font-size:12px; font-weight:600; color:#d1d5db; margin-bottom:6px;">E-mail ou CPF</label>
              <input type="text" id="ns-login-user" required placeholder="seu@email.com" class="ns-input">
            </div>
            <div style="margin-bottom:18px;">
              <label style="display:block; font-size:12px; font-weight:600; color:#d1d5db; margin-bottom:6px;">Senha</label>
              <input type="password" id="ns-login-pass" required placeholder="••••••••" class="ns-input">
            </div>
            <button type="submit" class="ns-btn-submit">ENTRAR</button>
          </form>
          <div style="text-align:center; margin-top:14px; font-size:13px; color:#9ca3af;">
            Não tem uma conta? <a href="#" onclick="window.openRegisterModal(event)" style="color:#00e87a; font-weight:700; text-decoration:none;">Cadastre-se</a>
          </div>
        </div>

        <!-- 7. Modal CADASTRO -->
        <div id="ns-modal-register" class="ns-modal-card" style="display:none; max-width:420px;">
          <button class="ns-modal-close" onclick="window.closeNsModal()">&times;</button>
          <div style="text-align:center; margin-bottom:16px;">
            <img src="/assets/platform/logo.png" style="max-height:50px; margin:0 auto 8px;">
            <h2 style="font-size:22px; font-weight:800; color:#fff; margin:0;">Criar Conta do Jogo</h2>
            <div style="display:inline-block; background:rgba(0,232,122,0.15); border:1px solid #00e87a; color:#00e87a; font-size:11px; font-weight:800; padding:3px 10px; border-radius:20px; margin-top:6px;">
              🎁 GANHE R$ 50,00 DE BÔNUS AO CADASTRAR
            </div>
          </div>
          <div id="ns-reg-error-msg" style="display:none; color:#ef4444; background:rgba(239,68,68,0.1); border:1px solid #ef4444; border-radius:8px; padding:10px; font-size:12px; font-weight:700; text-align:center; margin-bottom:14px;"></div>
          <form onsubmit="window.submitRegister(event)">
            <div style="margin-bottom:10px;">
              <label style="display:block; font-size:11px; font-weight:600; color:#d1d5db; margin-bottom:4px;">Nome Completo</label>
              <input type="text" id="ns-reg-name" required placeholder="Seu nome" class="ns-input">
            </div>
            <div style="margin-bottom:10px;">
              <label style="display:block; font-size:11px; font-weight:600; color:#d1d5db; margin-bottom:4px;">E-mail</label>
              <input type="email" id="ns-reg-email" required placeholder="seu@email.com" class="ns-input">
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
              <div>
                <label style="display:block; font-size:11px; font-weight:600; color:#d1d5db; margin-bottom:4px;">CPF</label>
                <input type="text" id="ns-reg-cpf" required placeholder="000.000.000-00" class="ns-input">
              </div>
              <div>
                <label style="display:block; font-size:11px; font-weight:600; color:#d1d5db; margin-bottom:4px;">WhatsApp</label>
                <input type="text" id="ns-reg-phone" required placeholder="(11) 99999-9999" class="ns-input">
              </div>
            </div>
            <div style="margin-bottom:16px;">
              <label style="display:block; font-size:11px; font-weight:600; color:#d1d5db; margin-bottom:4px;">Senha de Acesso</label>
              <input type="password" id="ns-reg-pass" required placeholder="Crie sua senha" class="ns-input">
            </div>
            <button type="submit" class="ns-btn-submit">CRIAR CONTA E COMEÇAR</button>
          </form>
          <div style="text-align:center; margin-top:14px; font-size:13px; color:#9ca3af;">
            Já possui conta? <a href="#" onclick="window.openLoginModal(event)" style="color:#00e87a; font-weight:700; text-decoration:none;">Fazer login</a>
          </div>
        </div>

      </div>
    `;
    document.body.appendChild(container);
    injectModalStyles();
  }

  function injectModalStyles() {
    const styleId = 'ns-modals-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .ns-modal-card {
        background: #101912;
        border: 1px solid rgba(0, 232, 122, 0.3);
        border-radius: 20px;
        padding: 24px;
        width: 100%;
        box-shadow: 0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(0,232,122,0.15);
        position: relative;
        animation: nsPopIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        font-family: 'Poppins', sans-serif;
        box-sizing: border-box;
      }
      @keyframes nsPopIn {
        from { opacity: 0; transform: scale(0.92); }
        to { opacity: 1; transform: scale(1); }
      }
      .ns-modal-close {
        position: absolute;
        top: 14px;
        right: 16px;
        background: none;
        border: none;
        color: #9ca3af;
        font-size: 26px;
        cursor: pointer;
        line-height: 1;
        transition: color 0.2s;
      }
      .ns-modal-close:hover { color: #fff; }
      .ns-input {
        width: 100%;
        background: #09120b;
        border: 1px solid #1c3021;
        border-radius: 10px;
        color: #fff;
        padding: 12px 14px;
        font-size: 14px;
        box-sizing: border-box;
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
        font-family: 'Poppins', sans-serif;
      }
      .ns-input:focus {
        border-color: #00e87a;
        box-shadow: 0 0 10px rgba(0,232,122,0.25);
      }
      .ns-btn-submit {
        width: 100%;
        background: linear-gradient(135deg, #00e87a, #00c868);
        color: #051408;
        font-weight: 800;
        font-size: 15px;
        border: none;
        border-radius: 12px;
        padding: 14px;
        cursor: pointer;
        box-shadow: 0 4px 18px rgba(0,232,122,0.35);
        transition: all 0.2s;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .ns-btn-submit:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 24px rgba(0,232,122,0.55);
      }
      .ns-bet-preset-btn, .ns-dep-preset-btn {
        background: #142217;
        border: 1px solid #233e28;
        color: #fff;
        font-size: 13px;
        font-weight: 700;
        padding: 10px 4px;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s;
      }
      .ns-bet-preset-btn:hover, .ns-bet-preset-btn.ns-bet-active,
      .ns-dep-preset-btn:hover, .ns-dep-preset-btn.ns-dep-active {
        background: rgba(0,232,122,0.22);
        border-color: #00e87a;
        color: #00e87a;
      }
      .ns-spinner {
        width: 32px;
        height: 32px;
        border: 3px solid rgba(0,232,122,0.2);
        border-top-color: #00e87a;
        border-radius: 50%;
        animation: nsSpin 0.8s linear infinite;
      }
      @keyframes nsSpin { to { transform: rotate(360deg); } }
      .ns-tx-item {
        background: #09120b;
        border: 1px solid #1a2f1e;
        border-radius: 10px;
        padding: 10px 14px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    `;
    document.head.appendChild(style);
  }

  // --- 7. Funções Globais de Controle de Modais ---

  window.closeNsModal = function() {
    const overlay = document.getElementById('ns-modal-overlay');
    if (overlay) overlay.style.display = 'none';
  };

  function hideAllModals() {
    const ids = ['ns-modal-bet', 'ns-modal-deposit', 'ns-modal-withdraw', 'ns-modal-history', 'ns-modal-profile', 'ns-modal-login', 'ns-modal-register'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
  }

  window.openBetModal = function() {
    const user = state.getUser();
    if (!user) {
      window.openRegisterModal();
      return;
    }
    hideAllModals();
    const overlay = document.getElementById('ns-modal-overlay');
    const modal = document.getElementById('ns-modal-bet');
    
    // Atualizar saldo e cálculo
    document.getElementById('ns-bet-current-balance').textContent = `R$ ${user.balance.toFixed(2).replace('.', ',')}`;
    window.updateBetCalculation();
    document.getElementById('ns-bet-error-msg').style.display = 'none';

    overlay.style.display = 'flex';
    modal.style.display = 'block';
  };

  window.selectBetPreset = function(val) {
    document.querySelectorAll('.ns-bet-preset-btn').forEach(b => b.classList.remove('ns-bet-active'));
    if (event && event.target) event.target.classList.add('ns-bet-active');
    document.getElementById('ns-bet-input').value = val;
    window.updateBetCalculation();
  };

  window.updateBetCalculation = function() {
    const val = parseFloat(document.getElementById('ns-bet-input').value) || 0;
    const potential = (val * 1.5).toFixed(2).replace('.', ',');
    const potEl = document.getElementById('ns-bet-potential-win');
    if (potEl) potEl.textContent = `R$ ${potential}`;
  };

  window.confirmStartRun = async function() {
    const val = parseFloat(document.getElementById('ns-bet-input').value) || 0;
    const btn = document.getElementById('ns-btn-start-run');
    if (btn) btn.textContent = 'Iniciando partida...';

    const res = await state.startMatch(val);
    if (!res.success) {
      if (btn) btn.textContent = '🏃‍♂️ CORRER AGORA!';
      const err = document.getElementById('ns-bet-error-msg');
      err.textContent = res.error;
      err.style.display = 'block';
      if (res.error.includes('Saldo')) {
        setTimeout(() => window.openDepositModal(), 1200);
      }
      return;
    }

    // Aposta aceita com sucesso! Redirecionar para o jogo
    window.closeNsModal();
    window.location.href = '/presell/subway/index.html';
  };

  window.startDemoRun = function() {
    window.closeNsModal();
    window.location.href = '/presell/subway/index.html';
  };

  window.openDepositModal = function() {
    hideAllModals();
    const overlay = document.getElementById('ns-modal-overlay');
    const modal = document.getElementById('ns-modal-deposit');
    document.getElementById('ns-deposit-pix-result').style.display = 'none';
    overlay.style.display = 'flex';
    modal.style.display = 'block';
  };

  window.selectDepositPreset = function(val) {
    document.querySelectorAll('.ns-dep-preset-btn').forEach(b => b.classList.remove('ns-dep-active'));
    if (event && event.target) event.target.classList.add('ns-dep-active');
    document.getElementById('ns-deposit-val-input').value = val;
  };

  window.handleGeneratePix = function() {
    const amt = parseFloat(document.getElementById('ns-deposit-val-input').value) || 0;
    const res = state.createDeposit(amt);
    if (!res.success) {
      alert(res.error);
      return;
    }

    document.getElementById('ns-pix-qr-img').src = res.qrCodeUrl;
    document.getElementById('ns-pix-copy-input').value = res.pixCode;
    document.getElementById('ns-deposit-pix-result').style.display = 'block';
  };

  window.copyPixCode = function() {
    const input = document.getElementById('ns-pix-copy-input');
    input.select();
    navigator.clipboard.writeText(input.value);
    alert('Código PIX Copia e Cola copiado para a área de transferência!');
  };

  window.simulatePixPaid = async function() {
    const amt = parseFloat(document.getElementById('ns-deposit-val-input').value) || 50;
    const res = await state.confirmDeposit(amt);
    window.closeNsModal();
    alert(`🎉 Depósito PIX de R$ ${amt.toFixed(2).replace('.', ',')} Aprovado no Banco de Dados!\nSeu novo saldo é R$ ${parseFloat(res.newBalance).toFixed(2).replace('.', ',')}.`);
  };

  window.openWithdrawModal = function() {
    const user = state.getUser();
    if (!user) {
      window.openRegisterModal();
      return;
    }
    hideAllModals();
    const overlay = document.getElementById('ns-modal-overlay');
    const modal = document.getElementById('ns-modal-withdraw');

    document.getElementById('ns-withdraw-avail-balance').textContent = `R$ ${parseFloat(user.balance).toFixed(2).replace('.', ',')}`;
    document.getElementById('ns-withdraw-key-val').value = user.cpf || '';
    document.getElementById('ns-withdraw-error-msg').style.display = 'none';
    document.getElementById('ns-withdraw-processing').style.display = 'none';

    overlay.style.display = 'flex';
    modal.style.display = 'block';
  };

  window.handleWithdrawSubmit = function() {
    const amt = parseFloat(document.getElementById('ns-withdraw-amount').value) || 0;
    const key = document.getElementById('ns-withdraw-key-val').value.trim();
    const type = document.getElementById('ns-withdraw-key-type').value;

    if (!key) {
      const err = document.getElementById('ns-withdraw-error-msg');
      err.textContent = 'Informe sua chave PIX para receber a transferência.';
      err.style.display = 'block';
      return;
    }

    const curBal = state.getBalance();
    if (amt > curBal) {
      const err = document.getElementById('ns-withdraw-error-msg');
      err.textContent = `Saldo insuficiente para saque. Disponível: R$ ${curBal.toFixed(2).replace('.', ',')}`;
      err.style.display = 'block';
      return;
    }

    // Animação de processamento bancário realista
    const proc = document.getElementById('ns-withdraw-processing');
    const step = document.getElementById('ns-withdraw-step-text');
    proc.style.display = 'block';

    setTimeout(() => {
      step.textContent = 'Autenticando transação no Banco Central do Brasil...';
    }, 900);

    setTimeout(() => {
      step.textContent = 'Enviando TED PIX instantâneo para ' + key + '...';
    }, 1900);

    setTimeout(async () => {
      const res = await state.requestWithdraw(amt, key, type);
      proc.style.display = 'none';
      window.closeNsModal();
      if (res.success) {
        alert(`✅ SAQUE CONCLUÍDO!\n\nR$ ${amt.toFixed(2).replace('.', ',')} enviado com sucesso via PIX para sua conta!\nProtocolo: ${res.protocol}\nSaldo restante: R$ ${parseFloat(res.newBalance).toFixed(2).replace('.', ',')}`);
      } else {
        alert(res.error || 'Erro ao processar saque.');
      }
    }, 2800);
  };

  window.openHistoryModal = async function() {
    hideAllModals();
    const overlay = document.getElementById('ns-modal-overlay');
    const modal = document.getElementById('ns-modal-history');
    const list = document.getElementById('ns-history-list');

    await state.syncTransactions();

    const txs = state.getTransactions();
    if (txs.length === 0) {
      list.innerHTML = `<div style="text-align:center; padding:30px 10px; color:#9ca3af; font-size:13px;">Nenhuma movimentação registrada ainda.</div>`;
    } else {
      list.innerHTML = txs.map(t => {
        const isPos = t.type === 'deposit' || t.type === 'win' || t.type === 'bonus';
        const color = isPos ? '#00e87a' : '#ef4444';
        const sign = isPos ? '+' : '-';
        const dateStr = new Date(t.date).toLocaleDateString('pt-BR', { hour:'2-digit', minute:'2-digit' });
        return `
          <div class="ns-tx-item">
            <div>
              <div style="font-weight:700; font-size:13px; color:#fff;">${t.title}</div>
              <div style="font-size:11px; color:#9ca3af;">${dateStr} • ${t.details || 'Concluído'}</div>
            </div>
            <div style="font-size:15px; font-weight:800; color:${color}; font-family:'Roboto Mono', monospace;">
              ${sign}R$ ${parseFloat(t.amount).toFixed(2).replace('.', ',')}
            </div>
          </div>
        `;
      }).join('');
    }

    overlay.style.display = 'flex';
    modal.style.display = 'flex';
  };

  window.openProfileModal = function() {
    const user = state.getUser();
    if (!user) {
      window.openLoginModal();
      return;
    }
    hideAllModals();
    const overlay = document.getElementById('ns-modal-overlay');
    const modal = document.getElementById('ns-modal-profile');

    document.getElementById('ns-prof-name').textContent = user.name;
    document.getElementById('ns-prof-email').textContent = user.email;
    document.getElementById('ns-prof-cpf').textContent = user.cpf;
    document.getElementById('ns-prof-bal').textContent = `R$ ${parseFloat(user.balance).toFixed(2).replace('.', ',')}`;

    overlay.style.display = 'flex';
    modal.style.display = 'block';
  };

  window.openLoginModal = function(e) {
    if (e) e.preventDefault();
    hideAllModals();
    const errEl = document.getElementById('ns-login-error-msg');
    if (errEl) errEl.style.display = 'none';
    const overlay = document.getElementById('ns-modal-overlay');
    document.getElementById('ns-modal-login').style.display = 'block';
    overlay.style.display = 'flex';
  };

  window.openRegisterModal = function(e) {
    if (e) e.preventDefault();
    hideAllModals();
    const errEl = document.getElementById('ns-reg-error-msg');
    if (errEl) errEl.style.display = 'none';
    const overlay = document.getElementById('ns-modal-overlay');
    document.getElementById('ns-modal-register').style.display = 'block';
    overlay.style.display = 'flex';
  };

  window.submitLogin = async function(e) {
    e.preventDefault();
    const u = document.getElementById('ns-login-user').value.trim();
    const p = document.getElementById('ns-login-pass').value;
    const errEl = document.getElementById('ns-login-error-msg');
    if (errEl) errEl.style.display = 'none';

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Entrando...'; }

    const res = await state.login(u, p);
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }

    if (res.success) {
      window.closeNsModal();
      alert(`Bem-vindo(a) de volta, ${res.user.name.split(' ')[0]}!\nSeu saldo atual é R$ ${parseFloat(res.user.balance).toFixed(2).replace('.', ',')}.`);
    } else {
      if (errEl) {
        errEl.textContent = res.error || 'Credenciais inválidas.';
        errEl.style.display = 'block';
      } else {
        alert(res.error || 'Credenciais inválidas.');
      }
    }
  };

  window.submitRegister = async function(e) {
    e.preventDefault();
    const name = document.getElementById('ns-reg-name').value.trim();
    const email = document.getElementById('ns-reg-email').value.trim();
    const cpf = document.getElementById('ns-reg-cpf').value.trim();
    const phone = document.getElementById('ns-reg-phone').value.trim();
    const pass = document.getElementById('ns-reg-pass').value;
    const errEl = document.getElementById('ns-reg-error-msg');
    if (errEl) errEl.style.display = 'none';

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Criando sua conta...'; }

    const res = await state.register(name, email, cpf, phone, pass);
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origText; }

    if (res.success) {
      window.closeNsModal();
      alert(`🎉 Conta registrada com sucesso no Banco de Dados!\n\nBem-vindo(a), ${res.user.name.split(' ')[0]}!\nVocê recebeu R$ ${parseFloat(res.user.balance).toFixed(2).replace('.', ',')} de saldo bônus para começar a lucrar!`);
      // Abre o modal de início de partida com o saldo bônus disponível
      if (typeof window.openBetModal === 'function') {
        window.openBetModal();
      }
    } else {
      if (errEl) {
        errEl.textContent = res.error || 'Erro ao realizar cadastro.';
        errEl.style.display = 'block';
      } else {
        alert(res.error || 'Erro ao realizar cadastro.');
      }
    }
  };

  window.handleLogout = async function() {
    await state.logout();
    window.closeNsModal();
    alert('Você saiu da sua conta.');
  };

  // Manipulador do botão "JOGAR AGORA" -> Direciona diretamente para a criação de conta
  window.handlePlayNowClick = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    window.openRegisterModal(e);
  };

  // --- 8. Vinculação de Botões Globais ---
  function bindActionButtons() {
    // Todos os botões "JOGAR AGORA" direcionam para a criação da conta
    const playBtns = document.querySelectorAll('.hp-showcase-btn--play, .promo-button, a[href*="jogar"], .hp-badge');
    playBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.openRegisterModal(e);
      });
    });

    // "TESTAR GRÁTIS" abre a corrida demo
    const testBtns = document.querySelectorAll('.hp-showcase-btn--test');
    testBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.startDemoRun();
      });
    });

    // Barra de navegação inferior
    const bottomNavItems = document.querySelectorAll('.app-bottom-nav button, .bottom-nav button, .bottom-nav a, nav button, nav a');
    bottomNavItems.forEach(item => {
      const txt = item.textContent.trim().toUpperCase();
      if (txt.includes('DEPOSITAR')) {
        item.addEventListener('click', (e) => { e.preventDefault(); window.openDepositModal(); });
      } else if (txt.includes('HISTÓRICO')) {
        item.addEventListener('click', (e) => { e.preventDefault(); window.openHistoryModal(); });
      } else if (txt.includes('SACAR')) {
        item.addEventListener('click', (e) => { e.preventDefault(); window.openWithdrawModal(); });
      } else if (txt.includes('CONTA')) {
        item.addEventListener('click', (e) => { e.preventDefault(); window.openProfileModal(); });
      } else if (txt.includes('INÍCIO')) {
        item.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      }
    });

    // Header buttons
    const allButtons = document.querySelectorAll('button, a');
    allButtons.forEach(btn => {
      const text = btn.textContent.trim().toUpperCase();
      if (text === 'ENTRAR') {
        btn.addEventListener('click', (e) => { e.preventDefault(); window.openLoginModal(); });
      }
      if (text === 'CRIAR CONTA' || text.includes('CADASTRE-SE')) {
        btn.addEventListener('click', (e) => { e.preventDefault(); window.openRegisterModal(); });
      }
    });
  }

  // Inicializar quando o DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      createModalsDom();
      initHeaderAndNav();
    });
  } else {
    createModalsDom();
    initHeaderAndNav();
  }

})();
