// Speed Injector para Subway Surfers Unity WebGL
console.log('🚀 Speed Injector carregado...');

// Aguardar o jogo carregar
window.addEventListener('load', function() {
    console.log('🎮 Página carregada, iniciando Speed Injector...');
    
    // Função para injetar velocidade
    function injectSpeed() {
        try {
            // Método 1: Tentar acessar o objeto Unity
            if (window.unityInstance) {
                console.log('🔧 Unity instance encontrada, tentando modificar velocidade...');
                window.unityInstance.SendMessage('GameManager', 'SetPlayerSpeed', window.playerSpeed || 30);
            }
            
            // Método 2: Modificar configurações globais
            if (window.gameConfig) {
                console.log('🔧 Game config encontrada, modificando...');
                window.gameConfig.playerSpeed = window.playerSpeed || 30;
                window.gameConfig.speed = window.playerSpeed || 30;
            }
            
            // Método 3: Forçar através de configurações internas
            if (window.Module && window.Module.ccall) {
                console.log('🔧 Module encontrado, usando ccall...');
                try {
                    window.Module.ccall('SetPlayerSpeed', null, ['number'], [window.playerSpeed || 30]);
                } catch (e) {
                    console.log('ccall não disponível:', e.message);
                }
            }
            
            // Método 4: Interceptar e modificar valores relacionados à velocidade
            const originalSetInterval = window.setInterval;
            window.setInterval = function(callback, delay) {
                if (delay === 16 || delay === 33) { // Common game loop intervals
                    const wrappedCallback = function() {
                        // Tentar modificar velocidade antes da execução do frame
                        if (window.playerSpeed && window.gameSpeed !== window.playerSpeed) {
                            window.gameSpeed = window.playerSpeed;
                            console.log('🔧 Velocidade modificada via interceptação:', window.playerSpeed);
                        }
                        return callback.apply(this, arguments);
                    };
                    return originalSetInterval.call(this, wrappedCallback, delay);
                }
                return originalSetInterval.apply(this, arguments);
            };
            
            console.log('✅ Speed Injector aplicado com sucesso!');
            
        } catch (error) {
            console.error('❌ Erro no Speed Injector:', error);
        }
    }
    
    // Executar injeção imediatamente e a cada 5 segundos
    injectSpeed();
    setInterval(injectSpeed, 5000);
    
    // Também executar quando o jogo for focado
    window.addEventListener('focus', injectSpeed);
});

// Método 5: Interceptar canvas e modificar velocidade via animationFrame
function interceptAnimationFrame() {
    const originalRAF = window.requestAnimationFrame;
    window.requestAnimationFrame = function(callback) {
        const wrappedCallback = function(timestamp) {
            if (window.playerSpeed && window.currentGameSpeed !== window.playerSpeed) {
                window.currentGameSpeed = window.playerSpeed;
                console.log('🔧 Velocidade atualizada via AnimationFrame:', window.playerSpeed);
            }
            return callback(timestamp);
        };
        return originalRAF.call(this, wrappedCallback);
    };
}

interceptAnimationFrame();

console.log('🚀 Speed Injector inicializado e pronto!'); 