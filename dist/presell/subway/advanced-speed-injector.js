// Advanced Speed Injector para Subway Surfers Unity WebGL
console.log('🚀 Advanced Speed Injector carregado...');

// Configurações de velocidade
const SPEED_CONFIG = {
    presell: 80,
    real: 10,
    default: 30
};

// Função para sobrescrever propriedades de objeto
function overrideObjectProperty(obj, prop, value) {
    try {
        Object.defineProperty(obj, prop, {
            get: function() { return value; },
            set: function() { return value; },
            configurable: false,
            enumerable: true
        });
        console.log(`🔧 Propriedade ${prop} sobrescrita com valor:`, value);
    } catch (e) {
        console.log(`⚠️ Não foi possível sobrescrever ${prop}:`, e.message);
    }
}

// Injetor principal
function advancedSpeedInject() {
    const targetSpeed = window.playerSpeed || SPEED_CONFIG.default;
    console.log('🎯 Aplicando velocidade:', targetSpeed);
    
    // Método 1: Sobrescrever Math.random para controlar velocidade baseada em randomização
    const originalRandom = Math.random;
    Math.random = function() {
        const result = originalRandom();
        // Se está sendo usado para calcular velocidade, força retornar valor normalizado
        if (typeof Error().stack === 'string' && Error().stack.includes('speed')) {
            return targetSpeed / 100; // Normaliza para 0-1
        }
        return result;
    };
    
    // Método 2: Interceptar WebGL contexts para modificar shaders
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(contextType, ...args) {
        const context = originalGetContext.apply(this, [contextType, ...args]);
        
        if (contextType === 'webgl' || contextType === 'webgl2') {
            console.log('🔧 WebGL context interceptado, aplicando modificações...');
            
            // Interceptar shader compilation
            const originalShaderSource = context.shaderSource;
            context.shaderSource = function(shader, source) {
                // Modificar shaders que possam controlar velocidade
                let modifiedSource = source;
                if (typeof source === 'string') {
                    // Procurar por variáveis relacionadas à velocidade
                    modifiedSource = source.replace(/uniform\s+float\s+u_speed/g, `uniform float u_speed = ${targetSpeed}.0`);
                    modifiedSource = modifiedSource.replace(/uniform\s+float\s+speed/g, `uniform float speed = ${targetSpeed}.0`);
                }
                return originalShaderSource.call(this, shader, modifiedSource);
            };
        }
        
        return context;
    };
    
    // Método 3: Interceptar chamadas para setTimeout/setInterval do Unity
    const originalTimeout = window.setTimeout;
    window.setTimeout = function(callback, delay) {
        if (typeof callback === 'function') {
            const wrappedCallback = function() {
                // Definir velocidade antes de qualquer callback do jogo
                window.gameSpeed = targetSpeed;
                window.currentSpeed = targetSpeed;
                return callback.apply(this, arguments);
            };
            return originalTimeout.call(this, wrappedCallback, delay);
        }
        return originalTimeout.apply(this, arguments);
    };
    
    // Método 4: Monitorar mudanças de URL e reaplciar velocidade
    const originalPushState = history.pushState;
    history.pushState = function() {
        setTimeout(() => advancedSpeedInject(), 100);
        return originalPushState.apply(this, arguments);
    };
    
    // Método 5: Forçar velocidade através de proxies
    if (window.Proxy) {
        window.gameState = new Proxy({}, {
            get(target, prop) {
                if (prop.toLowerCase().includes('speed')) {
                    return targetSpeed;
                }
                return target[prop];
            },
            set(target, prop, value) {
                if (prop.toLowerCase().includes('speed')) {
                    console.log(`🔧 Velocidade interceptada via proxy: ${prop} = ${targetSpeed}`);
                    target[prop] = targetSpeed;
                    return true;
                }
                target[prop] = value;
                return true;
            }
        });
    }
    
    console.log('✅ Advanced Speed Injector aplicado!');
}

// Executar imediatamente
advancedSpeedInject();

// Reexecutar periodicamente
setInterval(advancedSpeedInject, 3000);

// Executar quando a página estiver totalmente carregada
window.addEventListener('load', advancedSpeedInject);

// Executar quando ganhar foco
window.addEventListener('focus', advancedSpeedInject);

console.log('🚀 Advanced Speed Injector inicializado!'); 