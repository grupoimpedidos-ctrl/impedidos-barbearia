// ============================================================================
// IMPEDIDOS BARBEARIA - SISTEMA COMPLETO DE GESTÃO & OPERAÇÃO (app.js)
// ============================================================================

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(regs) {
    regs.forEach(function(reg) { reg.unregister(); });
  }).catch(function() {});
}

const STORAGE_KEY = 'impedidos_barbearia_full_v1';

const defaultState = {
  lojaAberta: false,
  operadorAtual: 'João Vitor Rodriguez da Silva',
  fundoTroco: 150.00,
  sinucaInicial: 0,
  colaboradores: [
    { id: 1, nome: 'João Vitor Rodriguez da Silva', cargo: 'Operador / Barbeiro', comissao: 50 },
    { id: 2, nome: 'Renan Vitor', cargo: 'Barbeiro', comissao: 50 },
    { id: 3, nome: 'Janelson', cargo: 'Barbeiro', comissao: 50 },
    { id: 4, nome: 'Bruno Ferreira Gomes', cargo: 'Barbeiro', comissao: 50 }
  ],
  servicos: [
    { id: 1, nome: '01 - Corte Degradê', valor: 35.00 },
    { id: 2, nome: '01 - Corte Máquina e Tesoura', valor: 30.00 },
    { id: 3, nome: 'Corte Navalhado', valor: 35.00 },
    { id: 4, nome: 'Corte Navalhado + Alisamento (Graxa)', valor: 65.00 },
    { id: 5, nome: 'Sobrancelha', valor: 10.00 },
    { id: 6, nome: 'Barba', valor: 25.00 },
    { id: 7, nome: 'Corte Infantil', valor: 25.00 }
  ],
  produtos: [
    { id: 1, nome: 'Nenhum Produto', custo: 0, venda: 0, qtd: 999, min: 0 },
    { id: 2, nome: 'Ficha de Sinuca', custo: 0, venda: 1.98, qtd: 999, min: 0 },
    { id: 3, nome: 'Cerveja Brahma Chopp 269 ml', custo: 2.50, venda: 5.00, qtd: 5, min: 6 },
    { id: 4, nome: 'Cerveja Amstel 269 ml', custo: 2.50, venda: 5.00, qtd: 6, min: 6 },
    { id: 5, nome: 'Água com Gás Cristal', custo: 1.10, venda: 2.50, qtd: 10, min: 5 },
    { id: 6, nome: 'Água com Gás Indaiá', custo: 1.10, venda: 2.50, qtd: 10, min: 5 },
    { id: 7, nome: 'Água sem Gás Lebrinha', custo: 1.00, venda: 2.00, qtd: 3, min: 5 },
    { id: 8, nome: 'Energético Gatorade Uva 500ml', custo: 5.50, venda: 10.00, qtd: 2, min: 4 },
    { id: 9, nome: 'Refrigerante Coca-Cola 220 ml', custo: 2.10, venda: 4.00, qtd: 6, min: 6 },
    { id: 10, nome: 'Pomada Barba Macho 155 g', custo: 14.00, venda: 28.00, qtd: 4, min: 2 }
  ],
  movimentacoes: [],
  saidas: [],
  pendencias: [],
  contaCliente: [],
  diarioEquipe: [],
  conferenciasEstoque: [],
  reservas: {
    reposicaoEstoque: 0,
    fundoInvestimento: 0
  },
  seqMov: 1135
};

function $(id) {
  return document.getElementById(id);
}

function bindEvent(id, event, handler) {
  var el = $(id);
  if (el) {
    el.addEventListener(event, handler);
  }
}

function setText(id, text) {
  var el = $(id);
  if (el) el.textContent = text;
}

function setHtml(id, html) {
  var el = $(id);
  if (el) el.innerHTML = html;
}

function sanitizeState(raw) {
  var base = JSON.parse(JSON.stringify(defaultState));
  if (!raw || typeof raw !== 'object') return base;
  var res = raw.reservas || {};

  return {
    lojaAberta: Boolean(raw.lojaAberta),
    operadorAtual: (typeof raw.operadorAtual === 'string' && raw.operadorAtual.trim()) ? raw.operadorAtual : base.operadorAtual,
    fundoTroco: Number(raw.fundoTroco) || 0,
    sinucaInicial: Number(raw.sinucaInicial) || 0,
    colaboradores: (Array.isArray(raw.colaboradores) && raw.colaboradores.length > 0) ? raw.colaboradores : base.colaboradores,
    servicos: (Array.isArray(raw.servicos) && raw.servicos.length > 0) ? raw.servicos : base.servicos,
    produtos: (Array.isArray(raw.produtos) && raw.produtos.length > 0) ? raw.produtos : base.produtos,
    movimentacoes: Array.isArray(raw.movimentacoes) ? raw.movimentacoes : [],
    saidas: Array.isArray(raw.saidas) ? raw.saidas : [],
    pendencias: Array.isArray(raw.pendencias) ? raw.pendencias : [],
    contaCliente: Array.isArray(raw.contaCliente) ? raw.contaCliente : [],
    diarioEquipe: Array.isArray(raw.diarioEquipe) ? raw.diarioEquipe : [],
    conferenciasEstoque: Array.isArray(raw.conferenciasEstoque) ? raw.conferenciasEstoque : [],
    reservas: {
      reposicaoEstoque: Number(res.reposicaoEstoque) || 0,
      fundoInvestimento: Number(res.fundoInvestimento) || 0
    },
    seqMov: Number(raw.seqMov) || 1135
  };
}

function loadInitialState() {
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return sanitizeState(null);
    return sanitizeState(JSON.parse(saved));
  } catch (err) {
    return sanitizeState(null);
  }
}

var state = loadInitialState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    alert('Atenção: memória do navegador cheia. Baixe um backup JSON.');
  }
  renderAll();
}

function fmtMoney(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function nowStr() {
  return new Date().toLocaleString('pt-BR');
}

function nextMovCode() {
  state.seqMov = (state.seqMov || 1135) + 1;
  return '#MOV-' + state.seqMov;
}

function genCode(prefix) {
  return prefix + '-' + Math.random().toString(36).substring(2, 10).toUpperCase();
}

function fmtDataIsoParaBr(iso) {
  if (!iso) return nowStr();
  try {
    var d = new Date(iso);
    if (!isNaN(d.getTime())) return d.toLocaleString('pt-BR');
  } catch (e) {}
  return String(iso);
}

// ============================================================================
// CONVERSOR EXATO PARA O FORMATO barbearia-backup (1).json
// ============================================================================
function converterBackupBarbearia(oldData) {
  var novoState = sanitizeState(null);
  var seq = 1135;

  // 1. Barbeiros / Colaboradores
  if (Array.isArray(oldData.barbeiros) && oldData.barbeiros.length > 0) {
    var mapeados = oldData.barbeiros.map(function(b, idx) {
      return {
        id: Number(b.id) || (Date.now() + idx),
        nome: b.nome || ('Barbeiro ' + (idx + 1)),
        cargo: b.cargo || 'Barbeiro',
        comissao: Number(b.comissaoServico !== undefined ? b.comissaoServico : (b.comissao !== undefined ? b.comissao : 50))
      };
    });
    var nomesNovos = {};
    mapeados.forEach(function(m) { nomesNovos[m.nome.toLowerCase()] = true; });
    var restantes = novoState.colaboradores.filter(function(c) { return !nomesNovos[c.nome.toLowerCase()]; });
    novoState.colaboradores = mapeados.concat(restantes);
    novoState.operadorAtual = mapeados[0].nome;
  }

  // 2. Serviços
  if (Array.isArray(oldData.servicos) && oldData.servicos.length > 0) {
    novoState.servicos = oldData.servicos.map(function(s, idx) {
      var val = s.precoRegular !== undefined ? s.precoRegular : (s.preco !== undefined ? s.preco : s.valor);
      return {
        id: Number(s.id) || (idx + 1),
        nome: s.nome || ('Serviço ' + (idx + 1)),
        valor: Number(val || 0)
      };
    });
  }

  // 3. Produtos
  if (Array.isArray(oldData.produtos) && oldData.produtos.length > 0) {
    var baseProdutos = [
      { id: 1, nome: 'Nenhum Produto', custo: 0, venda: 0, qtd: 999, min: 0 },
      { id: 2, nome: 'Ficha de Sinuca', custo: 0, venda: 1.98, qtd: 999, min: 0 }
    ];
    var prodsConvertidos = oldData.produtos
      .filter(function(p) {
        var n = String(p.nome || '').toLowerCase();
        return n.indexOf('nenhum produto') === -1 && n.indexOf('ficha de sinuca') === -1;
      })
      .map(function(p, idx) {
        var custo = p.precoCusto !== undefined ? p.precoCusto : p.custo;
        var venda = p.precoVenda !== undefined ? p.precoVenda : (p.venda !== undefined ? p.venda : p.preco);
        var qtd = p.estoqueAtual !== undefined ? p.estoqueAtual : (p.estoque !== undefined ? p.estoque : p.qtd);
        var min = p.estoqueMinimo !== undefined ? p.estoqueMinimo : p.min;
        return {
          id: idx + 3,
          nome: p.nome || ('Produto ' + (idx + 1)),
          custo: Number(custo || 0),
          venda: Number(venda || 0),
          qtd: Number(qtd || 0),
          min: Number(min !== undefined ? min : 2)
        };
      });
    novoState.produtos = baseProdutos.concat(prodsConvertidos);
  }

  // 4. Turnos
  if (Array.isArray(oldData.turnos)) {
    oldData.turnos.forEach(function(t, tIdx) {
      var operador = t.barbeiroAbertura || t.operador || novoState.operadorAtual;
      var dataAbertura = fmtDataIsoParaBr(t.dataAbertura || t.abertura);
      var fundo = Number(t.valorAbertura !== undefined ? t.valorAbertura : (t.fundoTroco || 0));

      if (t.status === 'ABERTO') {
        novoState.lojaAberta = true;
        novoState.operadorAtual = operador;
        novoState.fundoTroco = fundo;
      }

      seq++;
      novoState.movimentacoes.unshift({
        id: Date.now() + tIdx * 1000,
        codigo: '#MOV-' + seq,
        tipo: 'ABRIR LOJA',
        descricao: 'Abertura de Turno · Fundo de Troco ' + fmtMoney(fundo),
        cliente: '-',
        barbeiro: operador,
        operador: operador,
        pagamento: 'Dinheiro',
        bruto: fundo,
        taxa: 0,
        liquido: fundo,
        data: dataAbertura
      });

      if (Array.isArray(t.atendimentos)) {
        t.atendimentos.forEach(function(at, aIdx) {
          seq++;
          var bruto = Number(at.valorTotal !== undefined ? at.valorTotal : (at.valor || 0));
          var taxa = Number(at.taxa || 0);
          var liquido = Number(at.valorLiquido !== undefined ? at.valorLiquido : (bruto - taxa));
          var barb = at.barbeiroNome || at.barbeiro || operador;
          novoState.movimentacoes.unshift({
            id: Date.now() + tIdx * 1000 + aIdx + 1,
            codigo: '#MOV-' + seq,
            tipo: 'ATENDIMENTO',
            descricao: at.servicoNome || at.descricao || 'Atendimento',
            valorServico: bruto,
            valorProduto: 0,
            cliente: at.clienteNome || at.cliente || 'Cliente Balcão',
            barbeiro: barb,
            operador: operador,
            pagamento: at.formaPagamento || at.pagamento || 'Dinheiro',
            bruto: bruto,
            taxa: taxa,
            liquido: liquido,
            data: fmtDataIsoParaBr(at.dataHora || at.data || t.dataAbertura)
          });
        });
      }

      if (Array.isArray(t.vendasProdutos)) {
        t.vendasProdutos.forEach(function(vp, vIdx) {
          seq++;
          var qtd = Number(vp.quantidade || 1);
          var bruto = Number(vp.valorTotal !== undefined ? vp.valorTotal : (Number(vp.valorUnitario || 0) * qtd));
          var barb = vp.barbeiroNome || operador;
          novoState.movimentacoes.unshift({
            id: Date.now() + tIdx * 1000 + 300 + vIdx,
            codigo: '#MOV-' + seq,
            tipo: 'VENDA',
            descricao: qtd + 'x ' + (vp.produtoNome || vp.nome || 'Produto'),
            valorServico: 0,
            valorProduto: bruto,
            cliente: vp.clienteNome || 'Cliente Balcão',
            barbeiro: barb,
            operador: operador,
            pagamento: vp.formaPagamento || 'Dinheiro',
            bruto: bruto,
            taxa: 0,
            liquido: bruto,
            data: fmtDataIsoParaBr(vp.dataHora || vp.data || t.dataAbertura)
          });
        });
      }

      if (Array.isArray(t.retiradas)) {
        t.retiradas.forEach(function(ret, rIdx) {
          seq++;
          var val = Number(ret.valor || 0);
          var colab = ret.barbeiroNome || ret.responsavel || operador;
          var desc = ret.motivo || ret.descricao || 'Retirada de caixa';
          var dt = fmtDataIsoParaBr(ret.dataHora || ret.data || t.dataAbertura);

          novoState.saidas.unshift({
            id: Date.now() + tIdx * 1000 + 600 + rIdx,
            codigo: '#MOV-' + seq,
            categoria: ret.tipo || 'Retirada / Sangria',
            colaborador: colab,
            desc: desc,
            valor: val,
            operador: operador,
            data: dt
          });

          novoState.movimentacoes.unshift({
            id: Date.now() + tIdx * 1000 + 700 + rIdx,
            codigo: '#MOV-' + seq,
            tipo: 'RETIRADA / SAÍDA',
            descricao: (ret.tipo || 'Retirada') + ' · ' + desc + ' (' + colab + ')',
            cliente: '-',
            barbeiro: colab,
            operador: operador,
            pagamento: 'Dinheiro',
            bruto: -val,
            taxa: 0,
            liquido: -val,
            data: dt
          });
        });
      }

      if (Array.isArray(t.consumoInterno)) {
        t.consumoInterno.forEach(function(ci, cIdx) {
          seq++;
          var val = Number(ci.valorTotal !== undefined ? ci.valorTotal : (ci.valor || 0));
          var colab = ci.barbeiroNome || operador;
          var desc = (ci.quantidade || 1) + 'x ' + (ci.produtoNome || 'Consumo Interno');
          novoState.saidas.unshift({
            id: Date.now() + tIdx * 1000 + 800 + cIdx,
            codigo: '#MOV-' + seq,
            categoria: 'Consumo Interno',
            colaborador: colab,
            desc: desc,
            valor: val,
            operador: operador,
            data: fmtDataIsoParaBr(ci.dataHora || t.dataAbertura)
          });
        });
      }
    });
  }

  // 5. Auditoria
  if (oldData.auditoria && typeof oldData.auditoria === 'object') {
    var aud = oldData.auditoria;
    var dtAud = fmtDataIsoParaBr(aud.dataRevisao || aud.data);

    if (Array.isArray(aud.divergenciasCaixa)) {
      aud.divergenciasCaixa.forEach(function(dc, idx) {
        novoState.pendencias.unshift({
          id: Date.now() + 9000 + idx,
          codigo: genCode('OC'),
          status: aud.status === 'REVISADO' ? 'RESOLVIDA / APLICADA' : 'ABERTA / EM ANÁLISE',
          categoria: 'AUDITORIA DE CAIXA',
          assunto: (dc.tipo || 'Divergência') + ' (' + (dc.formaPagamento || 'Caixa') + '): ' + (dc.observacao || '') + ' · Diferença: ' + fmtMoney(dc.diferenca),
          colaborador: novoState.operadorAtual,
          valor: Math.abs(Number(dc.diferenca || 0)),
          data: dtAud
        });
      });
    }

    if (Array.isArray(aud.divergenciasEstoque)) {
      aud.divergenciasEstoque.forEach(function(de, idx) {
        novoState.pendencias.unshift({
          id: Date.now() + 9500 + idx,
          codigo: genCode('OC'),
          status: aud.status === 'REVISADO' ? 'RESOLVIDA / APLICADA' : 'ABERTA / EM ANÁLISE',
          categoria: 'AUDITORIA DE ESTOQUE',
          assunto: (de.produtoNome || 'Produto') + ' · Esperado: ' + (de.esperado !== undefined ? de.esperado : '-') + ' · Contado: ' + (de.contado !== undefined ? de.contado : '-') + ' · Diferença: ' + (de.diferenca || 0),
          colaborador: novoState.operadorAtual,
          valor: 0,
          data: dtAud
        });
      });
    }
  }

  novoState.seqMov = seq;
  return sanitizeState(novoState);
}

// ============================================================================
// CÁLCULOS E NAVEGAÇÃO
// ============================================================================
function atualizarValorComandaPreview() {
  var srvEl = $('cmdServico');
  var prodEl = $('cmdProduto');
  var valCmdEl = $('cmdValorComanda');
  var valPagoEl = $('cmdValorPago');
  if (!srvEl || !prodEl || !valCmdEl || !valPagoEl) return;

  var srvId = Number(srvEl.value);
  var prodId = Number(prodEl.value);
  var srv = state.servicos.find(function(s) { return s.id === srvId; });
  var prod = state.produtos.find(function(p) { return p.id === prodId; });
  var total = (srv ? Number(srv.valor) : 0) + (prod ? Number(prod.venda) : 0);
  valCmdEl.value = total.toFixed(2);
  valPagoEl.value = total.toFixed(2);
}

function calcularComissaoColaborador(nomeColab) {
  var colab = state.colaboradores.find(function(c) { return c.nome === nomeColab; }) || { comissao: 50 };
  var atendimentos = state.movimentacoes.filter(function(m) {
    return m.barbeiro === nomeColab && Number(m.bruto) > 0 && String(m.tipo || '').indexOf('ABRIR') === -1;
  });
  var brutoServicos = atendimentos.reduce(function(s, m) {
    return s + Number(m.valorServico !== undefined ? m.valorServico : 0);
  }, 0);
  var comissaoServicos = Number((brutoServicos * (Number(colab.comissao) / 100)).toFixed(2));

  var vales = state.saidas
    .filter(function(s) { return s.colaborador === nomeColab && String(s.categoria || '').indexOf('Adiantamento') !== -1; })
    .reduce(function(s, v) { return s + Number(v.valor || 0); }, 0);

  var consumos = state.saidas
    .filter(function(s) { return s.colaborador === nomeColab && String(s.categoria || '').indexOf('Adiantamento') === -1; })
    .reduce(function(s, v) { return s + Number(v.valor || 0); }, 0);

  var liquidoReceber = Number((comissaoServicos - vales - consumos).toFixed(2));
  return {
    brutoServicos: brutoServicos,
    comissaoServicos: comissaoServicos,
    vales: vales,
    consumos: consumos,
    liquidoReceber: liquidoReceber,
    pct: colab.comissao
  };
}

function switchAdmView(viewId) {
  document.querySelectorAll('.view-section').forEach(function(sec) { sec.classList.remove('active'); });
  document.querySelectorAll('.menu-item').forEach(function(btn) { btn.classList.remove('active'); });
  var target = $(viewId);
  if (target) target.classList.add('active');
  var btn = document.querySelector('.menu-item[data-view="' + viewId + '"]');
  if (btn) btn.classList.add('active');
}

// ============================================================================
// RENDERIZAÇÃO GERAL
// ============================================================================
function renderAll() {
  try {
    var stPill = $('topStatusLoja');
    if (stPill) {
      stPill.textContent = state.lojaAberta ? 'LOJA ABERTA' : 'LOJA FECHADA';
      stPill.className = state.lojaAberta ? 'status-pill' : 'status-pill fechado';
    }
    setText('topResponsavel', 'OPERADOR: ' + String(state.operadorAtual || '').toUpperCase());

    var pendAbertas = state.pendencias.filter(function(p) { return String(p.status || '').indexOf('RESOLVIDA') === -1; });
    setText('topQtdPendencias', String(pendAbertas.length));

    var colabOpts = state.colaboradores.map(function(c) {
      return '<option value="' + c.nome + '">' + c.nome + '</option>';
    }).join('');

    ['cxOperador', 'saidaColaborador', 'cmdBarbeiro', 'comisColaborador', 'pendColab'].forEach(function(id) {
      var el = $(id);
      if (el) {
        var prev = el.value;
        el.innerHTML = colabOpts;
        if (prev && state.colaboradores.some(function(c) { return c.nome === prev; })) el.value = prev;
      }
    });

    var srvEl = $('cmdServico');
    if (srvEl) {
      var prevSrv = srvEl.value;
      srvEl.innerHTML = state.servicos.map(function(s) {
        return '<option value="' + s.id + '">' + s.nome + ' - ' + fmtMoney(s.valor) + '</option>';
      }).join('');
      if (prevSrv) srvEl.value = prevSrv;
    }

    var prodEl = $('cmdProduto');
    if (prodEl) {
      var prevProd = prodEl.value;
      prodEl.innerHTML = state.produtos.map(function(p) {
        return '<option value="' + p.id + '">' + p.nome + (Number(p.venda) > 0 ? ' (' + fmtMoney(p.venda) + ')' : '') + '</option>';
      }).join('');
      if (prevProd) prodEl.value = prevProd;
    }

    var entradas = state.movimentacoes.filter(function(m) {
      return Number(m.bruto) > 0 && String(m.tipo || '').indexOf('ABRIR') === -1;
    });
    var totalVendas = entradas.reduce(function(s, m) { return s + Number(m.bruto || 0); }, 0);
    var totalServicos = entradas.reduce(function(s, m) { return s + Number(m.valorServico || 0); }, 0);
    var totalProdutos = entradas.reduce(function(s, m) { return s + Number(m.valorProduto || 0); }, 0);
    var totalRetiradas = state.saidas.reduce(function(s, x) { return s + Number(x.valor || 0); }, 0);

    var entradasDinheiro = entradas
      .filter(function(m) { return String(m.pagamento || '') === 'Dinheiro'; })
      .reduce(function(s, m) { return s
