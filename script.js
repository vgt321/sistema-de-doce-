// ========================================
// SCRIPT.JS - Lógica Principal da Aplicação
// ========================================

// ========================================
// VARIÁVEIS GLOBAIS
// ========================================
let saborEmEdicao = null;

// ========================================
// INICIALIZAÇÃO
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    // Inicializa dados de exemplo se necessário
    Database.inicializarDadosExemplo();
    
    // Carrega as configurações
    carregarConfiguracoes();
    
    // Carrega os dados iniciais
    atualizarDashboard();
    carregarTabelaEstoque();
    carregarTabelaVendas();
    carregarRelatorios();
    popularSelectSabores();
    
    // Inicializa event listeners
    inicializarEventListeners();
    
    // Define data atual nos filtros
    const hoje = new Date().toISOString().split('T')[0];
    document.getElementById('dataFim').value = hoje;
    
    // NOVO: Verifica estoque baixo ao carregar
    verificarEstoqueBaixoAoIniciar();
    
    // NOVO: Verifica estoque a cada 30 segundos
    setInterval(verificarEstoqueBaixo, 30000);
});

// ========================================
// EVENT LISTENERS
// ========================================
function inicializarEventListeners() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => alternarTab(btn.dataset.tab));
    });
    
    // Botões principais
    document.getElementById('btnAdicionarSabor').addEventListener('click', abrirModalSabor);
    document.getElementById('btnRegistrarVenda').addEventListener('click', registrarVenda);
    document.getElementById('btnFiltrarVendas').addEventListener('click', filtrarVendas);
    
    // Modal
    document.getElementById('closeModal').addEventListener('click', fecharModal);
    document.getElementById('btnCancelar').addEventListener('click', fecharModal);
    document.getElementById('btnSalvarSabor').addEventListener('click', salvarSabor);
    
    // Busca e filtros
    document.getElementById('searchSabor').addEventListener('input', filtrarTabelaEstoque);
    document.getElementById('filterCategoria').addEventListener('change', filtrarTabelaEstoque);
    
    // Venda - atualizar valor ao mudar sabor ou quantidade
    document.getElementById('vendaSabor').addEventListener('change', atualizarValorVenda);
    document.getElementById('vendaQuantidade').addEventListener('input', atualizarValorVenda);
    
    // Configurações
    document.getElementById('configEstoqueMinimo').addEventListener('change', salvarConfiguracoes);
    document.getElementById('btnExportarDados').addEventListener('click', exportarDados);
    document.getElementById('btnImportarDados').addEventListener('click', () => {
        document.getElementById('importFile').click();
    });
    document.getElementById('importFile').addEventListener('change', importarDados);
    document.getElementById('btnLimparDados').addEventListener('click', limparDados);
    
    // Fechar modal ao clicar fora
    document.getElementById('modalSabor').addEventListener('click', (e) => {
        if (e.target.id === 'modalSabor') {
            fecharModal();
        }
    });
}

// ========================================
// NAVEGAÇÃO E TABS
// ========================================
function alternarTab(tabId) {
    // Remove active de todos os botões e conteúdos
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    // Adiciona active no botão e conteúdo selecionado
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(tabId).classList.add('active');
    
    // Atualiza dados específicos da tab
    if (tabId === 'relatorios') {
        carregarRelatorios();
    } else if (tabId === 'vendas') {
        carregarTabelaVendas();
    }
}

// ========================================
// DASHBOARD (HEADER STATS)
// ========================================
function atualizarDashboard() {
    const sabores = Database.getSabores();
    const vendas = Database.getVendas();
    const resumo = Database.getResumoFinanceiro(vendas);
    
    // Total de sabores
    document.getElementById('totalSabores').textContent = sabores.length;
    
    // Estoque total
    const estoqueTotal = sabores.reduce((total, sabor) => 
        total + parseInt(sabor.quantidade), 0
    );
    document.getElementById('estoqueTotal').textContent = estoqueTotal;
    
    // Lucro total
    document.getElementById('lucroTotal').textContent = 
        Database.formatarMoeda(resumo.lucroTotal);
}

// ========================================
// GESTÃO DE ESTOQUE
// ========================================
function carregarTabelaEstoque() {
    const sabores = Database.getSabores();
    const tbody = document.getElementById('tabelaEstoque');
    
    if (sabores.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">📦</div>
                        <h3>Nenhum sabor cadastrado</h3>
                        <p>Clique em "Adicionar Sabor" para começar</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = sabores.map(sabor => {
        const margem = Database.calcularMargem(sabor.precoCusto, sabor.precoVenda);
        const config = Database.getConfig();
        const estoqueClass = sabor.quantidade <= config.estoqueMinimo ? 'badge-danger' : 
                            sabor.quantidade <= config.estoqueMinimo * 2 ? 'badge-warning' : 
                            'badge-success';
        
        return `
            <tr>
                <td><strong>${sabor.nome}</strong></td>
                <td><span class="badge badge-${sabor.categoria.toLowerCase()}">${sabor.categoria}</span></td>
                <td><span class="badge ${estoqueClass}">${sabor.quantidade}</span></td>
                <td>${Database.formatarMoeda(sabor.precoCusto)}</td>
                <td>${Database.formatarMoeda(sabor.precoVenda)}</td>
                <td><strong>${margem}%</strong></td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-sm btn-edit" onclick="editarSabor('${sabor.id}')">
                            ✏️ Editar
                        </button>
                        <button class="btn btn-sm btn-delete" onclick="confirmarExclusaoSabor('${sabor.id}')">
                            🗑️ Excluir
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filtrarTabelaEstoque() {
    const busca = document.getElementById('searchSabor').value.toLowerCase();
    const categoria = document.getElementById('filterCategoria').value;
    const sabores = Database.getSabores();
    
    const saboresFiltrados = sabores.filter(sabor => {
        const matchBusca = sabor.nome.toLowerCase().includes(busca);
        const matchCategoria = !categoria || sabor.categoria === categoria;
        return matchBusca && matchCategoria;
    });
    
    const tbody = document.getElementById('tabelaEstoque');
    
    if (saboresFiltrados.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <h3>Nenhum resultado encontrado</h3>
                        <p>Tente ajustar os filtros de busca</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = saboresFiltrados.map(sabor => {
        const margem = Database.calcularMargem(sabor.precoCusto, sabor.precoVenda);
        const config = Database.getConfig();
        const estoqueClass = sabor.quantidade <= config.estoqueMinimo ? 'badge-danger' : 
                            sabor.quantidade <= config.estoqueMinimo * 2 ? 'badge-warning' : 
                            'badge-success';
        
        return `
            <tr>
                <td><strong>${sabor.nome}</strong></td>
                <td><span class="badge badge-${sabor.categoria.toLowerCase()}">${sabor.categoria}</span></td>
                <td><span class="badge ${estoqueClass}">${sabor.quantidade}</span></td>
                <td>${Database.formatarMoeda(sabor.precoCusto)}</td>
                <td>${Database.formatarMoeda(sabor.precoVenda)}</td>
                <td><strong>${margem}%</strong></td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-sm btn-edit" onclick="editarSabor('${sabor.id}')">
                            ✏️ Editar
                        </button>
                        <button class="btn btn-sm btn-delete" onclick="confirmarExclusaoSabor('${sabor.id}')">
                            🗑️ Excluir
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ========================================
// MODAL DE SABOR
// ========================================
function abrirModalSabor() {
    saborEmEdicao = null;
    document.getElementById('modalTitle').textContent = 'Adicionar Sabor';
    document.getElementById('formSabor').reset();
    document.getElementById('modalSabor').classList.add('active');
}

function editarSabor(id) {
    const sabor = Database.buscarSaborPorId(id);
    if (!sabor) return;
    
    saborEmEdicao = id;
    document.getElementById('modalTitle').textContent = 'Editar Sabor';
    
    // Preenche o formulário
    document.getElementById('saborNome').value = sabor.nome;
    document.getElementById('saborCategoria').value = sabor.categoria;
    document.getElementById('saborQuantidade').value = sabor.quantidade;
    document.getElementById('saborCusto').value = sabor.precoCusto;
    document.getElementById('saborVenda').value = sabor.precoVenda;
    
    document.getElementById('modalSabor').classList.add('active');
}

function fecharModal() {
    document.getElementById('modalSabor').classList.remove('active');
    document.getElementById('formSabor').reset();
    saborEmEdicao = null;
}

function salvarSabor() {
    const nome = document.getElementById('saborNome').value.trim();
    const categoria = document.getElementById('saborCategoria').value;
    const quantidade = parseInt(document.getElementById('saborQuantidade').value);
    const precoCusto = parseFloat(document.getElementById('saborCusto').value);
    const precoVenda = parseFloat(document.getElementById('saborVenda').value);
    
    // Validação
    if (!nome || !categoria) {
        mostrarToast('Por favor, preencha todos os campos obrigatórios', 'error');
        return;
    }
    
    const dadosSabor = {
        nome,
        categoria,
        quantidade,
        precoCusto,
        precoVenda
    };
    
    const validacao = Database.validarSabor(dadosSabor);
    if (!validacao.valido) {
        mostrarToast(validacao.mensagem, 'error');
        return;
    }
    
    // Salva ou atualiza
    if (saborEmEdicao) {
        Database.atualizarSabor(saborEmEdicao, dadosSabor);
        mostrarToast('Sabor atualizado com sucesso!', 'success');
    } else {
        Database.adicionarSabor(dadosSabor);
        mostrarToast('Sabor adicionado com sucesso!', 'success');
    }
    
    // Atualiza interface
    fecharModal();
    carregarTabelaEstoque();
    popularSelectSabores();
    atualizarDashboard();
    
    // Verifica se o estoque está baixo
    verificarEstoqueBaixo();
}

function confirmarExclusaoSabor(id) {
    const sabor = Database.buscarSaborPorId(id);
    if (!sabor) return;
    
    if (confirm(`Deseja realmente excluir o sabor "${sabor.nome}"?`)) {
        Database.removerSabor(id);
        mostrarToast('Sabor excluído com sucesso!', 'success');
        carregarTabelaEstoque();
        popularSelectSabores();
        atualizarDashboard();
    }
}

// ========================================
// GESTÃO DE VENDAS
// ========================================
function popularSelectSabores() {
    const sabores = Database.getSabores();
    const select = document.getElementById('vendaSabor');
    
    select.innerHTML = '<option value="">Selecione um sabor</option>' +
        sabores.filter(s => s.quantidade > 0)
            .map(sabor => `
                <option value="${sabor.id}" 
                        data-preco="${sabor.precoVenda}"
                        data-custo="${sabor.precoCusto}"
                        data-estoque="${sabor.quantidade}">
                    ${sabor.nome} - ${sabor.categoria} (Estoque: ${sabor.quantidade})
                </option>
            `).join('');
}

function atualizarValorVenda() {
    const select = document.getElementById('vendaSabor');
    const quantidade = parseInt(document.getElementById('vendaQuantidade').value) || 0;
    const valorInput = document.getElementById('vendaValor');
    
    if (select.value) {
        const option = select.options[select.selectedIndex];
        const preco = parseFloat(option.dataset.preco);
        const estoque = parseInt(option.dataset.estoque);
        
        if (quantidade > estoque) {
            mostrarToast(`Estoque insuficiente! Disponível: ${estoque}`, 'error');
            document.getElementById('vendaQuantidade').value = estoque;
            return;
        }
        
        const valorTotal = preco * quantidade;
        valorInput.value = Database.formatarMoeda(valorTotal);
    } else {
        valorInput.value = '';
    }
}

function registrarVenda() {
    const saborId = document.getElementById('vendaSabor').value;
    const quantidade = parseInt(document.getElementById('vendaQuantidade').value);
    
    if (!saborId || !quantidade || quantidade <= 0) {
        mostrarToast('Selecione um sabor e quantidade válida', 'error');
        return;
    }
    
    const sabor = Database.buscarSaborPorId(saborId);
    if (!sabor) {
        mostrarToast('Sabor não encontrado', 'error');
        return;
    }
    
    if (quantidade > sabor.quantidade) {
        mostrarToast('Estoque insuficiente!', 'error');
        return;
    }
    
    // Calcula valores
    const valorTotal = sabor.precoVenda * quantidade;
    const custoTotal = sabor.precoCusto * quantidade;
    const lucro = valorTotal - custoTotal;
    
    // Registra venda
    const venda = {
        saborId: sabor.id,
        saborNome: sabor.nome,
        categoria: sabor.categoria,
        quantidade,
        precoUnitario: sabor.precoVenda,
        valorTotal,
        custoTotal,
        lucro
    };
    
    Database.registrarVenda(venda);
    
    // Limpa formulário e atualiza
    document.getElementById('vendaSabor').value = '';
    document.getElementById('vendaQuantidade').value = 1;
    document.getElementById('vendaValor').value = '';
    
    mostrarToast('Venda registrada com sucesso!', 'success');
    
    carregarTabelaVendas();
    popularSelectSabores();
    carregarTabelaEstoque();
    atualizarDashboard();
    
    // Verifica se o estoque ficou baixo após a venda
    verificarEstoqueBaixo();
}

function carregarTabelaVendas() {
    const vendas = Database.getVendas();
    const tbody = document.getElementById('tabelaVendas');
    
    if (vendas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">💰</div>
                        <h3>Nenhuma venda registrada</h3>
                        <p>As vendas aparecerão aqui após serem registradas</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    // Ordena por data mais recente
    const vendasOrdenadas = [...vendas].sort((a, b) => 
        new Date(b.dataHora) - new Date(a.dataHora)
    );
    
    tbody.innerHTML = vendasOrdenadas.map(venda => `
        <tr>
            <td>${Database.formatarDataHora(venda.dataHora)}</td>
            <td>
                <strong>${venda.saborNome}</strong><br>
                <small>${venda.categoria}</small>
            </td>
            <td>${venda.quantidade}</td>
            <td>${Database.formatarMoeda(venda.valorTotal)}</td>
            <td><strong style="color: var(--success-color)">${Database.formatarMoeda(venda.lucro)}</strong></td>
            <td>
                <button class="btn btn-sm btn-delete" onclick="confirmarEstornoVenda('${venda.id}')">
                    ↩️ Estornar
                </button>
            </td>
        </tr>
    `).join('');
}

function filtrarVendas() {
    const dataInicio = document.getElementById('dataInicio').value;
    const dataFim = document.getElementById('dataFim').value;
    
    const vendas = Database.filtrarVendasPorPeriodo(dataInicio, dataFim);
    const tbody = document.getElementById('tabelaVendas');
    
    if (vendas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <h3>Nenhuma venda no período selecionado</h3>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    const vendasOrdenadas = [...vendas].sort((a, b) => 
        new Date(b.dataHora) - new Date(a.dataHora)
    );
    
    tbody.innerHTML = vendasOrdenadas.map(venda => `
        <tr>
            <td>${Database.formatarDataHora(venda.dataHora)}</td>
            <td>
                <strong>${venda.saborNome}</strong><br>
                <small>${venda.categoria}</small>
            </td>
            <td>${venda.quantidade}</td>
            <td>${Database.formatarMoeda(venda.valorTotal)}</td>
            <td><strong style="color: var(--success-color)">${Database.formatarMoeda(venda.lucro)}</strong></td>
            <td>
                <button class="btn btn-sm btn-delete" onclick="confirmarEstornoVenda('${venda.id}')">
                    ↩️ Estornar
                </button>
            </td>
        </tr>
    `).join('');
}

function confirmarEstornoVenda(id) {
    if (confirm('Deseja realmente estornar esta venda? O estoque será devolvido.')) {
        Database.removerVenda(id);
        mostrarToast('Venda estornada com sucesso!', 'success');
        
        carregarTabelaVendas();
        popularSelectSabores();
        carregarTabelaEstoque();
        atualizarDashboard();
        carregarRelatorios();
    }
}

// ========================================
// RELATÓRIOS
// ========================================
function carregarRelatorios() {
    const vendas = Database.getVendas();
    const resumo = Database.getResumoFinanceiro(vendas);
    
    // Resumo Financeiro
    document.getElementById('relatorioReceita').textContent = 
        Database.formatarMoeda(resumo.receitaTotal);
    document.getElementById('relatorioCusto').textContent = 
        Database.formatarMoeda(resumo.custoTotal);
    document.getElementById('relatorioLucro').textContent = 
        Database.formatarMoeda(resumo.lucroTotal);
    document.getElementById('relatorioMargem').textContent = 
        resumo.margemMedia + '%';
    
    // Top 5 Sabores
    const topSabores = Database.getTopSabores(5);
    const topContainer = document.getElementById('topSabores');
    
    if (topSabores.length === 0) {
        topContainer.innerHTML = '<p style="color: var(--gray)">Nenhuma venda registrada ainda</p>';
    } else {
        topContainer.innerHTML = topSabores.map((item, index) => `
            <div class="top-item">
                <div>
                    <strong>${index + 1}. ${item.sabor}</strong><br>
                    <small>${item.quantidade} unidades vendidas</small>
                </div>
                <strong>${Database.formatarMoeda(item.receita)}</strong>
            </div>
        `).join('');
    }
    
    // Estoque Baixo
    const estoqueBaixo = Database.getSaboresEstoqueBaixo();
    const estoqueContainer = document.getElementById('estoqueBaixo');
    
    if (estoqueBaixo.length === 0) {
        estoqueContainer.innerHTML = '<p style="color: var(--success-color)">✓ Todos os estoques estão adequados</p>';
    } else {
        estoqueContainer.innerHTML = estoqueBaixo.map(sabor => `
            <div class="alerta-item">
                <div>
                    <strong>${sabor.nome}</strong><br>
                    <small>${sabor.categoria}</small>
                </div>
                <strong>${sabor.quantidade} unidades</strong>
            </div>
        `).join('');
    }
    
    // Vendas por Categoria
    const vendasCategoria = Database.getVendasPorCategoria();
    const categoriaContainer = document.getElementById('vendasCategoria');
    
    if (Object.keys(vendasCategoria).length === 0) {
        categoriaContainer.innerHTML = '<p style="color: var(--gray)">Nenhuma venda registrada ainda</p>';
    } else {
        categoriaContainer.innerHTML = Object.entries(vendasCategoria).map(([categoria, dados]) => `
            <div class="categoria-item">
                <div>
                    <strong>${categoria}</strong><br>
                    <small>${dados.quantidade} unidades</small>
                </div>
                <strong>${Database.formatarMoeda(dados.receita)}</strong>
            </div>
        `).join('');
    }
}

// ========================================
// CONFIGURAÇÕES
// ========================================
function carregarConfiguracoes() {
    const config = Database.getConfig();
    document.getElementById('configEstoqueMinimo').value = config.estoqueMinimo;
}

function salvarConfiguracoes() {
    const estoqueMinimo = parseInt(document.getElementById('configEstoqueMinimo').value);
    
    const config = {
        estoqueMinimo,
        moeda: 'BRL',
        formatoData: 'DD/MM/YYYY'
    };
    
    Database.setConfig(config);
    mostrarToast('Configurações salvas com sucesso!', 'success');
    
    // Atualiza displays que dependem da configuração
    carregarTabelaEstoque();
    carregarRelatorios();
}

function exportarDados() {
    const dados = Database.exportarDados();
    const json = JSON.stringify(dados, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `doceria-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    mostrarToast('Dados exportados com sucesso!', 'success');
}

function importarDados(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const dados = JSON.parse(e.target.result);
            
            if (confirm('Importar dados irá substituir todos os dados atuais. Deseja continuar?')) {
                const sucesso = Database.importarDados(dados);
                
                if (sucesso) {
                    mostrarToast('Dados importados com sucesso!', 'success');
                    
                    // Recarrega toda a interface
                    carregarTabelaEstoque();
                    carregarTabelaVendas();
                    carregarRelatorios();
                    popularSelectSabores();
                    atualizarDashboard();
                } else {
                    mostrarToast('Erro ao importar dados. Verifique o arquivo.', 'error');
                }
            }
        } catch (error) {
            mostrarToast('Arquivo inválido. Verifique o formato.', 'error');
        }
    };
    
    reader.readAsText(file);
    event.target.value = '';
}

function limparDados() {
    if (confirm('ATENÇÃO: Isso irá apagar TODOS os dados do sistema. Esta ação não pode ser desfeita. Deseja continuar?')) {
        if (confirm('Tem certeza absoluta? Todos os sabores, vendas e configurações serão perdidos!')) {
            Database.limparTodosDados();
            mostrarToast('Todos os dados foram limpos', 'info');
            
            // Recarrega a página
            setTimeout(() => {
                location.reload();
            }, 1500);
        }
    }
}

// ========================================
// UTILITÁRIOS
// ========================================
function mostrarToast(mensagem, tipo = 'info') {
    // Remove toasts anteriores
    const toastExistente = document.querySelector('.toast');
    if (toastExistente) {
        toastExistente.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.textContent = mensagem;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Torna funções disponíveis globalmente para uso inline no HTML
window.editarSabor = editarSabor;
window.confirmarExclusaoSabor = confirmarExclusaoSabor;
window.confirmarEstornoVenda = confirmarEstornoVenda;

// ========================================
// SISTEMA DE NOTIFICAÇÕES DE ESTOQUE BAIXO
// ========================================

/**
 * Verifica estoque baixo ao iniciar o sistema
 */
function verificarEstoqueBaixoAoIniciar() {
    const saboresBaixos = Database.getSaboresEstoqueBaixo();
    
    if (saboresBaixos.length > 0) {
        setTimeout(() => {
            mostrarNotificacaoEstoqueBaixo(saboresBaixos);
        }, 1000);
    }
}

/**
 * Verifica estoque baixo periodicamente
 */
function verificarEstoqueBaixo() {
    const saboresBaixos = Database.getSaboresEstoqueBaixo();
    
    if (saboresBaixos.length > 0) {
        mostrarNotificacaoEstoqueBaixo(saboresBaixos);
    }
}

/**
 * Mostra notificação de estoque baixo
 */
function mostrarNotificacaoEstoqueBaixo(sabores) {
    // Remove notificação anterior se existir
    const notifAnterior = document.querySelector('.notificacao-estoque');
    if (notifAnterior) {
        notifAnterior.remove();
    }
    
    // Cria a notificação
    const notificacao = document.createElement('div');
    notificacao.className = 'notificacao-estoque';
    
    const titulo = sabores.length === 1 ? 
        '⚠️ 1 Produto com Estoque Baixo!' : 
        `⚠️ ${sabores.length} Produtos com Estoque Baixo!`;
    
    const listaSabores = sabores.map(sabor => 
        `<li><strong>${sabor.nome}</strong> - Restam apenas ${sabor.quantidade} unidades</li>`
    ).join('');
    
    notificacao.innerHTML = `
        <div class="notificacao-header">
            <strong>${titulo}</strong>
            <button class="notificacao-close" onclick="fecharNotificacao()">✕</button>
        </div>
        <div class="notificacao-body">
            <p>Os seguintes produtos precisam de reposição:</p>
            <ul>${listaSabores}</ul>
        </div>
        <div class="notificacao-footer">
            <button class="btn-notif btn-primary-notif" onclick="irParaEstoque()">
                📦 Ver Estoque
            </button>
            <button class="btn-notif btn-secondary-notif" onclick="fecharNotificacao()">
                OK, Entendi
            </button>
        </div>
    `;
    
    document.body.appendChild(notificacao);
    
    // Som de alerta (opcional - navegador pode bloquear)
    try {
        reproducirSomAlerta();
    } catch (e) {
        console.log('Som de alerta bloqueado pelo navegador');
    }
    
    // Auto-fechar após 15 segundos
    setTimeout(() => {
        if (document.querySelector('.notificacao-estoque')) {
            fecharNotificacao();
        }
    }, 15000);
}

/**
 * Fecha a notificação de estoque
 */
function fecharNotificacao() {
    const notificacao = document.querySelector('.notificacao-estoque');
    if (notificacao) {
        notificacao.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            notificacao.remove();
        }, 300);
    }
}

/**
 * Vai para a aba de estoque
 */
function irParaEstoque() {
    fecharNotificacao();
    alternarTab('estoque');
    
    // Scroll suave para o topo
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

/**
 * Reproduz som de alerta
 */
function reproducirSomAlerta() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

// Torna funções disponíveis globalmente
window.fecharNotificacao = fecharNotificacao;
window.irParaEstoque = irParaEstoque;