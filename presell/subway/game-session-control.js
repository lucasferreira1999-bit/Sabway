// Controlador de Sessão de Jogo - Previne jogar novamente via botão "voltar"
console.log('🛡️ Game Session Control carregado');

class GameSessionControl {
    constructor() {
        this.sessionKey = 'subway_game_session';
        this.gameStateKey = 'subway_game_state';
        this.init();
    }

    init() {
        this.setupBackButtonProtection();
        this.setupPageNavigationDetection();
        this.checkGameState();
    }

    // Gerar ID único para sessão do jogo
    generateSessionId() {
        return 'game_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // Iniciar nova sessão de jogo
    startGameSession() {
        const sessionId = this.generateSessionId();
        sessionStorage.setItem(this.sessionKey, sessionId);
        sessionStorage.setItem(this.gameStateKey, 'active');
        console.log('🎮 Nova sessão de jogo iniciada:', sessionId);
        return sessionId;
    }

    // Finalizar sessão de jogo
    endGameSession() {
        sessionStorage.setItem(this.gameStateKey, 'ended');
        console.log('🏁 Sessão de jogo finalizada');
    }

    // Verificar se jogo já foi finalizado
    isGameEnded() {
        return sessionStorage.getItem(this.gameStateKey) === 'ended';
    }

    // Verificar estado atual do jogo
    checkGameState() {
        const gameState = sessionStorage.getItem(this.gameStateKey);
        const currentUrl = window.location.href;
        const isBackNavigation = performance.navigation.type === 2;
        
        console.log('🔍 Verificando estado do jogo:', gameState);
        console.log('🔍 Navegação via voltar:', isBackNavigation);

        // APENAS bloquear se:
        // 1. Jogo foi finalizado AND
        // 2. Usuário está voltando via botão voltar do navegador
        if (gameState === 'ended' && isBackNavigation && (currentUrl.includes('/presell/subway') || currentUrl.includes('/play/subway'))) {
            console.log('⚠️ Tentativa de acessar jogo finalizado via botão voltar detectada');
            this.blockGameAccess();
            return false;
        }

        // Se não é navegação via voltar, limpar estado antigo e permitir novo jogo
        if (!isBackNavigation && gameState === 'ended') {
            console.log('🆕 Novo acesso detectado, limpando estado antigo');
            this.clearSession();
        }

        return true;
    }

    // Bloquear acesso ao jogo
    blockGameAccess() {
        // Remover canvas do jogo
        const canvas = document.querySelector('canvas');
        if (canvas) {
            canvas.remove();
        }

        // Criar overlay de bloqueio
        this.createBlockOverlay();
        
        // Redirecionar após 3 segundos
        setTimeout(() => {
            this.redirectToHome();
        }, 3000);
    }

    // Criar overlay de bloqueio
    createBlockOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'game-block-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            color: white;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            font-family: Arial, sans-serif;
            font-size: 18px;
            z-index: 9999;
            text-align: center;
        `;

        overlay.innerHTML = `
            <div style="padding: 40px; background: #1a1a1a; border-radius: 15px; max-width: 400px;">
                <h2 style="color: #ff6b6b; margin-bottom: 20px;">🚫 Jogo Finalizado</h2>
                <p style="margin-bottom: 20px;">Este jogo já foi finalizado.</p>
                <p style="margin-bottom: 20px;">Para jogar novamente, inicie uma nova partida.</p>
                <p style="color: #888; font-size: 14px;">Redirecionando em 3 segundos...</p>
            </div>
        `;

        document.body.appendChild(overlay);
    }

    // Configurar proteção contra botão voltar
    setupBackButtonProtection() {
        // Detectar navegação via botão voltar
        window.addEventListener('pageshow', (event) => {
            if (event.persisted || performance.navigation.type === 2) {
                console.log('🔙 Acesso via botão voltar detectado');
                
                // Verificar se jogo já foi finalizado E é navegação via voltar
                if (this.isGameEnded() && performance.navigation.type === 2) {
                    console.log('🚫 Bloqueando acesso - jogo já finalizado');
                    this.blockGameAccess();
                }
            }
        });

        // Adicionar estado ao histórico para detectar voltar
        history.pushState({ gameAccessControl: true }, '');
        
        window.addEventListener('popstate', (event) => {
            if (this.isGameEnded()) {
                console.log('🔙 Tentativa de voltar em jogo finalizado');
                event.preventDefault();
                this.blockGameAccess();
                return false;
            }
        });
    }

    // Detectar navegação de páginas
    setupPageNavigationDetection() {
        // Interceptar beforeunload para marcar saída
        window.addEventListener('beforeunload', () => {
            if (sessionStorage.getItem(this.gameStateKey) === 'active') {
                console.log('📤 Usuário saindo da página do jogo');
            }
        });
    }

    // Redirecionar para home
    redirectToHome() {
        console.log('🏠 Redirecionando para home...');
        
        // Determinar URL baseado no tipo de jogo
        const currentUrl = window.location.href;
        const base = window.__NS_BASE || ((window.location.pathname === '/Sabway' || window.location.pathname.indexOf('/Sabway/') === 0) ? '/Sabway' : '');
        let redirectUrl = base + '/';
        
        if (currentUrl.includes('/presell/')) {
            // Para presell, voltar para lista de jogos ou home
            redirectUrl = base + '/';
        } else if (currentUrl.includes('/play/')) {
            // Para jogo real, voltar para seleção de jogo
            redirectUrl = base + '/games/subway';
        }

        // Limpar sessão antes de redirecionar
        this.clearSession();
        
        window.location.href = redirectUrl;
    }

    // Limpar dados da sessão
    clearSession() {
        sessionStorage.removeItem(this.sessionKey);
        sessionStorage.removeItem(this.gameStateKey);
        console.log('🧹 Sessão de jogo limpa');
    }

    // Método para chamar quando jogo for finalizado (vitória/derrota)
    gameFinished() {
        this.endGameSession();
        
        // Adicionar um pequeno delay antes de redirecionar para garantir que o estado seja salvo
        setTimeout(() => {
            console.log('🏁 Jogo finalizado, preparando redirecionamento...');
        }, 100);
    }
}

// Instanciar controle global
window.gameSessionControl = new GameSessionControl();

// Detectar quando jogo realmente inicia (após carregamento completo)
window.addEventListener('load', () => {
    const isBackNavigation = performance.navigation.type === 2;
    
    // Se não é navegação via voltar, sempre iniciar nova sessão
    if (!isBackNavigation) {
        console.log('🆕 Carregamento direto - iniciando nova sessão');
        window.gameSessionControl.clearSession();
        window.gameSessionControl.startGameSession();
    } else if (!sessionStorage.getItem('subway_game_state')) {
        // Se é navegação via voltar mas não há estado, permitir nova sessão
        window.gameSessionControl.startGameSession();
    }
});

console.log('✅ Game Session Control inicializado'); 