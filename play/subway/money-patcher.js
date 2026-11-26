// Money Patcher para Subway Surfers - Substitui a lÃ³gica de conversÃ£o de moedas
// Intercepta e modifica o cÃ¡lculo: t.coins * coinRate

(function() {
    'use strict';
    
    console.log('ðŸ’° Money Patcher iniciado para Subway Surfers...');
    
    // FunÃ§Ã£o de conversÃ£o personalizada
    function customMoneyCalculation(coins) {
        if (typeof coinRateType === 'undefined' || typeof coinRateValue === 'undefined') {
            console.warn('âš ï¸ ConfiguraÃ§Ãµes nÃ£o definidas, usando padrÃ£o');
            return parseFloat(coins * 0.01);
        }
        
        let result = 0;
        
        if (coinRateType === 'fixed') {
            // Taxa fixa: cada moeda vale X reais
            result = coins * coinRateValue;
        } else if (coinRateType === 'percentage') {
            // Porcentagem: cada moeda vale X% do valor apostado
            if (typeof bet !== 'undefined' && bet > 0) {
                const coinValue = (coinRateValue / 100) * bet;
                result = coins * coinValue;
            } else {
                result = coins * 0.01; // Fallback
            }
        } else {
            result = coins * 0.01; // Fallback
        }
        
        console.log(`ðŸ’° ConversÃ£o: ${coins} moedas â†’ R$ ${result.toFixed(2)} (${coinRateType}: ${coinRateValue})`);
        return parseFloat(result);
    }
    
    // Interceptar a variÃ¡vel global coinRate
    Object.defineProperty(window, 'coinRate', {
        get: function() {
            // Retornar um valor que serÃ¡ usado na multiplicaÃ§Ã£o
            if (coinRateType === 'fixed') {
                return coinRateValue;
            } else if (coinRateType === 'percentage') {
                if (typeof bet !== 'undefined' && bet > 0) {
                    return (coinRateValue / 100) * bet;
                }
            }
            return 0.01; // Fallback
        },
        set: function(value) {
            console.log('ðŸ”§ Tentativa de definir coinRate ignorada:', value);
        },
        configurable: false,
        enumerable: true
    });
    
    // Interceptar todas as funÃ§Ãµes parseFloat para capturar cÃ¡lculos de moedas
    const originalParseFloat = window.parseFloat;
    window.parseFloat = function(value) {
        const result = originalParseFloat(value);
        
        // Verificar se Ã© um cÃ¡lculo de moedas (heurÃ­stica)
        if (typeof value === 'string' && value.includes('*')) {
            const stack = new Error().stack;
            if (stack && stack.includes('bundle')) {
                console.log('ðŸŽ¯ parseFloat interceptado:', value, 'â†’', result);
            }
        }
        
        return result;
    };
    
    // Interceptar Number para capturar conversÃµes
    const originalNumber = window.Number;
    window.Number = function(value) {
        const result = originalNumber(value);
        
        // Log conversÃµes que podem ser de moedas
        if (typeof value === 'string' && value.includes('.') && parseFloat(value) < 100) {
            console.log('ðŸ”¢ Number() interceptado:', value, 'â†’', result);
        }
        
        return result;
    };
    
    // Copiar propriedades estÃ¡ticas do Number original
    Object.getOwnPropertyNames(originalNumber).forEach(prop => {
        if (prop !== 'length' && prop !== 'name' && prop !== 'prototype') {
            try {
                window.Number[prop] = originalNumber[prop];
            } catch (e) {
                // Ignorar propriedades nÃ£o configurÃ¡veis
            }
        }
    });
    
    // Observer para detectar mudanÃ§as no DOM que podem indicar atualizaÃ§Ãµes de valores
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'characterData' || mutation.type === 'childList') {
                const target = mutation.target;
                let element = target.nodeType === Node.TEXT_NODE ? target.parentElement : target;
                
                if (element && element.className) {
                    const className = element.className.toString();
                    const text = element.textContent || '';
                    
                    // Detectar elementos que podem conter valores monetÃ¡rios
                    if ((className.includes('meta') || className.includes('ganho') || className.includes('money')) && 
                        text.match(/[\d.,]+/)) {
                        
                        console.log('ðŸ’± Elemento monetÃ¡rio atualizado:', className, text);
                        
                        // Tentar recalcular se encontrarmos um padrÃ£o conhecido
                        const matches = text.match(/([\d.,]+)/g);
                        if (matches) {
                            matches.forEach(match => {
                                const value = parseFloat(match.replace(',', '.'));
                                if (value > 0 && value < 10000) {
                                    console.log(`ðŸ’° Valor detectado: ${value}`);
                                }
                            });
                        }
                    }
                }
            }
        });
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
    });
    
    // FunÃ§Ã£o para tentar patchear scripts jÃ¡ carregados
    function patchExistingScripts() {
        // Verificar se existem objetos globais do jogo
        const gameObjects = ['app', 'Game', 'PIXI', 'createjs'];
        
        gameObjects.forEach(objName => {
            if (window[objName]) {
                console.log(`ðŸŽ® Objeto do jogo detectado: ${objName}`);
                
                // Tentar encontrar e modificar funÃ§Ãµes relacionadas a dinheiro
                try {
                    const obj = window[objName];
                    if (typeof obj === 'object') {
                        // Procurar por propriedades que podem conter lÃ³gica de moedas
                        Object.keys(obj).forEach(key => {
                            if (key.toLowerCase().includes('money') || 
                                key.toLowerCase().includes('coin') || 
                                key.toLowerCase().includes('cash')) {
                                console.log(`ðŸ’° Propriedade relacionada a dinheiro encontrada: ${objName}.${key}`);
                            }
                        });
                    }
                } catch (e) {
                    console.log(`âŒ Erro ao analisar ${objName}:`, e.message);
                }
            }
        });
    }
    
    // Executar patch apÃ³s um delay para garantir que os scripts foram carregados
    setTimeout(patchExistingScripts, 2000);
    
    // Expor funÃ§Ã£o personalizada globalmente
    window.customMoneyCalculation = customMoneyCalculation;
    
    console.log('âœ… Money Patcher carregado com sucesso!');
    console.log(`ðŸ“Š ConfiguraÃ§Ã£o: ${coinRateType} = ${coinRateValue}${coinRateType === 'percentage' ? '%' : ''}`);
    
})(); 