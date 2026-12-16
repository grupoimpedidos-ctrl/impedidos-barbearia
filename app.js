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
      .reduce(function(s, m) { return s + Number(m.liquido || 0); }, 0);

    var saldoGaveta = (state.lojaAberta ? Number(state.fundoTroco || 0) : 0) + entradasDinheiro - totalRetiradas;
    var saldoPix = entradas.filter(function(m) { return String(m.pagamento || '').toLowerCase().indexOf('pix') !== -1; }).reduce(function(s, m) { return s + Number(m.liquido || 0); }, 0);
    var saldoTon = entradas.filter(function(m) {
      var pg = String(m.pagamento || '').toLowerCase();
      return pg.indexOf('ton') !== -1 || pg.indexOf('cart') !== -1;
    }).reduce(function(s, m) { return s + Number(m.liquido || 0); }, 0);
    var saldoMp = entradas.filter(function(m) {
      var pg = String(m.pagamento || '').toLowerCase();
      return pg.indexOf('mp') !== -1 || pg.indexOf('mercado') !== -1;
    }).reduce(function(s, m) { return s + Number(m.liquido || 0); }, 0);

    setText('admVendasTotal', fmtMoney(totalVendas));
    setText('admServicosTotal', fmtMoney(totalServicos));
    setText('admProdutosTotal', fmtMoney(totalProdutos));
    setText('admRetiradasTotal', fmtMoney(totalRetiradas));

    setText('saldoGaveta', fmtMoney(saldoGaveta));
    setText('saldoPix', fmtMoney(saldoPix));
    setText('saldoTon', fmtMoney(saldoTon));
    setText('saldoMp', fmtMoney(saldoMp));

    setHtml('listaMovimentacoes', state.movimentacoes.slice(0, 50).map(function(m) {
      return '<div class="mov-item">' +
        '<div style="display:flex; justify-content:space-between; align-items:center;">' +
          '<strong>' + (m.codigo || '') + ' · ' + (m.tipo || '') + '</strong>' +
          '<span class="badge ' + (Number(m.liquido) >= 0 ? 'badge-green' : 'badge-amber') + '">' + fmtMoney(m.liquido) + '</span>' +
        '</div>' +
        '<div>' + (m.descricao || '') + '</div>' +
        '<div style="color:var(--text-muted); font-size:0.74rem;">' +
          (m.data || '') + ' · Cliente: ' + (m.cliente || '-') + ' · Profissional: ' + (m.barbeiro || '-') + ' · Pgto: ' + (m.pagamento || '-') + ' (Bruto: ' + fmtMoney(m.bruto) + ' | Taxa: -' + fmtMoney(m.taxa) + ')' +
        '</div>' +
      '</div>';
    }).join('') || '<div class="card-sub">Nenhuma movimentação registrada ainda.</div>');

    var prodsReais = state.produtos.filter(function(p) { return Number(p.id) > 2; });
    setHtml('gridConferenciaEstoque', prodsReais.map(function(p) {
      return '<div class="field">' +
        '<label>' + p.nome + ' (Sistema: ' + p.qtd + ')</label>' +
        '<input type="number" class="conf-prod-input" data-id="' + p.id + '" value="' + p.qtd + '" />' +
      '</div>';
    }).join(''));

    setHtml('tabelaEstoque', prodsReais.map(function(p) {
      return '<tr>' +
        '<td>' + p.nome + '</td>' +
        '<td>' + fmtMoney(p.custo) + '</td>' +
        '<td>' + fmtMoney(p.venda) + '</td>' +
        '<td><strong>' + p.qtd + ' un.</strong></td>' +
        '<td>' + p.min + ' un.</td>' +
        '<td>' + (Number(p.qtd) <= Number(p.min) ? '<span class="badge badge-amber">REPOR</span>' : '<span class="badge badge-green">OK</span>') + '</td>' +
      '</tr>';
    }).join(''));

    var valEstoque = prodsReais.reduce(function(s, p) { return s + (Number(p.custo || 0) * Number(p.qtd || 0)); }, 0);
    var valReposicao = prodsReais.reduce(function(s, p) {
      return s + (Number(p.qtd) < Number(p.min) ? (Number(p.min) - Number(p.qtd)) * Number(p.custo || 0) : 0);
    }, 0);
    setText('estValorTotal', fmtMoney(valEstoque));
    setText('estReposicao', fmtMoney(valReposicao));

    var camisEl = $('comisColaborador');
    var colabSel = (camisEl && camisEl.value) || (state.colaboradores[0] && state.colaboradores[0].nome);
    if (colabSel) {
      var c = calcularComissaoColaborador(colabSel);
      setHtml('resumoComissaoCards',
        '<div class="kpi-box"><small>Valor Líquido Final a Receber</small><div class="val blue">' + fmtMoney(c.liquidoReceber) + '</div></div>' +
        '<div class="kpi-box"><small>Serviços (' + c.pct + '% de ' + fmtMoney(c.brutoServicos) + ')</small><div class="val">' + fmtMoney(c.comissaoServicos) + '</div></div>' +
        '<div class="kpi-box"><small>Adiantamentos / Vales</small><div class="val red">-' + fmtMoney(c.vales) + '</div></div>' +
        '<div class="kpi-box"><small>Consumos / Outros</small><div class="val red">-' + fmtMoney(c.consumos) + '</div></div>'
      );
      setHtml('resumoFinanceiroEquipe', '<div><strong>Comissão Acumulada (' + colabSel + '):</strong> ' + fmtMoney(c.liquidoReceber) + '</div>');
    }

    setHtml('gridDreReservas',
      '<div class="kpi-box"><small>Entradas Recebidas</small><div class="val">' + fmtMoney(totalVendas) + '</div></div>' +
      '<div class="kpi-box"><small>Saídas Pagas</small><div class="val red">' + fmtMoney(totalRetiradas) + '</div></div>' +
      '<div class="kpi-box"><small>Caixa Reposição Estoque</small><div class="val blue">' + fmtMoney(state.reservas.reposicaoEstoque) + '</div></div>' +
      '<div class="kpi-box"><small>Fundo Investimento & Consertos (5%)</small><div class="val blue">' + fmtMoney(state.reservas.fundoInvestimento) + '</div></div>'
    );

    var pendHtml = state.pendencias.map(function(p) {
      var resolvida = String(p.status || '').indexOf('RESOLVIDA') !== -1;
      return '<div class="mov-item">' +
        '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">' +
          '<strong>' + (p.codigo || '') + ' · ' + (p.data || '') + ' · ' + (p.colaborador || '') + '</strong>' +
          '<span class="badge ' + (resolvida ? 'badge-green' : 'badge-amber') + '">' + (p.status || 'ABERTA') + '</span>' +
        '</div>' +
        '<div><span class="badge badge-purple">' + (p.categoria || '') + '</span></div>' +
        '<div>' + (p.assunto || '') + '</div>' +
        (!resolvida ? '<div><button type="button" class="btn-sm btn-aprovar-pend" data-id="' + p.id + '">APROVAR E APLICAR NO SISTEMA</button></div>' : '') +
      '</div>';
    }).join('') || '<div class="card-sub">Nenhuma pendência registrada.</div>';

    setHtml('listaPendenciasAdm', pendHtml);
    setHtml('listaPendenciasEquipe', pendHtml);

    setHtml('listaContaCliente', state.contaCliente.map(function(c) {
      return '<div class="mov-item">' +
        '<div style="display:flex; justify-content:space-between; align-items:center;">' +
          '<strong>' + (c.cliente || '') + ' · ' + (c.descricao || '') + '</strong>' +
          '<span class="badge ' + (c.pago ? 'badge-green' : 'badge-amber') + '">' + (c.pago ? 'PAGO' : fmtMoney(c.valor)) + '</span>' +
        '</div>' +
        '<div style="font-size:0.74rem; color:var(--text-muted);">' + (c.data || '') + ' · ' + (c.codigo || '') + '</div>' +
        (!c.pago ? '<div><button type="button" class="btn-sm" data-id="' + c.id + '">DAR BAIXA / RECEBER</button></div>' : '') +
      '</div>';
    }).join('') || '<div class="card-sub">Nenhum saldo em aberto na Conta Cliente.</div>');
  } catch (err) {
    console.error('Erro em renderAll:', err);
  }
}

// ============================================================================
// INICIALIZAÇÃO E EVENTOS DE TODOS OS BOTÕES
// ============================================================================
function initApp() {
  bindEvent('btnTema', 'click', function(e) {
    document.body.classList.toggle('light-theme');
    e.target.textContent = document.body.classList.contains('light-theme') ? 'TEMA ESCURO' : 'TEMA CLARO';
  });

  bindEvent('btnToggleMenu', 'click', function() {
    var menu = $('painelMenuAdm');
    if (menu) menu.classList.toggle('hidden');
  });

  bindEvent('btnAlternarPerfil', 'click', function(e) {
    var adm = $('modoAdm');
    var eq = $('modoEquipe');
    if (!adm || !eq) return;
    if (!adm.classList.contains('hidden')) {
      adm.classList.add('hidden');
      eq.classList.remove('hidden');
      e.target.textContent = 'MODO GESTÃO (ADM)';
    } else {
      eq.classList.add('hidden');
      adm.classList.remove('hidden');
      e.target.textContent = 'MODO EQUIPE';
    }
  });

  document.querySelectorAll('.menu-item').forEach(function(btn) {
    btn.addEventListener('click', function() {
      switchAdmView(btn.dataset.view);
    });
  });

  bindEvent('btnAtalhoComanda', 'click', function() { switchAdmView('view-atendimentos'); });
  bindEvent('btnAtalhoCaixa', 'click', function() { switchAdmView('view-caixa'); });
  bindEvent('btnTopPendencias', 'click', function() { switchAdmView('view-ocorrencias'); });

  document.querySelectorAll('.accordion-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var body = $(btn.dataset.acc);
      if (body) body.classList.toggle('open');
    });
  });

  bindEvent('btnAbrirLoja', 'click', function() {
    if (state.lojaAberta) return alert('A loja já está com turno aberto.');
    var op = ($('cxOperador') && $('cxOperador').value) || state.operadorAtual;
    var troco = parseFloat($('cxTroco') && $('cxTroco').value) || 0;
    var sinuca = parseInt($('cxSinucaIni') && $('cxSinucaIni').value, 10) || 0;

    state.lojaAberta = true;
    state.operadorAtual = op;
    state.fundoTroco = troco;
    state.sinucaInicial = sinuca;

    state.movimentacoes.unshift({
      id: Date.now(),
      codigo: nextMovCode(),
      tipo: 'ABRIR LOJA',
      descricao: 'Abertura de Turno · Fundo de Troco ' + fmtMoney(troco) + ' · Contador Sinuca: ' + sinuca,
      cliente: '-',
      barbeiro: op,
      operador: op,
      pagamento: 'Dinheiro',
      bruto: troco,
      taxa: 0,
      liquido: troco,
      data: nowStr()
    });

    alert('Loja aberta com sucesso!');
    saveState();
  });

  bindEvent('btnPassarCaixa', 'click', function() {
    if (!state.lojaAberta) return alert('Abra o caixa antes de trocar o responsável.');
    var novoOp = ($('cxOperador') && $('cxOperador').value) || state.operadorAtual;
    var anterior = state.operadorAtual;
    state.operadorAtual = novoOp;

    state.movimentacoes.unshift({
      id: Date.now(),
      codigo: nextMovCode(),
      tipo: 'PASSAGEM DE CAIXA',
      descricao: 'Troca de responsável: ' + anterior + ' → ' + novoOp,
      cliente: '-',
      barbeiro: novoOp,
      operador: novoOp,
      pagamento: '-',
      bruto: 0,
      taxa: 0,
      liquido: 0,
      data: nowStr()
    });

    alert('Caixa passado para ' + novoOp + '!');
    saveState();
  });

  bindEvent('btnFecharLoja', 'click', function() {
    if (!state.lojaAberta) return alert('O caixa já está fechado.');
    var op = state.operadorAtual;
    state.lojaAberta = false;

    state.movimentacoes.unshift({
      id: Date.now(),
      codigo: nextMovCode(),
      tipo: 'FECHAMENTO DE CAIXA',
      descricao: 'Turno encerrado por ' + op,
      cliente: '-',
      barbeiro: op,
      operador: op,
      pagamento: '-',
      bruto: 0,
      taxa: 0,
      liquido: 0,
      data: nowStr()
    });

    alert('Caixa fechado com sucesso!');
    saveState();
  });

  bindEvent('btnSalvarConferencia', 'click', function() {
    var inputs = document.querySelectorAll('.conf-prod-input');
    var divergencias = 0;

    inputs.forEach(function(inp) {
      var prodId = Number(inp.dataset.id);
      var contado = parseInt(inp.value, 10);
      var prod = state.produtos.find(function(p) { return p.id === prodId; });
      if (prod && !isNaN(contado)) {
        var diff = contado - prod.qtd;
        if (diff !== 0) {
          divergencias++;
          state.pendencias.unshift({
            id: Date.now() + prodId,
            codigo: genCode('OC'),
            status: 'ABERTA / EM ANÁLISE',
            categoria: 'DIVERGÊNCIA DE ESTOQUE',
            assunto: prod.nome + ' · ESPERADO ' + prod.qtd + ' UN. · CONTADO ' + contado + ' UN. · DIFERENÇA ' + diff + ' UN.',
            colaborador: state.operadorAtual,
            valor: Math.abs(diff * prod.venda),
            data: nowStr()
          });
        }
        prod.qtd = contado;
      }
    });

    alert(divergencias > 0
      ? 'Conferência salva! Foram geradas ' + divergencias + ' pendência(s) de auditoria.'
      : 'Conferência salva sem divergências!');
    saveState();
  });

  bindEvent('btnLancarSaida', 'click', function() {
    var categoria = ($('saidaCategoria') && $('saidaCategoria').value) || 'Retirada';
    var colaborador = ($('saidaColaborador') && $('saidaColaborador').value) || state.operadorAtual;
    var desc = ($('saidaDesc') && $('saidaDesc').value.trim()) || '';
    var valor = parseFloat($('saidaValor') && $('saidaValor').value) || 0;

    if (!desc || valor <= 0) return alert('Informe a descrição e um valor válido para a saída.');

    state.saidas.unshift({
      id: Date.now(),
      codigo: nextMovCode(),
      categoria: categoria,
      colaborador: colaborador,
      desc: desc,
      valor: valor,
      operador: state.operadorAtual,
      data: nowStr()
    });

    state.movimentacoes.unshift({
      id: Date.now() + 1,
      codigo: nextMovCode(),
      tipo: 'RETIRADA / SAÍDA',
      descricao: categoria + ' · ' + desc + ' (' + colaborador + ')',
      cliente: '-',
      barbeiro: colaborador,
      operador: state.operadorAtual,
      pagamento: 'Dinheiro',
      bruto: -valor,
      taxa: 0,
      liquido: -valor,
      data: nowStr()
    });

    if ($('saidaDesc')) $('saidaDesc').value = '';
    if ($('saidaValor')) $('saidaValor').value = '';
    alert('Saída lançada no caixa!');
    saveState();
  });

  bindEvent('cmdServico', 'change', atualizarValorComandaPreview);
  bindEvent('cmdProduto', 'change', atualizarValorComandaPreview);

  bindEvent('btnConfirmarComanda', 'click', function() {
    var cliente = ($('cmdCliente') && $('cmdCliente').value.trim()) || 'Cliente Balcão';
    var barbeiro = ($('cmdBarbeiro') && $('cmdBarbeiro').value) || state.operadorAtual;
    var srvId = Number($('cmdServico') && $('cmdServico').value);
    var prodId = Number($('cmdProduto') && $('cmdProduto').value);
    var pgtoSel = $('cmdPagamento');
    var pagamento = pgtoSel ? pgtoSel.value : 'Dinheiro';
    var taxaPct = (pgtoSel && pgtoSel.selectedIndex >= 0)
      ? (parseFloat(pgtoSel.options[pgtoSel.selectedIndex].dataset.taxa) || 0)
      : 0;

    var valorComanda = parseFloat($('cmdValorComanda') && $('cmdValorComanda').value) || 0;
    var valorPago = parseFloat($('cmdValorPago') && $('cmdValorPago').value) || valorComanda;

    if (valorComanda <= 0) return alert('Selecione um serviço ou produto com valor maior que zero.');

    var srv = state.servicos.find(function(s) { return s.id === srvId; });
    var prod = state.produtos.find(function(p) { return p.id === prodId; });

    if (prod && prod.id > 1 && prod.qtd < 900) {
      prod.qtd = Math.max(0, prod.qtd - 1);
    }

    var taxaValor = Number((valorComanda * (taxaPct / 100)).toFixed(2));
    var liquido = Number((valorComanda - taxaValor).toFixed(2));
    var cod = nextMovCode();

    state.reservas.fundoInvestimento += Number((liquido * 0.05).toFixed(2));

    var descItem = ((srv ? srv.nome : '') + ' ' + (prod && prod.id > 1 ? '+ ' + prod.nome : '')).trim();

    if (pagamento === 'Conta Cliente (Fiado)') {
      state.contaCliente.unshift({
        id: Date.now(),
        codigo: cod,
        cliente: cliente,
        descricao: descItem,
        valor: valorComanda,
        data: nowStr(),
        pago: false
      });
    }

    state.movimentacoes.unshift({
      id: Date.now(),
      codigo: cod,
      tipo: srv ? 'ATENDIMENTO' : 'VENDA',
      descricao: descItem,
      valorServico: srv ? srv.valor : 0,
      valorProduto: prod ? prod.venda : 0,
      cliente: cliente,
      barbeiro: barbeiro,
      operador: state.operadorAtual,
      pagamento: pagamento,
      bruto: valorComanda,
      taxa: taxaValor,
      liquido: liquido,
      data: nowStr()
    });

    if (valorPago > valorComanda) {
      var extra = Number((valorPago - valorComanda).toFixed(2));
      state.pendencias.unshift({
        id: Date.now() + 5,
        codigo: genCode('PEND'),
        status: 'GORJETA / VALOR EXTRA',
        categoria: 'RATEIO DE GORJETA',
        assunto: 'Comanda ' + cod + ' (' + cliente + ') · Pago ' + fmtMoney(valorPago) + ' para comanda de ' + fmtMoney(valorComanda) + ' · Extra: ' + fmtMoney(extra),
        colaborador: 'TODOS DO RATEIO',
        valor: extra,
        data: nowStr()
      });
    }

    if ($('cmdCliente')) $('cmdCliente').value = '';
    alert('Registro ' + cod + ' confirmado com sucesso!');
    saveState();
  });

  bindEvent('btnAddProduto', 'click', function() {
    var nome = ($('prodNome') && $('prodNome').value.trim()) || '';
    var custo = parseFloat($('prodCusto') && $('prodCusto').value) || 0;
    var venda = parseFloat($('prodVenda') && $('prodVenda').value) || 0;
    var qtd = parseInt($('prodQtd') && $('prodQtd').value, 10) || 0;
    var min = parseInt($('prodMin') && $('prodMin').value, 10) || 0;

    if (!nome || venda <= 0) return alert('Preencha o nome e o preço de venda do produto.');
    state.produtos.push({ id: Date.now(), nome: nome, custo: custo, venda: venda, qtd: qtd, min: min });
    state.reservas.reposicaoEstoque += Number((custo * qtd).toFixed(2));

    if ($('prodNome')) $('prodNome').value = '';
    alert('Produto salvo no estoque!');
    saveState();
  });

  bindEvent('btnSalvarColab', 'click', function() {
    var nome = ($('cadColabNome') && $('cadColabNome').value.trim()) || '';
    var cargo = ($('cadColabCargo') && $('cadColabCargo').value.trim()) || 'Barbeiro';
    var comissao = parseFloat($('cadColabComis') && $('cadColabComis').value) || 50;
    if (!nome) return alert('Informe o nome do colaborador.');
    state.colaboradores.push({ id: Date.now(), nome: nome, cargo: cargo, comissao: comissao });
    if ($('cadColabNome')) $('cadColabNome').value = '';
    alert('Colaborador cadastrado!');
    saveState();
  });

  bindEvent('btnSalvarSrv', 'click', function() {
    var nome = ($('cadSrvNome') && $('cadSrvNome').value.trim()) || '';
    var valor = parseFloat($('cadSrvValor') && $('cadSrvValor').value) || 0;
    if (!nome || valor <= 0) return alert('Informe o nome e o valor do serviço.');
    state.servicos.push({ id: Date.now(), nome: nome, valor: valor });
    if ($('cadSrvNome')) $('cadSrvNome').value = '';
    if ($('cadSrvValor')) $('cadSrvValor').value = '';
    alert('Serviço cadastrado!');
    saveState();
  });

  bindEvent('btnCriarPendencia', 'click', function() {
    var colaborador = ($('pendColab') && $('pendColab').value) || state.operadorAtual;
    var assunto = ($('pendAssunto') && $('pendAssunto').value) || 'OCORRÊNCIA';
    var valor = parseFloat($('pendValor') && $('pendValor').value) || 0;
    var msg = ($('pendMsg') && $('pendMsg').value.trim()) || '';
    if (!msg) return alert('Escreva a mensagem ou título da pendência.');

    state.pendencias.unshift({
      id: Date.now(),
      codigo: genCode('OC'),
      status: 'ABERTA / EM ANÁLISE',
      categoria: assunto.toUpperCase(),
      assunto: msg,
      colaborador: colaborador,
      valor: valor,
      data: nowStr()
    });

    if ($('pendMsg')) $('pendMsg').value = '';
    alert('Pendência enviada ao colaborador!');
    saveState();
  });

  bindEvent('listaPendenciasAdm', 'click', function(e) {
    var id = Number(e.target.dataset.id);
    if (!id) return;
    var p = state.pendencias.find(function(item) { return item.id === id; });
    if (!p) return;

    if (e.target.classList.contains('btn-aprovar-pend')) {
      p.status = 'RESOLVIDA / APLICADA';
      alert('Pendência ' + p.codigo + ' aprovada e concluída!');
      saveState();
    }
  });

  bindEvent('listaContaCliente', 'click', function(e) {
    var id = Number(e.target.dataset.id);
    if (!id) return;
    var item = state.contaCliente.find(function(c) { return c.id === id; });
    if (item && !item.pago) {
      item.pago = true;
      state.movimentacoes.unshift({
        id: Date.now(),
        codigo: nextMovCode(),
        tipo: 'RECEBIMENTO CONTA CLIENTE',
        descricao: 'Quitação fiado: ' + item.cliente + ' (' + item.descricao + ')',
        cliente: item.cliente,
        barbeiro: state.operadorAtual,
        operador: state.operadorAtual,
        pagamento: 'Dinheiro',
        bruto: item.valor,
        taxa: 0,
        liquido: item.valor,
        data: nowStr()
      });
      alert('Pagamento registrado!');
      saveState();
    }
  });

  bindEvent('btnSalvarNotaEq', 'click', function() {
    var nota = ($('eqNota') && $('eqNota').value.trim()) || '';
    if (!nota) return alert('Digite uma anotação.');
    state.diarioEquipe.unshift({ operador: state.operadorAtual, nota: nota, data: nowStr() });
    if ($('eqNota')) $('eqNota').value = '';
    alert('Ponto/Anotação registrada no diário!');
    saveState();
  });

  bindEvent('btnSolicitarRetiradaEq', 'click', function() {
    var motivo = ($('eqRetMotivo') && $('eqRetMotivo').value.trim()) || '';
    var valor = parseFloat($('eqRetValor') && $('eqRetValor').value) || 0;
    if (!motivo || valor <= 0) return alert('Informe o motivo e o valor solicitado.');

    state.pendencias.unshift({
      id: Date.now(),
      codigo: genCode('OC'),
      status: 'ABERTA / EM ANÁLISE',
      categoria: 'SOLICITAÇÃO DE RETIRADA DE CAIXA',
      assunto: motivo + ' (Solicitado ' + fmtMoney(valor) + ')',
      colaborador: state.operadorAtual,
      valor: valor,
      data: nowStr()
    });

    if ($('eqRetMotivo')) $('eqRetMotivo').value = '';
    if ($('eqRetValor')) $('eqRetValor').value = '';
    alert('Solicitação de retirada enviada para aprovação do ADM!');
    saveState();
  });

  bindEvent('btnLancarSinucaEq', 'click', function() {
    var qtd = parseInt($('eqQtdSinuca') && $('eqQtdSinuca').value, 10) || 1;
    var pgto = ($('eqPgtoSinuca') && $('eqPgtoSinuca').value) || 'Dinheiro';
    var total = Number((qtd * 1.98).toFixed(2));
    var cod = nextMovCode();

    state.movimentacoes.unshift({
      id: Date.now(),
      codigo: cod,
      tipo: 'VENDA SINUCA',
      descricao: qtd + 'x Ficha de Sinuca',
      valorServico: 0,
      valorProduto: total,
      cliente: 'Cliente Sinuca',
      barbeiro: state.operadorAtual,
      operador: state.operadorAtual,
      pagamento: pgto,
      bruto: total,
      taxa: 0,
      liquido: total,
      data: nowStr()
    });

    alert(qtd + ' ficha(s) de sinuca lançada(s) (' + fmtMoney(total) + ')!');
    saveState();
  });

  bindEvent('comisColaborador', 'change', renderAll);

  bindEvent('btnCopiarComissaoWpp', 'click', function() {
    var nome = ($('comisColaborador') && $('comisColaborador').value) || (state.colaboradores[0] && state.colaboradores[0].nome) || '';
    var c = calcularComissaoColaborador(nome);
    var texto = '*IMPEDIDOS BARBEARIA - FECHAMENTO QUINZENAL*\nColaborador: ' + nome + '\nServiços Bruto: ' + fmtMoney(c.brutoServicos) + '\nComissão (' + c.pct + '%): ' + fmtMoney(c.comissaoServicos) + '\nAdiantamentos/Vales: -' + fmtMoney(c.vales) + '\nConsumos: -' + fmtMoney(c.consumos) + '\n*VALOR LÍQUIDO A RECEBER: ' + fmtMoney(c.liquidoReceber) + '*';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(texto);
    }
    alert('Resumo copiado para colar no WhatsApp!');
  });

  bindEvent('btnExportarJson', 'click', function() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'impedidos-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
  });

  bindEvent('btnExportarCsv', 'click', function() {
    var linhas = ['Codigo;Data;Tipo;Descricao;Cliente;Profissional;Pagamento;Bruto;Taxa;Liquido'];
    state.movimentacoes.forEach(function(m) {
      linhas.push(m.codigo + ';' + m.data + ';' + m.tipo + ';' + m.descricao + ';' + m.cliente + ';' + m.barbeiro + ';' + m.pagamento + ';' + m.bruto + ';' + m.taxa + ';' + m.liquido);
    });
    var blob = new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'relatorio-impedidos-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
  });

  var inputFile = $('inputImportarJson');
  if (inputFile) {
    inputFile.addEventListener('change', function(e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function(ev) {
        try {
          var imported = JSON.parse(ev.target.result);
          if (!imported || typeof imported !== 'object') {
            alert('Arquivo JSON inválido.');
            return;
          }

          if (Array.isArray(imported.movimentacoes) && Array.isArray(imported.colaboradores)) {
            state = sanitizeState(imported);
            saveState();
            alert('Backup restaurado com sucesso!');
          } else if (
            Array.isArray(imported.turnos) ||
            Array.isArray(imported.barbeiros) ||
            Array.isArray(imported.servicos) ||
            Array.isArray(imported.produtos) ||
            imported.auditoria
          ) {
            state = converterBackupBarbearia(imported);
            saveState();
            alert('Backup importado com sucesso! (' + state.servicos.length + ' serviços, ' + (state.produtos.length - 2) + ' produtos e ' + state.movimentacoes.length + ' movimentações carregadas)');
          } else {
            alert('Formato de backup não reconhecido.');
          }
        } catch (err) {
          alert('Erro ao ler arquivo JSON: ' + err.message);
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    });
  }

  renderAll();
  atualizarValorComandaPreview();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
