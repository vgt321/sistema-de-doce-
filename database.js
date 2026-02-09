// ========================================
// DATABASE.JS - Gerenciamento de Dados com LocalStorage
// ========================================

const Database = {
    // Chaves do LocalStorage
    KEYS: {
        SABORES: 'doceria_sabores',
        VENDAS: 'doceria_vendas',
        CONFIG: 'doceria_config'
    },

    // ========================================
    // MÉTODOS DE SABORES
    // ========================================

    /**
     * Retorna todos os sabores cadastrados
     */
    getSabores() {
        const data = localStorage.getItem(this.KEYS.SABORES);
        return data ? JSON.parse(data) : [];
    },

    /**
     * Salva a lista completa de sabores
     */
    setSabores(sabores) {
        localStorage.setItem(this.KEYS.SABORES, JSON.stringify(sabores));
    },

    /**
     * Adiciona um novo sabor
     */
    adicionarSabor(sabor) {
        const sabores = this.getSabores();
        
        // Gera um ID único
        sabor.id = this.gerarId();
        sabor.dataCriacao = new Date().toISOString();
        
        sabores.push(sabor);
        this.setSabores(sabores);
        
        return sabor;
    },

    /**
     * Atualiza um sabor existente
     */
    atualizarSabor(id, dadosAtualizados) {
        const sabores = this.getSabores();
        const index = sabores.findIndex(s => s.id === id);
        
        if (index !== -1) {
            sabores[index] = { ...sabores[index], ...dadosAtualizados };
            sabores[index].dataAtualizacao = new Date().toISOString();
            this.setSabores(sabores);
            return sabores[index];
        }
        
        return null;
    },

    /**
     * Remove um sabor pelo ID
     */
    removerSabor(id) {
        const sabores = this.getSabores();
        const novosSabores = sabores.filter(s => s.id !== id);
        this.setSabores(novosSabores);
        return novosSabores;
    },

    /**
     * Busca um sabor pelo ID
     */
    buscarSaborPorId(id) {
        const sabores = this.getSabores();
        return sabores.find(s => s.id === id);
    },

    /**
     * Atualiza o estoque de um sabor
     */
    atualizarEstoque(id, quantidade) {
        const sabor = this.buscarSaborPorId(id);
        if (sabor) {
            const novaQuantidade = parseInt(sabor.quantidade) + parseInt(quantidade);
            return this.atualizarSabor(id, { quantidade: novaQuantidade });
        }
        return null;
    },

    // ========================================
    // MÉTODOS DE VENDAS
    // ========================================

    /**
     * Retorna todas as vendas registradas
     */
    getVendas() {
        const data = localStorage.getItem(this.KEYS.VENDAS);
        return data ? JSON.parse(data) : [];
    },

    /**
     * Salva a lista completa de vendas
     */
    setVendas(vendas) {
        localStorage.setItem(this.KEYS.VENDAS, JSON.stringify(vendas));
    },

    /**
     * Registra uma nova venda
     */
    registrarVenda(venda) {
        const vendas = this.getVendas();
        
        // Gera um ID único
        venda.id = this.gerarId();
        venda.dataHora = new Date().toISOString();
        
        vendas.push(venda);
        this.setVendas(vendas);
        
        // Atualiza o estoque
        this.atualizarEstoque(venda.saborId, -venda.quantidade);
        
        return venda;
    },

    /**
     * Remove uma venda (estorna)
     */
    removerVenda(id) {
        const vendas = this.getVendas();
        const venda = vendas.find(v => v.id === id);
        
        if (venda) {
            // Devolve ao estoque
            this.atualizarEstoque(venda.saborId, venda.quantidade);
            
            // Remove a venda
            const novasVendas = vendas.filter(v => v.id !== id);
            this.setVendas(novasVendas);
            
            return novasVendas;
        }
        
        return vendas;
    },

    /**
     * Filtra vendas por período
     */
    filtrarVendasPorPeriodo(dataInicio, dataFim) {
        const vendas = this.getVendas();
        
        if (!dataInicio && !dataFim) {
            return vendas;
        }
        
        return vendas.filter(venda => {
            const dataVenda = new Date(venda.dataHora);
            const inicio = dataInicio ? new Date(dataInicio) : new Date('1970-01-01');
            const fim = dataFim ? new Date(dataFim) : new Date('2999-12-31');
            
            // Ajusta para incluir o dia completo
            fim.setHours(23, 59, 59, 999);
            
            return dataVenda >= inicio && dataVenda <= fim;
        });
    },

    // ========================================
    // MÉTODOS DE CONFIGURAÇÃO
    // ========================================

    /**
     * Retorna as configurações do sistema
     */
    getConfig() {
        const data = localStorage.getItem(this.KEYS.CONFIG);
        return data ? JSON.parse(data) : this.getConfigPadrao();
    },

    /**
     * Salva as configurações
     */
    setConfig(config) {
        localStorage.setItem(this.KEYS.CONFIG, JSON.stringify(config));
    },

    /**
     * Retorna as configurações padrão
     */
    getConfigPadrao() {
        return {
            estoqueMinimo: 10,
            moeda: 'BRL',
            formatoData: 'DD/MM/YYYY'
        };
    },

    // ========================================
    // MÉTODOS DE RELATÓRIOS E ANÁLISES
    // ========================================

    /**
     * Calcula o resumo financeiro
     */
    getResumoFinanceiro(vendas = null) {
        const vendasData = vendas || this.getVendas();
        
        let receitaTotal = 0;
        let custoTotal = 0;
        let lucroTotal = 0;
        
        vendasData.forEach(venda => {
            receitaTotal += venda.valorTotal;
            custoTotal += venda.custoTotal;
            lucroTotal += venda.lucro;
        });
        
        const margemMedia = receitaTotal > 0 
            ? ((lucroTotal / receitaTotal) * 100).toFixed(2) 
            : 0;
        
        return {
            receitaTotal,
            custoTotal,
            lucroTotal,
            margemMedia
        };
    },

    /**
     * Retorna os sabores mais vendidos
     */
    getTopSabores(limite = 5) {
        const vendas = this.getVendas();
        const sabores = this.getSabores();
        
        // Agrupa vendas por sabor
        const vendasPorSabor = {};
        
        vendas.forEach(venda => {
            if (!vendasPorSabor[venda.saborId]) {
                vendasPorSabor[venda.saborId] = {
                    quantidade: 0,
                    receita: 0
                };
            }
            vendasPorSabor[venda.saborId].quantidade += venda.quantidade;
            vendasPorSabor[venda.saborId].receita += venda.valorTotal;
        });
        
        // Cria array com informações dos sabores
        const ranking = Object.keys(vendasPorSabor).map(saborId => {
            const sabor = sabores.find(s => s.id === saborId);
            return {
                sabor: sabor ? sabor.nome : 'Desconhecido',
                categoria: sabor ? sabor.categoria : '',
                quantidade: vendasPorSabor[saborId].quantidade,
                receita: vendasPorSabor[saborId].receita
            };
        });
        
        // Ordena por quantidade vendida
        ranking.sort((a, b) => b.quantidade - a.quantidade);
        
        return ranking.slice(0, limite);
    },

    /**
     * Retorna sabores com estoque baixo
     */
    getSaboresEstoqueBaixo() {
        const config = this.getConfig();
        const sabores = this.getSabores();
        
        return sabores.filter(sabor => 
            parseInt(sabor.quantidade) <= config.estoqueMinimo
        );
    },

    /**
     * Retorna vendas agrupadas por categoria
     */
    getVendasPorCategoria() {
        const vendas = this.getVendas();
        const sabores = this.getSabores();
        
        const categorias = {};
        
        vendas.forEach(venda => {
            const sabor = sabores.find(s => s.id === venda.saborId);
            if (sabor) {
                const categoria = sabor.categoria;
                if (!categorias[categoria]) {
                    categorias[categoria] = {
                        quantidade: 0,
                        receita: 0
                    };
                }
                categorias[categoria].quantidade += venda.quantidade;
                categorias[categoria].receita += venda.valorTotal;
            }
        });
        
        return categorias;
    },

    // ========================================
    // MÉTODOS DE IMPORTAÇÃO/EXPORTAÇÃO
    // ========================================

    /**
     * Exporta todos os dados do sistema
     */
    exportarDados() {
        return {
            sabores: this.getSabores(),
            vendas: this.getVendas(),
            config: this.getConfig(),
            dataExportacao: new Date().toISOString(),
            versao: '1.0.0'
        };
    },

    /**
     * Importa dados para o sistema
     */
    importarDados(dados) {
        try {
            if (dados.sabores) {
                this.setSabores(dados.sabores);
            }
            if (dados.vendas) {
                this.setVendas(dados.vendas);
            }
            if (dados.config) {
                this.setConfig(dados.config);
            }
            return true;
        } catch (error) {
            console.error('Erro ao importar dados:', error);
            return false;
        }
    },

    /**
     * Limpa todos os dados do sistema
     */
    limparTodosDados() {
        localStorage.removeItem(this.KEYS.SABORES);
        localStorage.removeItem(this.KEYS.VENDAS);
        localStorage.removeItem(this.KEYS.CONFIG);
        return true;
    },

    // ========================================
    // MÉTODOS AUXILIARES
    // ========================================

    /**
     * Gera um ID único baseado em timestamp
     */
    gerarId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    /**
     * Formata valor para moeda brasileira
     */
    formatarMoeda(valor) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(valor);
    },

    /**
     * Formata data para padrão brasileiro
     */
    formatarData(dataISO) {
        const data = new Date(dataISO);
        return data.toLocaleDateString('pt-BR');
    },

    /**
     * Formata data e hora para padrão brasileiro
     */
    formatarDataHora(dataISO) {
        const data = new Date(dataISO);
        return data.toLocaleString('pt-BR');
    },

    /**
     * Valida se um objeto sabor está completo
     */
    validarSabor(sabor) {
        const camposObrigatorios = ['nome', 'categoria', 'quantidade', 'precoCusto', 'precoVenda'];
        
        for (let campo of camposObrigatorios) {
            if (!sabor[campo] && sabor[campo] !== 0) {
                return { valido: false, mensagem: `Campo "${campo}" é obrigatório` };
            }
        }
        
        if (parseFloat(sabor.precoVenda) < parseFloat(sabor.precoCusto)) {
            return { 
                valido: false, 
                mensagem: 'Preço de venda não pode ser menor que o preço de custo' 
            };
        }
        
        return { valido: true };
    },

    /**
     * Calcula a margem de lucro
     */
    calcularMargem(precoCusto, precoVenda) {
        if (precoVenda === 0) return 0;
        return (((precoVenda - precoCusto) / precoVenda) * 100).toFixed(2);
    },

    /**
     * Inicializa o banco com dados de exemplo (opcional)
     */
    inicializarDadosExemplo() {
        const sabores = this.getSabores();
        
        if (sabores.length === 0) {
            const saboresExemplo = [
                {
                    nome: 'Chocolate',
                    categoria: 'Dindin',
                    quantidade: 50,
                    precoCusto: 1.50,
                    precoVenda: 3.00
                },
                {
                    nome: 'Morango',
                    categoria: 'Dindin',
                    quantidade: 45,
                    precoCusto: 1.80,
                    precoVenda: 3.50
                },
                {
                    nome: 'Limão',
                    categoria: 'Geladinho',
                    quantidade: 30,
                    precoCusto: 0.80,
                    precoVenda: 2.00
                },
                {
                    nome: 'Coco',
                    categoria: 'Picolé',
                    quantidade: 25,
                    precoCusto: 2.00,
                    precoVenda: 4.00
                },
                {
                    nome: 'Açaí',
                    categoria: 'Sorvete',
                    quantidade: 15,
                    precoCusto: 3.50,
                    precoVenda: 7.00
                }
            ];
            
            saboresExemplo.forEach(sabor => this.adicionarSabor(sabor));
            return true;
        }
        
        return false;
    }
};

// Exporta o Database para uso global
window.Database = Database;