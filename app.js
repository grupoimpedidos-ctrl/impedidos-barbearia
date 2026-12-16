/**
 * SISTEMA BARBEARIA IMPEDIDOS - V2 (OFFLINE-FIRST)
 * Versão Consolidada, Segura e com Backup Corrigido
 */

// --- ESTADO INICIAL E PERSISTÊNCIA ---
const DB_NAME = 'impedidos_barbearia_full_v1';

const initialData = {
    caixa: 0,
    fundoReserva: 0,
    estoque: [],
    atendimentos: [],
    colaboradores: [],
    pendencias: [], // Fiados
    clientes: {}, // Conta Cliente { nome: saldo }
    retiradas: [],
    logs: []
};

let state = JSON.parse(localStorage.getItem(DB_NAME)) || initialData;

function saveState() {
    localStorage.setItem(DB_NAME, JSON.stringify(state));
    renderAll();
}

// --- UTILITÁRIOS ---
function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

function generateId() {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

// --- LÓGICA DE NEGÓCIO: FINANÇAS E COMISSÕES ---
function registrarVenda(dados) {
    const { tipo, valor, colaboradorId, produtoId, quantidade, eFiado, clienteNome } = dados;
    
    // 1. Validar Estoque se for produto
    if (produtoId) {
        const prod = state.estoque.find(p => p.id === produtoId);
        if (!prod || prod.quantidade < quantidade) {
            alert("Erro: Estoque insuficiente!");
            return false;
        }
        prod.quantidade -= quantidade;
    }

    const valorTotal = parseFloat(valor);
    const comissaoColaborador = valorTotal * 0.50; // 50% Fixo
    const fundoReserva = valorTotal * 0.05; // 5% Fixo
    const lucroLiquidoLoja = valorTotal - comissaoColaborador - fundoReserva;

    const novaMovimentacao = {
        id: generateId(),
        data: new Date().toISOString(),
        tipo,
        valor: valorTotal,
        colaboradorId,
        eFiado,
        clienteNome: eFiado ? clienteNome : null
    };

    if (eFiado) {
        state.pendencias.push({
            id: novaMovimentacao.id,
            cliente: clienteNome,
            valor: valorTotal,
            data: novaMovimentacao.data,
            colaboradorId
        });
    } else {
        state.caixa += lucroLiquidoLoja;
        state.fundoReserva += fundoReserva;
    }

    state.atendimentos.push(novaMovimentacao);
    saveState();
    return true;
}

function quitarFiado(pendenciaId) {
    const index = state.pendencias.findIndex(p => p.id === pendenciaId);
    if (index === -1) return;

    const pendencia = state.pendencias[index];
    const valorTotal = pendencia.valor;
    
    const comissao = valorTotal * 0.50;
    const reserva = valorTotal * 0.05;
    const loja = valorTotal - comissao - reserva;

    state.caixa += loja;
    state.fundoReserva += reserva;
    
    state.pendencias.splice(index, 1);
    
    state.logs.push({
        tipo: 'PAGAMENTO_FIADO',
        valor: valorTotal,
        data: new Date().toISOString()
    });

    saveState();
}

// --- GESTÃO DE ESTOQUE ---
function adicionarProduto(nome, precoVenda, quantidade) {
    state.estoque.push({
        id: generateId(),
        nome,
        preco: parseFloat(precoVenda),
        quantidade: parseInt(quantidade)
    });
    saveState();
}

// --- VIEW RENDERING ---
function renderAll() {
    renderKPIs();
    renderListaEstoque();
    renderPendencias();
    renderComissoes();
}

function renderKPIs() {
    const elCaixa = document.getElementById('valorCaixa');
    const elReserva = document.getElementById('valorReserva');
    if (elCaixa) elCaixa.textContent = formatCurrency(state.caixa);
    if (elReserva) elReserva.textContent = formatCurrency(state.fundoReserva);
}

function renderListaEstoque() {
    const container = document.getElementById('listaEstoque');
    if (!container) return;
    
    container.innerHTML = '';
    state.estoque.forEach(prod => {
        const div = document.createElement('div');
        div.className = 'card-item';
        div.innerHTML = `
            <span><strong>${prod.nome}</strong> (${prod.quantidade} un)</span>
            <span>${formatCurrency(prod.preco)}</span>
        `;
        container.appendChild(div);
    });
}

function renderPendencias() {
    const container = document.getElementById('listaPendencias');
    if (!container) return;

    container.innerHTML = '';
    state.pendencias.forEach(p => {
        const div = document.createElement('div');
        div.className = 'card-item alert';
        div.innerHTML = `
            <span>${p.cliente} - ${formatCurrency(p.valor)}</span>
            <button onclick="quitarFiado('${p.id}')">Quitar</button>
        `;
        container.appendChild(div);
    });
}

function renderComissoes() {
    const container = document.getElementById('tabelaComissoes');
    if (!container) return;

    const resumo = {};
    state.atendimentos.forEach(a => {
        if (!resumo[a.colaboradorId]) resumo[a.colaboradorId] = 0;
        if (!a.eFiado) {
            resumo[a.colaboradorId] += (a.valor * 0.50);
        }
    });

    container.innerHTML = '';
    Object.keys(resumo).forEach(colabId => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>Colaborador ${colabId}</td>
            <td>${formatCurrency(resumo[colabId])}</td>
        `;
        container.appendChild(tr);
    });
}

// --- BACKUP & RESTORE (CORRIGIDO) ---
function exportarDados() {
    try {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", url);
        downloadAnchorNode.setAttribute("download", `backup_barbearia_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
        URL.revokeObjectURL(url);
    } catch (e) {
        alert("Erro ao gerar backup.");
    }
}

function importarDados(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const content = e.target.result;
            if (!content) throw new Error("Arquivo vazio");
            
            const imported = JSON.parse(content);
            
            // Validação mínima da estrutura
            if (typeof imported === 'object' && imported !== null) {
                // Mesclar ou substituir o estado (substituição completa é mais segura para restauração)
                state = { ...initialData, ...imported };
                saveState();
                alert("Backup restaurado com sucesso! O sistema será atualizado.");
                location.reload(); // Recarrega para garantir que todos os componentes leiam o novo estado
            } else {
                throw new Error("Formato inválido");
            }
        } catch (err) {
            console.error("Erro na importação:", err);
            alert("Erro crítico: O arquivo selecionado não é um backup JSON válido da Barbearia.");
        }
    };
    reader.onerror = function() {
        alert("Erro ao ler o arquivo físico.");
    };
    reader.readAsText(file);
    // Limpa o input para permitir importar o mesmo arquivo novamente se necessário
    event.target.value = '';
}

// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', () => {
    renderAll();
    
    // Bind robusto de eventos
    const btnBackup = document.getElementById('btnExportar');
    if (btnBackup) btnBackup.addEventListener('click', exportarDados);
    
    const inputImport = document.getElementById('inputImportar');
    if (inputImport) inputImport.addEventListener('change', importarDados);
});

// Globais
window.quitarFiado = quitarFiado;
window.registrarVenda = registrarVenda;
window.adicionarProduto = adicionarProduto;
window.exportarDados = exportarDados;
window.importarDados = importarDados;
