/**
 * Net Subway - State Manager & Business Logic
 * Gerencia Usuários, Autenticação, Saldo, Apostas, Depósitos PIX e Saques.
 */
(function(window) {
  'use strict';

  const STORAGE_KEYS = {
    USER: 'ns_current_user',
    TRANSACTIONS: 'ns_transactions',
    ACTIVE_BET: 'ns_active_bet',
    SETTINGS: 'ns_settings'
  };

  const DEFAULT_SETTINGS = {
    coinRate: 1.75,
    metaMultiplier: 1.5,
    minBet: 1,
    maxBet: 500,
    minDeposit: 20,
    minWithdraw: 20,
    welcomeBonus: 30.00
  };

  class StateManager {
    constructor() {
      this.listeners = new Map();
      this.init();
    }

    init() {
      // Carregar ou inicializar usuário padrão se não existir
      let user = this.getUser();
      if (!user) {
        // Criar usuário padrão inicial para experiência imediata
        user = {
          id: 'usr_' + Date.now().toString(36),
          name: 'Jogador VIP',
          email: 'jogador@netsubwaybr.com',
          phone: '(11) 98765-4321',
          cpf: '123.456.789-00',
          balance: 50.00, // Saldo inicial para poder jogar imediatamente!
          bonus: 50.00,
          avatar: '/assets/pessoas/homens/h04.jpg',
          createdAt: new Date().toISOString()
        };
        this.setUser(user);
        
        // Histórico inicial com o bônus
        this.addTransaction({
          type: 'deposit',
          title: 'Bônus de Boas-Vindas (+100%)',
          amount: 50.00,
          status: 'concluido',
          details: 'Bônus creditado na criação da conta'
        });
      }
    }

    // --- Usuário & Autenticação ---
    getUser() {
      try {
        const u = localStorage.getItem(STORAGE_KEYS.USER);
        return u ? JSON.parse(u) : null;
      } catch (e) {
        return null;
      }
    }

    setUser(user) {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
        localStorage.setItem('auth_token', 'token_' + user.id);
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER);
        localStorage.removeItem('auth_token');
      }
      this.emit('user-changed', user);
      this.emit('balance-changed', user ? user.balance : 0);
    }

    isLoggedIn() {
      return !!this.getUser();
    }

    login(email, password) {
      let user = this.getUser();
      if (!user) {
        user = {
          id: 'usr_' + Math.random().toString(36).substring(2, 9),
          name: email.split('@')[0],
          email: email,
          phone: '(11) 99999-9999',
          cpf: '000.000.000-00',
          balance: 35.00,
          bonus: 30.00,
          avatar: '/assets/pessoas/homens/h02.webp',
          createdAt: new Date().toISOString()
        };
      }
      this.setUser(user);
      return { success: true, user };
    }

    register(name, email, cpf, phone, password) {
      const newUser = {
        id: 'usr_' + Date.now().toString(36),
        name: name || 'Novo Jogador',
        email: email || 'usuario@netsubwaybr.com',
        cpf: cpf || '000.000.000-00',
        phone: phone || '(11) 98888-7777',
        balance: 30.00, // Saldo bônus
        bonus: 30.00,
        avatar: '/assets/pessoas/homens/h05.jpeg',
        createdAt: new Date().toISOString()
      };
      this.setUser(newUser);
      
      this.addTransaction({
        type: 'bonus',
        title: 'Bônus de Cadastro Ativado',
        amount: 30.00,
        status: 'concluido',
        details: 'Bônus creditado para primeira corrida'
      });

      return { success: true, user: newUser };
    }

    logout() {
      this.setUser(null);
    }

    // --- Saldo & Transações ---
    getBalance() {
      const u = this.getUser();
      return u ? parseFloat(u.balance || 0) : 0;
    }

    updateBalance(deltaAmount, description = '') {
      const u = this.getUser();
      if (!u) return false;

      u.balance = Math.max(0, parseFloat((u.balance + deltaAmount).toFixed(2)));
      this.setUser(u);
      return u.balance;
    }

    getTransactions() {
      try {
        const txs = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
        return txs ? JSON.parse(txs) : [];
      } catch (e) {
        return [];
      }
    }

    addTransaction(tx) {
      const list = this.getTransactions();
      const newTx = {
        id: 'tx_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        date: new Date().toISOString(),
        status: 'concluido',
        ...tx
      };
      list.unshift(newTx);
      // Limitar aos últimos 50
      if (list.length > 50) list.pop();
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(list));
      this.emit('transactions-changed', list);
      return newTx;
    }

    // --- Depósito PIX ---
    createDeposit(amount) {
      const amt = parseFloat(amount);
      if (isNaN(amt) || amt < DEFAULT_SETTINGS.minDeposit) {
        return { success: false, error: `Valor mínimo de depósito é R$ ${DEFAULT_SETTINGS.minDeposit.toFixed(2)}` };
      }

      const txId = 'pix_' + Date.now();
      const code = `00020126580014br.gov.bcb.pix0136subway-${txId}520400005303986540${amt.toFixed(2)}5802BR5910NetSubway6009SaoPaulo62070503***6304${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      return {
        success: true,
        amount: amt,
        bonus: amt * 1.0, // 100% de bônus
        qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(code)}`,
        pixCode: code,
        expiresIn: 900 // 15 minutos
      };
    }

    confirmDeposit(amount) {
      const amt = parseFloat(amount);
      const totalToAdd = amt;
      this.updateBalance(totalToAdd);

      this.addTransaction({
        type: 'deposit',
        title: 'Depósito PIX Aprovado',
        amount: amt,
        status: 'concluido',
        details: 'Pagamento instantâneo via PIX'
      });

      return { success: true, newBalance: this.getBalance() };
    }

    // --- Saque PIX ---
    requestWithdraw(amount, pixKey, keyType) {
      const amt = parseFloat(amount);
      const curBal = this.getBalance();

      if (isNaN(amt) || amt < DEFAULT_SETTINGS.minWithdraw) {
        return { success: false, error: `Valor mínimo para saque é R$ ${DEFAULT_SETTINGS.minWithdraw.toFixed(2)}` };
      }
      if (amt > curBal) {
        return { success: false, error: `Saldo insuficiente. Seu saldo atual é R$ ${curBal.toFixed(2).replace('.', ',')}` };
      }

      // Debitar saldo
      this.updateBalance(-amt);

      const tx = this.addTransaction({
        type: 'withdraw',
        title: 'Saque PIX Transferido',
        amount: amt,
        status: 'concluido',
        details: `Chave PIX (${keyType}): ${pixKey}`
      });

      return {
        success: true,
        amount: amt,
        pixKey,
        protocol: 'TED-' + Date.now().toString().slice(-8),
        newBalance: this.getBalance()
      };
    }

    // --- Jogo / Apostas ---
    startMatch(betAmount) {
      const bet = parseFloat(betAmount);
      const curBal = this.getBalance();

      if (isNaN(bet) || bet < DEFAULT_SETTINGS.minBet) {
        return { success: false, error: `Aposta mínima de R$ ${DEFAULT_SETTINGS.minBet.toFixed(2)}` };
      }
      if (bet > curBal) {
        return { success: false, error: 'Saldo insuficiente. Realize um depósito para jogar!' };
      }

      // Debita a aposta
      this.updateBalance(-bet);

      const targetMeta = parseFloat((bet * DEFAULT_SETTINGS.metaMultiplier).toFixed(2));
      const matchData = {
        id: 'match_' + Date.now(),
        bet: bet,
        meta: targetMeta,
        coinRate: DEFAULT_SETTINGS.coinRate,
        timestamp: Date.now()
      };

      localStorage.setItem(STORAGE_KEYS.ACTIVE_BET, JSON.stringify(matchData));
      localStorage.setItem('currentBet', bet.toString());

      this.addTransaction({
        type: 'bet',
        title: 'Aposta Subway Surfers',
        amount: bet,
        status: 'concluido',
        details: `Meta de ganho: R$ ${targetMeta.toFixed(2).replace('.', ',')}`
      });

      return { success: true, match: matchData };
    }

    finishMatchWin(winnings) {
      const win = parseFloat(winnings) || 0;
      if (win > 0) {
        this.updateBalance(win);

        this.addTransaction({
          type: 'win',
          title: '🏆 Vitória no Subway Surfers',
          amount: win,
          status: 'concluido',
          details: 'Meta batida e saldo resgatado!'
        });
      }
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_BET);
      return { success: true, newBalance: this.getBalance() };
    }

    finishMatchLoss(lostAmount) {
      this.addTransaction({
        type: 'loss',
        title: '💥 Partida Encerrada (Colisão)',
        amount: lostAmount || 0,
        status: 'concluido',
        details: 'Obstáculo atingido antes do resgate'
      });
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_BET);
      return { success: true, newBalance: this.getBalance() };
    }

    getActiveMatch() {
      try {
        const m = localStorage.getItem(STORAGE_KEYS.ACTIVE_BET);
        return m ? JSON.parse(m) : null;
      } catch (e) {
        return null;
      }
    }

    // --- Sistema de Eventos ---
    on(event, callback) {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      this.listeners.get(event).push(callback);
    }

    emit(event, data) {
      if (this.listeners.has(event)) {
        this.listeners.get(event).forEach(cb => {
          try { cb(data); } catch (e) { console.error(e); }
        });
      }
      // Também dispara CustomEvent no window para compatibilidade cruzada
      try {
        window.dispatchEvent(new CustomEvent('ns-' + event, { detail: data }));
      } catch (_) {}
    }
  }

  window.NetSubwayState = new StateManager();
})(window);
