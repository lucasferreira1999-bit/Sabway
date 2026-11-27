/**
 * Net Subway - Cloud Database Connector (Supabase / PostgreSQL)
 * Permite que cadastros, saldos e partidas persistam 24/7 na nuvem
 * tanto no site hospedado (ShipStatic/Vercel/GitHub Pages) quanto localmente.
 */

(function(window) {
  'use strict';

  const STORAGE_KEY = 'ns_supabase_config';

  // Configuração padrão ou salva pelo administrador
  // Você pode alterar estas credenciais a qualquer momento no Painel Admin ou aqui:
  const DEFAULT_CONFIG = {
    // Exemplo: https://xyzcompany.supabase.co
    url: '',
    // Chave pública anônima (anon public key)
    key: ''
  };

  class CloudDatabase {
    constructor() {
      this.config = this.loadConfig();
      this.connected = false;
      this.testing = false;
      this.listeners = [];
    }

    loadConfig() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.url && parsed.key) return parsed;
        }
      } catch (e) {}

      // Fallback para window.NET_SUBWAY_CLOUD_CONFIG se injetado no HTML
      if (window.NET_SUBWAY_CLOUD_CONFIG && window.NET_SUBWAY_CLOUD_CONFIG.url) {
        return window.NET_SUBWAY_CLOUD_CONFIG;
      }

      return DEFAULT_CONFIG;
    }

    saveConfig(url, key) {
      const cleanUrl = (url || '').trim().replace(/\/+$/, '');
      const cleanKey = (key || '').trim();

      this.config = { url: cleanUrl, key: cleanKey };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
      return this.testConnection();
    }

    isConfigured() {
      return !!(this.config.url && this.config.key && this.config.url.startsWith('http'));
    }

    getHeaders() {
      return {
        'Content-Type': 'application/json',
        'apikey': this.config.key,
        'Authorization': `Bearer ${this.config.key}`,
        'Prefer': 'return=representation'
      };
    }

    async testConnection() {
      if (!this.isConfigured()) {
        this.connected = false;
        this.notify();
        return { success: false, message: 'Supabase ainda não configurado.' };
      }

      this.testing = true;
      try {
        const res = await fetch(`${this.config.url}/rest/v1/users?select=id&limit=1`, {
          method: 'GET',
          headers: this.getHeaders()
        });

        if (res.ok) {
          this.connected = true;
          this.testing = false;
          this.notify();
          console.log('✅ [CloudDB] Conectado com sucesso ao Supabase PostgreSQL!');
          return { success: true, message: 'Conectado com sucesso ao banco Supabase PostgreSQL!' };
        } else {
          const err = await res.text();
          this.connected = false;
          this.testing = false;
          this.notify();
          console.warn('⚠️ [CloudDB] Falha de autenticação no Supabase:', err);
          return { success: false, message: 'Erro ao conectar com Supabase: ' + res.statusText };
        }
      } catch (e) {
        this.connected = false;
        this.testing = false;
        this.notify();
        console.warn('⚠️ [CloudDB] Erro de rede ao conectar com Supabase:', e);
        return { success: false, message: 'Erro de rede: verifique a URL e a internet.' };
      }
    }

    // --- 1. Cadastro de Usuário ---
    async registerUser({ name, email, cpf, phone, password }) {
      if (!this.isConfigured() || !this.connected) {
        const test = await this.testConnection();
        if (!test.success) return { success: false, error: 'Banco de dados cloud offline.' };
      }

      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanCpf = (cpf || '').replace(/\D/g, '');

      try {
        // Verificar se usuário já existe por email ou CPF
        let queryUrl = `${this.config.url}/rest/v1/users?select=id,email,cpf&email=eq.${encodeURIComponent(cleanEmail)}`;
        let checkRes = await fetch(queryUrl, { headers: this.getHeaders() });
        let existing = await checkRes.json();

        if (Array.isArray(existing) && existing.length > 0) {
          return { success: false, error: 'Já existe um usuário com este e-mail.' };
        }

        if (cleanCpf) {
          queryUrl = `${this.config.url}/rest/v1/users?select=id,email,cpf&cpf=eq.${encodeURIComponent(cleanCpf)}`;
          checkRes = await fetch(queryUrl, { headers: this.getHeaders() });
          existing = await checkRes.json();
          if (Array.isArray(existing) && existing.length > 0) {
            return { success: false, error: 'Já existe um usuário com este CPF.' };
          }
        }

        // Inserir novo usuário
        const newUser = {
          name: name.trim(),
          email: cleanEmail,
          cpf: cleanCpf || null,
          phone: (phone || '').trim(),
          password_hash: password, // Para ambiente client-side
          balance: 0.00,
          bonus_balance: 50.00, // Bônus de boas-vindas
          role: 'player'
        };

        const insertRes = await fetch(`${this.config.url}/rest/v1/users`, {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(newUser)
        });

        if (!insertRes.ok) {
          const errText = await insertRes.text();
          return { success: false, error: 'Erro ao salvar no banco: ' + errText };
        }

        const inserted = await insertRes.json();
        const user = Array.isArray(inserted) ? inserted[0] : inserted;

        // Registrar transação de bônus de boas-vindas
        await this.addTransaction({
          userId: user.id,
          userUuid: user.uuid,
          type: 'bonus',
          amount: 50.00,
          status: 'concluido',
          details: 'Bônus de Cadastro Inicial'
        });

        return {
          success: true,
          user: {
            id: user.id,
            uuid: user.uuid,
            name: user.name,
            email: user.email,
            cpf: user.cpf,
            phone: user.phone,
            balance: parseFloat(user.balance) || 0,
            bonus_balance: parseFloat(user.bonus_balance) || 50,
            token: 'cld_' + (user.uuid || user.id) + '_' + Date.now()
          }
        };
      } catch (err) {
        console.error('[CloudDB] Erro no registro:', err);
        return { success: false, error: 'Falha ao comunicar com o banco de dados.' };
      }
    }

    // --- 2. Login de Usuário ---
    async loginUser(identifier, password) {
      if (!this.isConfigured() || !this.connected) {
        const test = await this.testConnection();
        if (!test.success) return { success: false, error: 'Banco de dados cloud offline.' };
      }

      const clean = (identifier || '').trim();
      const cleanEmail = clean.toLowerCase();
      const cleanDigits = clean.replace(/\D/g, '');

      try {
        let filter = `email=eq.${encodeURIComponent(cleanEmail)}`;
        if (cleanDigits.length >= 11) {
          filter = `or=(email.eq.${encodeURIComponent(cleanEmail)},cpf.eq.${encodeURIComponent(cleanDigits)})`;
        }

        const res = await fetch(`${this.config.url}/rest/v1/users?${filter}&limit=1`, {
          headers: this.getHeaders()
        });

        if (!res.ok) return { success: false, error: 'Erro ao consultar banco.' };

        const users = await res.json();
        if (!Array.isArray(users) || users.length === 0) {
          return { success: false, error: 'Usuário não encontrado. Crie sua conta primeiro.' };
        }

        const user = users[0];
        if (user.password_hash !== password) {
          return { success: false, error: 'Senha incorreta. Tente novamente.' };
        }

        return {
          success: true,
          user: {
            id: user.id,
            uuid: user.uuid,
            name: user.name,
            email: user.email,
            cpf: user.cpf,
            phone: user.phone,
            balance: parseFloat(user.balance) || 0,
            bonus_balance: parseFloat(user.bonus_balance) || 0,
            token: 'cld_' + (user.uuid || user.id) + '_' + Date.now()
          }
        };
      } catch (err) {
        console.error('[CloudDB] Erro no login:', err);
        return { success: false, error: 'Falha de conexão com o banco de dados.' };
      }
    }

    // --- 3. Atualizar Saldo do Usuário ---
    async updateUserBalance(userId, newBalance, bonusBalance = null) {
      if (!this.isConfigured() || !this.connected) return false;

      try {
        const payload = {
          balance: parseFloat(newBalance) || 0,
          updated_at: new Date().toISOString()
        };
        if (bonusBalance !== null) {
          payload.bonus_balance = parseFloat(bonusBalance) || 0;
        }

        const res = await fetch(`${this.config.url}/rest/v1/users?id=eq.${userId}`, {
          method: 'PATCH',
          headers: this.getHeaders(),
          body: JSON.stringify(payload)
        });

        return res.ok;
      } catch (err) {
        console.warn('[CloudDB] Falha ao atualizar saldo:', err);
        return false;
      }
    }

    // --- 4. Registrar Transação ---
    async addTransaction({ userId, userUuid, type, amount, status = 'concluido', details = '' }) {
      if (!this.isConfigured() || !this.connected) return null;

      try {
        const tx = {
          user_id: userId,
          user_uuid: userUuid || null,
          type,
          amount: parseFloat(amount) || 0,
          status,
          details
        };

        const res = await fetch(`${this.config.url}/rest/v1/transactions`, {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(tx)
        });

        if (res.ok) {
          const data = await res.json();
          return Array.isArray(data) ? data[0] : data;
        }
      } catch (e) {
        console.warn('[CloudDB] Falha ao gravar transação:', e);
      }
      return null;
    }

    // --- 5. Buscar Transações do Usuário ---
    async getUserTransactions(userId) {
      if (!this.isConfigured() || !this.connected) return [];

      try {
        const res = await fetch(`${this.config.url}/rest/v1/transactions?user_id=eq.${userId}&order=created_at.desc&limit=50`, {
          headers: this.getHeaders()
        });
        if (res.ok) {
          return await res.json();
        }
      } catch (e) {}
      return [];
    }

    // --- 6. Registrar Partida do Jogo ---
    async recordMatch({ userId, userUuid, betAmount, targetMeta, finalResult, prizeAmount, coinsCollected = 0 }) {
      if (!this.isConfigured() || !this.connected) return null;

      try {
        const match = {
          user_id: userId,
          user_uuid: userUuid || null,
          bet_amount: parseFloat(betAmount) || 0,
          target_meta: parseFloat(targetMeta) || 0,
          coins_collected: parseInt(coinsCollected) || 0,
          final_result: finalResult,
          prize_amount: parseFloat(prizeAmount) || 0
        };

        const res = await fetch(`${this.config.url}/rest/v1/matches`, {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(match)
        });

        if (res.ok) {
          const data = await res.json();
          return Array.isArray(data) ? data[0] : data;
        }
      } catch (e) {}
      return null;
    }

    // --- 7. Listar Todos Usuários (Painel Admin) ---
    async listAllUsers() {
      if (!this.isConfigured() || !this.connected) return [];

      try {
        const res = await fetch(`${this.config.url}/rest/v1/users?select=id,uuid,name,email,cpf,phone,balance,bonus_balance,role,created_at&order=id.desc`, {
          headers: this.getHeaders()
        });
        if (res.ok) {
          return await res.json();
        }
      } catch (e) {}
      return [];
    }

    // --- Sistema de Notificação de Status ---
    onStatusChange(fn) {
      this.listeners.push(fn);
    }

    notify() {
      const status = {
        configured: this.isConfigured(),
        connected: this.connected,
        url: this.config.url
      };
      this.listeners.forEach(fn => {
        try { fn(status); } catch (e) {}
      });
      window.dispatchEvent(new CustomEvent('ns-cloud-db-status', { detail: status }));
    }
  }

  window.NetSubwayCloudDB = new CloudDatabase();

  // Inicializa o teste de conexão de fundo
  setTimeout(() => {
    window.NetSubwayCloudDB.testConnection().catch(() => {});
  }, 500);

})(window);
