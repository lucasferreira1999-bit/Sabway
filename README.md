# Net Subway - Clone Idêntico & Jogo Integrado

Este projeto é uma réplica idêntica e 100% funcional da página oficial **Net Subway** (`https://netsubwaybr.com`), incluindo o jogo 3D **Subway Surfers Cash** com mecânica de metas e saldo via PIX.

---

## 🌐 Links da Aplicação Hospedada na Nuvem (Ao Vivo)

O projeto está publicado e hospedado na nuvem, com CDN global, SSL ativo e sem necessidade de senhas:

* 📱 **Página Principal Net Subway (Clone Idêntico):**  
  [https://lucid-gate-4hj2tyx.shipstatic.com/](https://lucid-gate-4hj2tyx.shipstatic.com/)

* 🎮 **Jogo 3D Subway Surfers Cash (Acesso Direto ao Jogo):**  
  [https://lucid-gate-4hj2tyx.shipstatic.com/presell/subway/index.html](https://lucid-gate-4hj2tyx.shipstatic.com/presell/subway/index.html)

---

### ⚡ Link Alternativo (Cloudflare Tunnel Direto):
* [https://implementation-demonstrated-differently-senator.trycloudflare.com/](https://implementation-demonstrated-differently-senator.trycloudflare.com/)

---

## 🚀 Como Executar Localmente

O projeto foi construído em arquitetura estática leve com um servidor Node.js zero-dependências.

1. Abra o terminal na pasta do projeto:
   ```bash
   cd C:\Users\Lucas\.gemini\antigravity\scratch\net-subway-clone
   ```

2. Inicie o servidor:
   ```bash
   node server.js
   ```

3. Acesse no navegador:
   - **Página Principal (Clone Idêntico):** [http://localhost:8080/](http://localhost:8080/)
   - **Jogo Subway Surfers Cash Direto:** [http://localhost:8080/presell/subway/index.html](http://localhost:8080/presell/subway/index.html)

---

## 🎮 Funcionalidades do Projeto

### 1. Landing Page Net Subway (Idêntica)
- **Barra de Promoção Superior**: "Jogue agora e ganhe 2x mais moedas na sua primeira partida!" com botão direto de ação.
- **Header Oficial**: Logo estilizado em grafite, botões de autenticação "ENTRAR" e "CRIAR CONTA".
- **Ticker de Pagamentos Ao Vivo**: Contador dinâmico de pagamentos do dia (`Pagos hoje: R$ 73.550,00 • AO VIVO`).
- **Carrossel de Banners**: Banners rotativos em alta definição (Saque PIX, Personagens e Promoções) com transições automáticas e navegação manual por botões/pontos.
- **Card de Destaque do Jogo**:
  - Imagem oficial com selo "POPULAR"
  - Estatísticas dinâmicas (Jogadores online, Taxa de aprovação, Maior prêmio)
  - Botões **JOGAR AGORA** e **TESTAR GRÁTIS**
- **Feed "Sacaram Agora"**: Lista com avatares reais, nomes de ganhadores e valores sacados em tempo real.
- **Carrossel de Depoimentos**: Avaliações reais de usuários com fotos e comentários.
- **Seção de Perguntas Frequentes (FAQ)**: Accordion interativo com respostas completas sobre depósitos, saques e funcionamento.
- **Prova Social Flutuante (Toast)**: Notificações no canto inferior esquerdo mostrando saques recentes via PIX.
- **Barra de Navegação Inferior (Mobile)**: Abas de navegação (Depositar, Histórico, Início, Sacar, Conta).
- **Modais Interativos Integrados**:
  - **Login**: Formulário para acesso de usuário.
  - **Cadastro**: Formulário com selo promocional "+100% de Bônus".
  - **Depósito PIX**: Seleção de presets (R$ 25, 30, 50, 100, 200), gerador de QR Code PIX e chave Copia e Cola.

### 2. Jogo 3D Subway Surfers Cash
- Jogo completo construído com o motor 3D WebGL (Phaser / Tokyo Subway bundle).
- Personagem Jake 3D correndo pelos trilhos do metrô, desviando de trens, pulando e rolando sobre obstáculos.
- **HUD de Ganhos em Tempo Real**:
  - Placa **META: R$ 22,50**
  - Cada moeda coletada na pista soma saldo real ao progresso.
  - Tela de splash oficial: *"Transforme diversão em dinheiro real - Saques imediatos"*.
  - Efeitos sonoros originais e trilha sonora imersiva.

---

## 📁 Estrutura de Diretórios

```
net-subway-clone/
├── assets/                  # Banners, logos, ícones, avatares
├── fonts/                   # Fontes Poppins, Russo One, Lilita One
├── build/assets/            # Estilos CSS compilados e recursos
├── js/                      # Scripts interativos e controladores de modal
│   └── main.js              # Controlador de carrossel, FAQ, modais e tickers
├── api/                     # Mock das rotas de configuração e catálogo
├── presell/subway/          # Jogo Subway Surfers completo
│   ├── index.html           # Launcher e HUD do jogo
│   ├── js/                  # Motores, injectores de velocidade e bundles
│   └── bundles/184-tokyo/   # Cenários 3D, trens e texturas do jogo
├── server.js                # Servidor HTTP local zero-dependências
├── package.json             # Metadados do projeto
└── README.md                # Esta documentação
```
