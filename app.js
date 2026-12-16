/* 
   BARBEARIA IMPEDIDOS - CORE ENGINE v4.0
   Sistema Offline-First com Persistência LocalStorage
*/

// --- ESTADO INICIAL E GESTÃO DE DADOS ---
const initialData = {
    caixa: 0,
    estoque: [],
    movimentacoes: [],
    colaboradores: [
        { id: 1, nome: "Colaborador 1", comissao: 50, saldo: 0 },
        { id: 2, nome: "Colaborador 2", comissao: 50, saldo: 0 }
    ],
    config: {
        fundoReservaPct: 5,
        fundoReservaAcumulado: 0
    },
    contasClientes: [] // Estrutura para Fiados
};

let db = JSON.parse(localStorage.getItem('impedidos_db')) || initialData;

function saveDB() {
    localStorage.setItem('impedidos_db', JSON.stringify(db));
    renderAll();
}

// --- UTILITÁRIOS ---
const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

// --- FUNÇÕES DE BACKUP (CORRIGIDAS) ---
window.exportarBackupJSON = function() {
    try {
        const dataStr = JSON.stringify(db, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `backup_impedidos_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (e) {
        alert("Erro ao gerar arquivo de backup.");
    }
};

window.importarBackupJSON = function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            
            // Merge inteligente: preserva campos novos se o backup for antigo
            db = { ...initialData, ...imported };
            
            localStorage.setItem('impedidos_db', JSON.stringify(db));
            alert("Backup restaurado com sucesso!");
            location.reload(); 
        } catch (err) {
            alert("Erro: Arquivo JSON inválido ou corrompido.");
        }
    };
    reader.readAsText(file);
};

// --- GESTÃO FINANCEIRA ---
window.registrarVenda = function(valor, tipo, colaboradorId, fiado = false, clienteNome = "") {
    if (valor <= 0) return alert("Valor inválido");

    const valorLiquidoReserva = valor * (db.config.fundoReservaPct / 100);
    const valorParaDividir = valor - valorLiquidoReserva;
    const comissao = valorParaDividir * 0.5; // 50% padrão

    if (fiado) {
        // Lógica de Fiado (Conta Cliente)
        db.contasClientes.push({
            cliente: clienteNome,
            valor: valor,
            data: new Date().toLocaleDateString(),
            pago: false
        });
        db.movimentacoes.push({ 
            tipo: 'VENDA_FIADO', 
            valor, 
            descricao: `Fiado: ${clienteNome}`, 
            data: new Date().toISOString() 
        });
    } else {
        // Venda em Dinheiro/Pix
        db.caixa += valorParaDividir;
        db.config.fundoReservaAcumulado += valorLiquidoReserva;
        
        db.movimentacoes.push({ 
            tipo: 'RECEITA', 
            valor: valorParaDividir, 
            descricao: `Venda ${tipo}`, 
            data: new Date().toISOString() 
        });
    }

    // Atualiza saldo do colaborador (independente de ser fiado ou não, para controle)
    const colab = db.colaboradores.find(c => c.id == colaboradorId);
    if (colab) colab.saldo += comissao;

    saveDB();
};

// --- GESTÃO DE ESTOQUE ---
window.ajustarEstoque = function(produtoId, qtd) {
    const prod = db.estoque.find(p => p.id === produtoId);
    if (prod) {
        if (prod.quantidade + qtd < 0) {
            alert("Estoque insuficiente!");
            return false;
        }
        prod.quantidade += qtd;
        saveDB();
        return true;
    }
    return false;
};

// --- RENDERIZAÇÃO ---
function renderAll() {
    // Atualiza KPIs na tela
    const elCaixa = document.getElementById('valorCaixa');
    if (elCaixa) elCaixa.textContent = formatCurrency(db.caixa);

    const elReserva = document.getElementById('valorReserva');
    if (elReserva) elReserva.textContent = formatCurrency(db.config.fundoReservaAcumulado);

    // Renderiza lista de movimentações (proteção contra XSS)
    const lista = document.getElementById('listaMovimentacoes');
    if (lista) {
        lista.innerHTML = '';
        db.movimentacoes.slice(-10).reverse().forEach(mov => {
            const li = document.createElement('li');
            li.className = 'mov-item';
            li.textContent = `${new Date(mov.data).toLocaleTimeString()} - ${mov.descricao}: ${formatCurrency(mov.valor)}`;
            lista.appendChild(li);
        });
    }
}

// Inicialização
window.onload = () => {
    renderAll();
    
    // Bind dos botões de backup se existirem no HTML
    const btnExport = document.getElementById('btnExportar');
    if (btnExport) btnExport.onclick = exportarBackupJSON;

    const inputImport = document.getElementById('fileImportar');
    if (inputImport) inputImport.onchange = importarBackupJSON;
};
