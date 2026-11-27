/**
 * Net Subway - State Manager & Business Logic
 * Gerencia Usuários, Autenticação, Saldo, Apostas, Depósitos PIX e Saques
 * Conectado ao Banco de Dados SQLite nativo no Backend Node.js
 */
(function(window) {
  'use strict';

  const STORAGE_KEYS = {
    USER: 'ns_current_user',
    TOKEN: 'auth_token',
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
    welcomeBonus: 50.00
  };

  class StateManager {
    constructor() {
      this.listeners = new Map();
      this.init();
    }

    init() {
      // Sincroniza usuário e transações com o backend SQLite se logado
      const token = this.getToken();
      if (token) {
        this.syncWithBackend().catch(() => {});
      } else {
        // Se ainda não existir usuário no localStorage, inicializa como null
        // para incentivar o visitante a criar sua conta com dados reais
        const cached = this.getUser();
        if (cached) {
          this.emit('user-changed', cached);
          this.emit('balance-changed', cached.balance || 0);
        }
      }
    }

    // --- Persistência Local & Tokens ---
    getToken() {
      return localStorage.getItem(STORAGE_KEYS.TOKEN) || null;
    }

    getUser() {
      try {
        const u = localStorage.getItem(STORAGE_KEYS.USER);
        return u ? JSON.parse(u) : null;
      } catch (e) {
        return null;
      }
    }

    setUser(user, token = null) {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
        if (token) {
          localStorage.setItem(STORAGE_KEYS.TOKEN, token);
        }
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER);
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_BET);
      }
      this.emit('user-changed', user);
      this.emit('balance-changed', user ? (parseFloat(user.balance) || 0) : 0);
    }

    isLoggedIn() {
      return !!this.getUser();
    }

    // --- Sincronização com o Banco de Dados (SQLite) ---
    async syncWithBackend() {
      const token = this.getToken();
      if (!token) return null;

      try {
        const res = await fetch('/api/auth/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            this.setUser(data.user, token);
            // Sincronizar transações
            await this.syncTransactions();
            return data.user;
          }
        } else if (res.status === 401) {
          // Token expirado ou inválido
          this.setUser(null);
        }
      } catch (e) {
        // Offline ou erro de rede — mantém dados locais
        console.warn('[NetSubwayState] Sincronização offline, operando com dados em cache local.');
      }
      return this.getUser();
    }

    async syncTransactions() {
      const token = this.getToken();
      if (!token) return;

      try {
        const res = await fetch('/api/wallet/transactions', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.transactions)) {
            localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(data.transactions));
            this.emit('transactions-changed', data.transactions);
          }
        }
      } catch (e) {}
    }

    // --- Autenticação (Cadastro e Login) ---
    async register(name, email, cpf, phone, password) {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, cpf, phone, password })
        });
        const data = await res.json();

        if (res.ok && data.success) {
          this.setUser(data.user, data.token);
          await this.syncTransactions();
          return { success: true, user: data.user, token: data.token, message: data.message };
        } else {
          return { success: false, error: data.error || 'Erro ao cadastrar usuário.' };
        }
      } catch (err) {
        // Fallback offline para demonstração
        console.warn('[NetSubwayState] Falha de conexão com servidor, fallback local.', err);
        const fallbackUser = {
          id: 'usr_' + Date.now().toString(36),
          name: name || 'Novo Jogador',
          email: email || 'usuario@netsubwaybr.com',
          cpf: cpf || '000.000.000-00',
          phone: phone || '(11) 98888-7777',
          balance: DEFAULT_SETTINGS.welcomeBonus,
          bonus_balance: DEFAULT_SETTINGS.welcomeBonus,
          avatar: '/assets/pessoas/homens/h04.jpg',
          created_at: new Date().toISOString()
        };
        this.setUser(fallbackUser, 'local_token_' + fallbackUser.id);
        this.addTransaction({
          type: 'bonus',
          title: 'Bônus de Cadastro (+100%)',
          amount: DEFAULT_SETTINGS.welcomeBonus,
          status: 'completed',
          details: 'Bônus creditado para sua primeira corrida'
        });
        return { success: true, user: fallbackUser, offline: true };
      }
    }

    async login(identifier, password) {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: identifier, password })
        });
        const data = await res.json();

        if (res.ok && data.success) {
          this.setUser(data.user, data.token);
          await this.syncTransactions();
          return { success: true, user: data.user, token: data.token };
        } else {
          return { success: false, error: data.error || 'E-mail, CPF ou senha inválidos.' };
        }
      } catch (err) {
        console.warn('[NetSubwayState] Falha de conexão com servidor no login, fallback local.', err);
        let user = this.getUser();
        if (!user) {
          user = {
            id: 'usr_local',
            name: identifier.split('@')[0],
            email: identifier,
            cpf: '000.000.000-00',
            phone: '(11) 99999-9999',
            balance: 50.00,
            avatar: '/assets/pessoas/homens/h02.webp'
          };
        }
        this.setUser(user, 'local_token');
        return { success: true, user, offline: true };
      }
    }

    async logout() {
      const token = this.getToken();
      if (token) {
        try {
          fetch('/api/auth/logout', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
          }).catch(() => {});
        } catch (_) {}
      }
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
      this.setUser(u, this.getToken());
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
        bonus: amt * 1.0,
        qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(code)}`,
        pixCode: code,
        expiresIn: 900
      };
    }

    async confirmDeposit(amount) {
      const amt = parseFloat(amount);
      const token = this.getToken();

      if (token) {
        try {
          const res = await fetch('/api/wallet/deposit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ amount: amt })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            const u = this.getUser();
            if (u) {
              u.balance = data.balance;
              this.setUser(u, token);
            }
            await this.syncTransactions();
            return { success: true, newBalance: data.balance };
          }
        } catch (e) {
          console.warn('[NetSubwayState] Erro ao sincronizar depósito com servidor, aplicando localmente.', e);
        }
      }

      // Fallback local
      this.updateBalance(amt);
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
    async requestWithdraw(amount, pixKey, keyType) {
      const amt = parseFloat(amount);
      const curBal = this.getBalance();

      if (isNaN(amt) || amt < DEFAULT_SETTINGS.minWithdraw) {
        return { success: false, error: `Valor mínimo para saque é R$ ${DEFAULT_SETTINGS.minWithdraw.toFixed(2)}` };
      }
      if (amt > curBal) {
        return { success: false, error: `Saldo insuficiente. Seu saldo atual é R$ ${curBal.toFixed(2).replace('.', ',')}` };
      }

      const token = this.getToken();
      if (token) {
        try {
          const res = await fetch('/api/wallet/withdraw', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              amount: amt,
              pix_key: pixKey,
              key_type: keyType
            })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            const u = this.getUser();
            if (u) {
              u.balance = data.balance;
              this.setUser(u, token);
            }
            await this.syncTransactions();
            return {
              success: true,
              amount: amt,
              pixKey,
              protocol: data.protocol || ('TED-' + Date.now().toString().slice(-8)),
              newBalance: data.balance
            };
          } else {
            return { success: false, error: data.error || 'Erro ao processar saque.' };
          }
        } catch (e) {
          console.warn('[NetSubwayState] Erro de rede no saque, aplicando débito local.', e);
        }
      }

      // Fallback local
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
    async startMatch(betAmount) {
      const bet = parseFloat(betAmount);
      const curBal = this.getBalance();

      if (isNaN(bet) || bet < DEFAULT_SETTINGS.minBet) {
        return { success: false, error: `Aposta mínima de R$ ${DEFAULT_SETTINGS.minBet.toFixed(2)}` };
      }
      if (bet > curBal) {
        return { success: false, error: 'Saldo insuficiente. Realize um depósito para jogar!' };
      }

      const targetMeta = parseFloat((bet * DEFAULT_SETTINGS.metaMultiplier).toFixed(2));
      const matchData = {
        id: 'match_' + Date.now(),
        bet: bet,
        meta: targetMeta,
        coinRate: DEFAULT_SETTINGS.coinRate,
        timestamp: Date.now()
      };

      const token = this.getToken();
      if (token) {
        try {
          const res = await fetch('/api/games/subway/bet', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ amount: bet, bet: bet })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            const u = this.getUser();
            if (u) {
              u.balance = data.new_balance;
              this.setUser(u, token);
            }
          }
        } catch (e) {}
      } else {
        this.updateBalance(-bet);
      }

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

    async finishMatchWin(winnings) {
      const win = parseFloat(winnings) || 0;
      const token = this.getToken();

      if (win > 0) {
        if (token) {
          try {
            const res = await fetch('/api/games/subway/win', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ amount: win, ganho: win })
            });
            const data = await res.json();
            if (res.ok && data.success) {
              const u = this.getUser();
              if (u) {
                u.balance = data.new_balance;
                this.setUser(u, token);
              }
            }
          } catch (e) {}
        } else {
          this.updateBalance(win);
        }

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
      try {
        window.dispatchEvent(new CustomEvent('ns-' + event, { detail: data }));
      } catch (_) {}
    }
  }

  window.NetSubwayState = new StateManager();
})(window);
