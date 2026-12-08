/**
 * Net Subway - Database Manager & Admin UI
 * Gerenciamento visual do Banco de Dados (Supabase / SQLite / Local)
 * Permite visualizar usuários cadastrados, saldos e configurar credenciais da nuvem.
 */

(function() {
  'use strict';

  const __NS_BASE = window.__NS_BASE || ((window.location.pathname === '/Sabway' || window.location.pathname.indexOf('/Sabway/') === 0) ? '/Sabway' : '');

  function initDbAdmin() {
    createAdminTriggerButton();
    createAdminModal();
    updateDbStatusBadge();

    // Ouvir mudanças de status do cloud DB
    window.addEventListener('ns-cloud-db-status', updateDbStatusBadge);
  }

  // Cria um botão fixo sutil ou adiciona ao footer para abrir o gerenciador de banco de dados
  function createAdminTriggerButton() {
    if (document.getElementById('ns-db-admin-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'ns-db-admin-btn';
    btn.className = 'ns-db-badge';
    btn.innerHTML = `
      <span class="ns-db-dot"></span>
      <span class="ns-db-text">Banco de Dados</span>
    `;
    btn.title = 'Clique para ver os usuários cadastrados e configurar o Banco de Dados';
    btn.style.cssText = `
      position: fixed;
      bottom: 16px;
      left: 16px;
      z-index: 99999;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 9999px;
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.4);
      transition: all 0.2s ease;
    `;

    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'translateY(-2px)';
      btn.style.boxShadow = '0 6px 20px rgba(0,0,0,0.6)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'none';
      btn.style.boxShadow = '0 4px 14px rgba(0,0,0,0.4)';
    });

    btn.addEventListener('click', openAdminModal);
    document.body.appendChild(btn);
  }

  function updateDbStatusBadge() {
    const btn = document.getElementById('ns-db-admin-btn');
    if (!btn) return;

    const cloud = window.NetSubwayCloudDB;
    const dot = btn.querySelector('.ns-db-dot');
    const text = btn.querySelector('.ns-db-text');

    let dotColor = '#eab308'; // amarelo
    let statusLabel = 'SQLite Local';

    if (cloud && cloud.isConfigured() && cloud.connected) {
      dotColor = '#22c55e'; // verde
      statusLabel = 'Supabase Cloud';
    } else if (cloud && cloud.isConfigured() && !cloud.connected) {
      dotColor = '#ef4444'; // vermelho
      statusLabel = 'Cloud Offline';
    } else {
      // Se estiver no localhost com SQLite ativo
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        dotColor = '#3b82f6'; // azul
        statusLabel = 'SQLite Ativo';
      }
    }

    if (dot) {
      dot.style.cssText = `
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: ${dotColor};
        box-shadow: 0 0 8px ${dotColor};
      `;
    }
    if (text) {
      text.textContent = `Banco: ${statusLabel}`;
    }
  }

  function createAdminModal() {
    if (document.getElementById('ns-db-admin-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'ns-db-admin-modal';
    modal.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 100000;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(6px);
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;

    modal.innerHTML = `
      <div style="
        background: #0f172a;
        color: #f8fafc;
        width: 100%;
        max-width: 820px;
        max-height: 90vh;
        border-radius: 16px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      ">
        <!-- Header -->
        <div style="padding: 18px 24px; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="background: rgba(34, 197, 94, 0.15); color: #22c55e; width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px;">
              🗄️
            </div>
            <div>
              <h3 style="margin: 0; font-size: 17px; font-weight: 700;">Painel do Banco de Dados</h3>
              <p style="margin: 0; font-size: 12px; color: #94a3b8;">Gerenciamento de usuários, saldos e conexão na nuvem</p>
            </div>
          </div>
          <button id="ns-db-close-btn" style="background: none; border: none; color: #94a3b8; font-size: 24px; cursor: pointer; padding: 4px; line-height: 1;">&times;</button>
        </div>

        <!-- Abas -->
        <div style="display: flex; border-bottom: 1px solid rgba(255,255,255,0.08); background: rgba(15, 23, 42, 0.5);">
          <button id="ns-tab-users" class="ns-active-tab" style="padding: 12px 24px; font-weight: 600; font-size: 13px; border: none; background: transparent; color: #22c55e; border-bottom: 2px solid #22c55e; cursor: pointer;">
            👥 Usuários Cadastrados
          </button>
          <button id="ns-tab-config" style="padding: 12px 24px; font-weight: 600; font-size: 13px; border: none; background: transparent; color: #94a3b8; border-bottom: 2px solid transparent; cursor: pointer;">
            ⚙️ Conexão Supabase (Nuvem)
          </button>
          <button id="ns-tab-sql" style="padding: 12px 24px; font-weight: 600; font-size: 13px; border: none; background: transparent; color: #94a3b8; border-bottom: 2px solid transparent; cursor: pointer;">
            📜 Script SQL (Schema)
          </button>
        </div>

        <!-- Conteúdo -->
        <div style="padding: 20px 24px; overflow-y: auto; flex: 1;">
          
          <!-- Aba 1: Usuários -->
          <div id="ns-content-users">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
              <span id="ns-user-count-label" style="font-size: 13px; color: #94a3b8;">Carregando usuários...</span>
              <button id="ns-refresh-users-btn" style="background: #1e293b; border: 1px solid rgba(255,255,255,0.1); color: #fff; border-radius: 8px; padding: 6px 12px; font-size: 12px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                🔄 Atualizar
              </button>
            </div>

            <div style="overflow-x: auto; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
                <thead>
                  <tr style="background: rgba(30, 41, 59, 0.8); color: #94a3b8; border-bottom: 1px solid rgba(255,255,255,0.08);">
                    <th style="padding: 10px 14px;">ID</th>
                    <th style="padding: 10px 14px;">Nome</th>
                    <th style="padding: 10px 14px;">E-mail / CPF</th>
                    <th style="padding: 10px 14px;">Saldo Real</th>
                    <th style="padding: 10px 14px;">Bônus</th>
                    <th style="padding: 10px 14px; text-align: right;">Ações</th>
                  </tr>
                </thead>
                <tbody id="ns-users-table-body">
                  <tr>
                    <td colspan="6" style="padding: 24px; text-align: center; color: #94a3b8;">Nenhum usuário cadastrado ainda.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Aba 2: Configuração Supabase -->
          <div id="ns-content-config" style="display: none;">
            <div style="background: rgba(30, 41, 59, 0.5); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 18px; margin-bottom: 20px;">
              <h4 style="margin: 0 0 8px 0; font-size: 15px; color: #38bdf8;">Como funciona a Nuvem com Supabase?</h4>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #94a3b8;">
                Ao conectar seu Supabase, todos os cadastros, depósitos e apostas feitos no site (mesmo no ShipStatic, GitHub Pages ou Vercel) são salvos diretamente no seu banco de dados PostgreSQL na nuvem 24/7.
              </p>
            </div>

            <div style="display: flex; flex-direction: column; gap: 14px;">
              <div>
                <label style="display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px;">Project URL do Supabase:</label>
                <input id="ns-cfg-url" type="text" placeholder="https://xxxxxxxx.supabase.co" style="width: 100%; box-sizing: border-box; background: #1e293b; border: 1px solid rgba(255,255,255,0.15); border-radius: 8px; padding: 10px 14px; color: #fff; font-size: 13px;">
              </div>

              <div>
                <label style="display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px;">Anon Public Key (chave pública do Supabase):</label>
                <input id="ns-cfg-key" type="password" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." style="width: 100%; box-sizing: border-box; background: #1e293b; border: 1px solid rgba(255,255,255,0.15); border-radius: 8px; padding: 10px 14px; color: #fff; font-size: 13px;">
              </div>

              <div style="display: flex; gap: 12px; margin-top: 10px;">
                <button id="ns-cfg-save-btn" style="flex: 1; background: #22c55e; color: #000; font-weight: 700; border: none; border-radius: 8px; padding: 12px; font-size: 14px; cursor: pointer;">
                  💾 Salvar e Conectar
                </button>
                <button id="ns-cfg-test-btn" style="background: #1e293b; border: 1px solid rgba(255,255,255,0.2); color: #fff; font-weight: 600; border-radius: 8px; padding: 12px 18px; font-size: 14px; cursor: pointer;">
                  ⚡ Testar Conexão
                </button>
              </div>

              <div id="ns-cfg-status-box" style="margin-top: 10px; padding: 12px 16px; border-radius: 8px; font-size: 13px; display: none;"></div>
            </div>
          </div>

          <!-- Aba 3: Script SQL -->
          <div id="ns-content-sql" style="display: none;">
            <p style="font-size: 13px; color: #94a3b8; margin-top: 0;">
              Copie o código abaixo e cole no <strong>SQL Editor</strong> do seu painel Supabase para criar as tabelas com 1 clique:
            </p>
            <textarea id="ns-sql-code" readonly style="width: 100%; height: 260px; box-sizing: border-box; background: #090d16; color: #38bdf8; font-family: monospace; font-size: 12px; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 12px; resize: none;"></textarea>
            <button id="ns-copy-sql-btn" style="margin-top: 12px; background: #38bdf8; color: #000; font-weight: 700; border: none; border-radius: 8px; padding: 10px 18px; font-size: 13px; cursor: pointer;">
              📋 Copiar Código SQL
            </button>
          </div>

        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Eventos
    document.getElementById('ns-db-close-btn').addEventListener('click', closeAdminModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAdminModal();
    });

    // Abas
    const tabUsers = document.getElementById('ns-tab-users');
    const tabConfig = document.getElementById('ns-tab-config');
    const tabSql = document.getElementById('ns-tab-sql');

    const contentUsers = document.getElementById('ns-content-users');
    const contentConfig = document.getElementById('ns-content-config');
    const contentSql = document.getElementById('ns-content-sql');

    function selectTab(btn, content) {
      [tabUsers, tabConfig, tabSql].forEach(b => {
        b.style.color = '#94a3b8';
        b.style.borderBottomColor = 'transparent';
      });
      [contentUsers, contentConfig, contentSql].forEach(c => c.style.display = 'none');

      btn.style.color = '#22c55e';
      btn.style.borderBottomColor = '#22c55e';
      content.style.display = 'block';
    }

    tabUsers.addEventListener('click', () => {
      selectTab(tabUsers, contentUsers);
      loadUsersList();
    });
    tabConfig.addEventListener('click', () => {
      selectTab(tabConfig, contentConfig);
      populateConfigInputs();
    });
    tabSql.addEventListener('click', () => {
      selectTab(tabSql, contentSql);
      loadSqlCode();
    });

    // Botões de Ação
    document.getElementById('ns-refresh-users-btn').addEventListener('click', loadUsersList);
    document.getElementById('ns-cfg-save-btn').addEventListener('click', saveConfigHandler);
    document.getElementById('ns-cfg-test-btn').addEventListener('click', testConfigHandler);
    document.getElementById('ns-copy-sql-btn').addEventListener('click', () => {
      const textarea = document.getElementById('ns-sql-code');
      textarea.select();
      document.execCommand('copy');
      alert('Código SQL copiado com sucesso! Cole no SQL Editor do Supabase.');
    });
  }

  function openAdminModal() {
    createAdminModal();
    document.getElementById('ns-db-admin-modal').style.display = 'flex';
    loadUsersList();
  }

  function closeAdminModal() {
    const m = document.getElementById('ns-db-admin-modal');
    if (m) m.style.display = 'none';
  }

  async function loadUsersList() {
    const tbody = document.getElementById('ns-users-table-body');
    const label = document.getElementById('ns-user-count-label');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" style="padding: 24px; text-align: center; color: #94a3b8;">Carregando usuários do banco...</td></tr>`;

    let users = [];
    let source = 'Local';

    // 1. Tentar carregar do Supabase se configurado
    if (window.NetSubwayCloudDB && window.NetSubwayCloudDB.isConfigured()) {
      users = await window.NetSubwayCloudDB.listAllUsers();
      if (Array.isArray(users) && users.length > 0) {
        source = 'Supabase Cloud (PostgreSQL)';
      }
    }

    // 2. Se vazio, tentar do backend Node SQLite se acessível
    if (users.length === 0) {
      try {
        const res = await fetch(__NS_BASE + '/api/admin/users');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.users)) {
            users = data.users;
            source = 'SQLite Local';
          }
        }
      } catch (e) {}
    }

    // 3. Se ainda vazio, carregar do usuário atual logado
    if (users.length === 0 && window.NetSubwayState) {
      const cur = window.NetSubwayState.getUser();
      if (cur) {
        users = [cur];
        source = 'Cache do Navegador';
      }
    }

    label.textContent = `${users.length} usuário(s) encontrados (${source})`;

    if (users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding: 24px; text-align: center; color: #94a3b8;">Nenhum usuário cadastrado ainda. Crie uma conta para começar!</td></tr>`;
      return;
    }

    tbody.innerHTML = users.map(u => {
      const id = u.id || u.uuid || '-';
      const name = u.name || 'Sem nome';
      const email = u.email || '-';
      const cpf = u.cpf ? u.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : '-';
      const bal = parseFloat(u.balance || 0).toFixed(2).replace('.', ',');
      const bonus = parseFloat(u.bonus_balance || 0).toFixed(2).replace('.', ',');

      return `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); transition: background 0.2s;">
          <td style="padding: 12px 14px; font-weight: 700; color: #94a3b8;">#${id}</td>
          <td style="padding: 12px 14px; font-weight: 600; color: #fff;">${name}</td>
          <td style="padding: 12px 14px; color: #cbd5e1;">${email}<br><span style="font-size: 11px; color: #64748b;">${cpf}</span></td>
          <td style="padding: 12px 14px; color: #22c55e; font-weight: 700;">R$ ${bal}</td>
          <td style="padding: 12px 14px; color: #eab308; font-weight: 600;">R$ ${bonus}</td>
          <td style="padding: 12px 14px; text-align: right;">
            <button onclick="window.NetSubwayDbAdmin.addCredit('${id}', 50)" style="background: rgba(34, 197, 94, 0.15); border: 1px solid rgba(34, 197, 94, 0.3); color: #22c55e; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer;">
              +R$ 50
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function populateConfigInputs() {
    const cloud = window.NetSubwayCloudDB;
    if (!cloud) return;

    const urlInput = document.getElementById('ns-cfg-url');
    const keyInput = document.getElementById('ns-cfg-key');

    if (urlInput && cloud.config.url) urlInput.value = cloud.config.url;
    if (keyInput && cloud.config.key) keyInput.value = cloud.config.key;
  }

  async function saveConfigHandler() {
    const url = document.getElementById('ns-cfg-url').value;
    const key = document.getElementById('ns-cfg-key').value;
    const statusBox = document.getElementById('ns-cfg-status-box');

    if (!url || !key) {
      alert('Por favor, informe a URL e a Anon Key do Supabase.');
      return;
    }

    statusBox.style.display = 'block';
    statusBox.style.background = '#1e293b';
    statusBox.style.color = '#38bdf8';
    statusBox.textContent = 'Testando conexão com o Supabase...';

    const res = await window.NetSubwayCloudDB.saveConfig(url, key);

    if (res.success) {
      statusBox.style.background = 'rgba(34, 197, 94, 0.2)';
      statusBox.style.color = '#22c55e';
      statusBox.textContent = '✅ ' + res.message;
      updateDbStatusBadge();
      setTimeout(loadUsersList, 1000);
    } else {
      statusBox.style.background = 'rgba(239, 68, 68, 0.2)';
      statusBox.style.color = '#ef4444';
      statusBox.textContent = '❌ ' + res.message;
    }
  }

  async function testConfigHandler() {
    const statusBox = document.getElementById('ns-cfg-status-box');
    statusBox.style.display = 'block';
    statusBox.style.background = '#1e293b';
    statusBox.style.color = '#38bdf8';
    statusBox.textContent = 'Testando conexão com o Supabase...';

    const res = await window.NetSubwayCloudDB.testConnection();

    if (res.success) {
      statusBox.style.background = 'rgba(34, 197, 94, 0.2)';
      statusBox.style.color = '#22c55e';
      statusBox.textContent = '✅ ' + res.message;
    } else {
      statusBox.style.background = 'rgba(239, 68, 68, 0.2)';
      statusBox.style.color = '#ef4444';
      statusBox.textContent = '❌ ' + res.message;
    }
  }

  function loadSqlCode() {
    const textarea = document.getElementById('ns-sql-code');
    if (!textarea) return;

    fetch('/supabase_schema.sql')
      .then(res => res.text())
      .then(sql => {
        textarea.value = sql;
      })
      .catch(() => {
        textarea.value = `-- Cole o script supabase_schema.sql aqui`;
      });
  }

  window.NetSubwayDbAdmin = {
    open: openAdminModal,
    close: closeAdminModal,
    addCredit: async function(userId, amount) {
      const state = window.NetSubwayState;
      if (state) {
        state.updateBalance(amount);
        state.addTransaction({
          type: 'deposit',
          title: 'Crédito de Teste Admin',
          amount: amount,
          status: 'concluido',
          details: 'Recarga adicionada pelo painel administrativo'
        });
        alert(`R$ ${amount.toFixed(2)} adicionados com sucesso!`);
        loadUsersList();
      }
    }
  };

  // Inicializa quando DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDbAdmin);
  } else {
    initDbAdmin();
  }

})();
