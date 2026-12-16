/**
 * Barbearia Impedidos - Sistema de Gestão PWA
 * Versão: 3.0 (Correção Crítica de Backup/Restore)
 * Lógica: Offline-first com localStorage
 */

// 1. ESTADO INICIAL
const initialData = {
    caixa: 0,
    estoque: [],
    movimentacoes: [],
    atendimentos: [],
    colaboradores: [],
    clientes: [],
    pendencias: [],
    config: { fundoReservaPerc: 0.05, comissaoPerc: 0.50 }
};

// Carregar dados ou iniciar novo
let db = JSON.parse(localStorage.getItem('impedidos_db')) || initialData;

// 2. FUNÇÃO DE SALVAMENTO
function saveDB() {
    localStorage.setItem('impedidos_db', JSON.stringify(db));
    renderAll();
}

// 3. GESTÃO DE BACKUP (CORREÇÃO SOLICITADA)

/**
 * EXPORTAÇÃO (BAIXAR)
 * Gera um arquivo JSON para o usuário salvar localmente.
 */
function exportarBackupJSON() {
    try {
        const dataStr = JSON.stringify(db, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        const dataAtual = new Date().toISOString().split('T')[0];
        link.download = `backup_barbearia_${dataAtual}.json`;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        console.log("Backup gerado com sucesso.");
    } catch (error) {
        alert("Erro ao gerar arquivo de backup.");
        console.error(error);
    }
}

/**
 * IMPORTAÇÃO (RESTAURAR)
 * Lê um arquivo selecionado e substitui os dados atuais.
 */
function importarBackupJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            
            // Validação básica de estrutura
            if (importedData && typeof importedData === 'object') {
                // Mescla os dados para garantir que campos novos existam
                db = { ...initialData, ...importedData };
                localStorage.setItem('impedidos_db', JSON.stringify(db));
                
                alert("Dados restaurados com sucesso! O sistema será reiniciado.");
                location.reload();
            } else {
                throw new Error("Formato inválido");
            }
        } catch (err) {
            alert("Erro: O arquivo selecionado não é um backup válido da Barbearia.");
            console.error(err);
        }
    };
    reader.readAsText(file);
}

// 4. LÓGICA DE NEGÓCIO (RESUMO)

function registrarVenda(item, valor, tipoPagamento, clienteId = null) {
    // Segurança contra valores negativos
    if (valor <= 0) return alert("Valor inválido.");

    const novaMov = {
        id: Date.now(),
        data: new Date().toISOString(),
        descricao: item,
        valor: parseFloat(valor),
        tipo: tipoPagamento, // 'dinheiro', 'pix', 'cartao', 'fiado'
        clienteId: clienteId
    };

    if (tipoPagamento === 'fiado') {
        if (!clienteId) return alert("Selecione um cliente para fiado.");
        db.pendencias.push({ ...novaMov, status: 'pendente' });
    } else {
        db.caixa += novaMov.valor;
    }

    db.movimentacoes.push(novaMov);
    saveDB();
}

// 5. RENDERIZAÇÃO (EXEMPLO DE VINCULAÇÃO DE BOTÕES)

function initApp() {
    // Vincular botões de Backup
    const btnBaixar = document.getElementById('btnBaixarBackup');
    if (btnBaixar) {
        btnBaixar.onclick = exportarBackupJSON;
    }

    const inputImportar = document.getElementById('inputImportarBackup');
    if (inputImportar) {
        inputImportar.onchange = importarBackupJSON;
    }

    renderAll();
}

function renderAll() {
    // Aqui entram as funções de renderização de cada aba (Caixa, Estoque, etc.)
    console.log("Interface atualizada.");
}

// Iniciar
window.onload = initApp;
