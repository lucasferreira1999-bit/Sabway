# Net Subway - Clone Idêntico & Jogo Integrado com Banco de Dados

Este projeto é uma réplica idêntica e 100% funcional da plataforma oficial **Net Subway** (`https://netsubwaybr.com`), incluindo:
1. **Banco de Dados Relacional Persistente (SQLite)** com cadastro de usuários, hash de senha seguro (PBKDF2), autenticação por token de sessão, controle de saldos, histórico de transações PIX e registro de partidas.
2. **Backend REST API** nativo em Node.js (`server.js` e `db.js`), utilizando o motor `node:sqlite` nativo (zero dependências externas).
3. **Frontend Interativo Completo** (`js/state.js` e `js/main.js`) sincronizado em tempo real com o banco de dados e fallback transparente para localStorage.
4. **Jogo 3D Subway Surfers Cash** (`presell/subway/index.html`) com debito de apostas, HUD em tempo real, resgate de lucros e persistência de saldo no banco de dados.
5. **Repositório GitHub Oficial**: [https://github.com/lucasferreira1999-bit/Sabway](https://github.com/lucasferreira1999-bit/Sabway)
6. **Hospedagem na Nuvem**: [https://dynamic-pulse-2fpvf6k.shipstatic.com/](https://dynamic-pulse-2fpvf6k.shipstatic.com/)

---

## 🌐 Links da Aplicação Hospedada na Nuvem (Ao Vivo)

O projeto está publicado e hospedado na nuvem, com CDN global, SSL ativo e sem senhas:

* 📱 **Página Principal Net Subway (Clone Idêntico):**  
  [https://dynamic-pulse-2fpvf6k.shipstatic.com/](https://dynamic-pulse-2fpvf6k.shipstatic.com/)

* 🎮 **Jogo 3D Subway Surfers Cash (Acesso Direto ao Jogo):**  
  [https://dynamic-pulse-2fpvf6k.shipstatic.com/presell/subway/index.html](https://dynamic-pulse-2fpvf6k.shipstatic.com/presell/subway/index.html)

---

## 🗄️ Arquitetura do Banco de Dados (SQLite)

O banco de dados está localizado em `data/database.sqlite` e opera em modo WAL (*Write-Ahead Logging*) com chaves estrangeiras ativas.

### 📋 Tabelas Criadas:

1. **`users`**:
   - `id`: Chave primária auto-incremental
   - `uuid`: Identificador único UUIDv4
   - `name`: Nome completo do jogador
   - `email`: E-mail único
   - `cpf`: CPF único cadastrado
   - `phone`: Telefone / WhatsApp
   - `password_hash`: Hash seguro gerado via PBKDF2 (`crypto.pbkdf2Sync` com 10.000 iterações SHA-512)
   - `salt`: Salt criptográfico exclusivo por usuário (32 bytes hex)
   - `balance`: Saldo em dinheiro disponível para jogos e saques
   - `bonus_balance`: Saldo de bônus promocional
   - `is_admin`: Indicador de privilégios de administrador
   - `created_at` / `updated_at`: Timestamps ISO 8601

2. **`sessions`**:
   - `id`: Chave primária
   - `token`: Bearer token seguro (64 caracteres hex)
   - `user_id`: ID do usuário autenticado (FK)
   - `expires_at`: Validade da sessão (30 dias)
   - `created_at`: Data de criação

3. **`transactions`**:
   - `id`: Chave primária
   - `uuid`: Identificador único da transação
   - `user_id`: ID do usuário (FK)
   - `type`: Tipo de movimentação (`deposit`, `withdraw`, `bet`, `win`, `bonus`)
   - `amount`: Valor monetário em reais (R$)
   - `status`: Estado da operação (`pending`, `completed`, `cancelled`)
   - `title`: Título legível da movimentação
   - `details`: Detalhes como chave PIX, protocolo bancário ou meta
   - `created_at`: Data e hora da transação

4. **`matches`**:
   - `id`: Chave primária
   - `uuid`: Identificador da corrida
   - `user_id`: ID do usuário (FK)
   - `bet`: Valor apostado
   - `meta`: Meta de ganho calculada
   - `result`: Status da partida (`in_progress`, `won`, `lost`)
   - `winnings`: Valor acumulado e resgatado
   - `created_at`: Horário de início da corrida

---

## 🔌 Endpoints da API REST

Todas as rotas suportam CORS e JSON:

| Método | Rota | Descrição | Autenticação |
|---|---|---|---|
| `POST` | `/api/auth/register` | Cadastra novo usuário no SQLite e credita bônus inicial | Pública |
| `POST` | `/api/auth/login` | Autentica por e-mail/CPF + senha e retorna Bearer token | Pública |
| `GET` | `/api/auth/me` | Retorna o perfil completo e saldo atual do usuário logado | Bearer Token |
| `POST` | `/api/auth/logout` | Invalida a sessão ativa | Bearer Token |
| `POST` | `/api/wallet/deposit` | Confirma/simula depósito PIX e atualiza saldo no banco | Bearer Token |
| `POST` | `/api/wallet/withdraw` | Realiza saque PIX com validação e protocolo bancário TED | Bearer Token |
| `GET` | `/api/wallet/transactions` | Retorna o extrato de todas as transações do usuário | Bearer Token |
| `POST` | `/api/games/subway/bet` | Inicia partida debitando a aposta do saldo no banco | Bearer Token |
| `POST` | `/api/games/subway/win` | Credita os ganhos da corrida no saldo do usuário | Bearer Token |
| `GET` | `/api/admin/stats` | Estatísticas gerais do banco (total de usuários cadastrados) | Pública |
| `GET` | `/api/admin/users` | Lista de usuários registrados no banco (sem dados sensíveis) | Pública |

---

## 🚀 Como Executar o Servidor com Banco de Dados

1. Navegue até a pasta do projeto:
   ```bash
   cd C:\Users\Lucas\.gemini\antigravity\scratch\net-subway-clone
   ```

2. Inicie o servidor Node.js com SQLite nativo:
   ```bash
   node server.js
   ```

3. Abra no navegador:
   - **Plataforma Net Subway:** [http://localhost:8080/](http://localhost:8080/)
   - **Jogo 3D Subway Surfers Cash:** [http://localhost:8080/presell/subway/index.html](http://localhost:8080/presell/subway/index.html)
   - **Estatísticas do Banco:** [http://localhost:8080/api/admin/stats](http://localhost:8080/api/admin/stats)
   - **Usuários Cadastrados:** [http://localhost:8080/api/admin/users](http://localhost:8080/api/admin/users)

---

## 🧪 Como Executar o Teste Automatizado da API

Para validar todas as rotas do banco de dados de uma vez só:
```bash
node test_api.js
```
Esse script testa:
- Cadastro com hash PBKDF2 e validação de duplicidade
- Login e geração de sessão
- Consulta do perfil logado via Bearer Token
- Depósito PIX e atualização de saldo
- Débito de aposta no jogo
- Resgate de vitória no jogo
- Saque PIX com protocolo TED
- Consulta do extrato financeiro
- Consulta de estatísticas no SQLite

---

## 📁 Estrutura de Diretórios

```
net-subway-clone/
├── data/
│   └── database.sqlite       # Banco de dados relacional SQLite persistente
├── db.js                     # Camada de banco de dados nativa (node:sqlite + PBKDF2)
├── server.js                 # Servidor HTTP REST API com banco integrado
├── test_api.js               # Suíte de testes automatizados dos endpoints
├── js/
│   ├── state.js              # Gerenciador de estado cliente sincronizado com o banco
│   └── main.js               # Controlador de interface, modais e tickers da home
├── assets/                   # Banners, logos, ícones e avatares
├── fonts/                    # Fontes locais Poppins, Russo One e Lilita One
├── presell/subway/           # Jogo Subway Surfers 3D WebGL completo
└── README.md                 # Esta documentação
```
