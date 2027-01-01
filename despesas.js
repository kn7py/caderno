/* Dia a Dia — separador das despesas e receitas. */
(function () {
  'use strict';
  var D = window.DD, $ = D.$, CATS = D.CATS;
  var dMes = D.ymHoje();
  var editando = null;
  var filtroTexto = '', filtroCat = '', ambito = 'mes';

  function normalizar(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function dataCurtaOuAno(iso) {
    var p = iso.split('-');
    var ano = D.isoHoje().slice(0, 4);
    return p[2] + '/' + p[1] + (p[0] === ano ? '' : '/' + p[0].slice(2));
  }

  function renderDespesas() {
    if (D.garantirSubscricoes) D.garantirSubscricoes(dMes);
    $('d-mes').textContent = D.nomeMes(dMes);
    var doMes = D.estado.despesas.filter(function (d) { return d.data.slice(0, 7) === dMes; });
    var gastou = 0, recebeu = 0, porCat = {};
    doMes.forEach(function (d) {
      if (d.cat === 'Receita') { recebeu += d.centes; }
      else { gastou += d.centes; porCat[d.cat] = (porCat[d.cat] || 0) + d.centes; }
    });
    $('t-gastou').textContent = D.euros(gastou);
    $('t-recebeu').textContent = D.euros(recebeu);
    var saldo = recebeu - gastou;
    var elSaldo = $('t-saldo');
    elSaldo.textContent = D.euros(saldo);
    elSaldo.className = saldo > 0 ? 'pos' : (saldo < 0 ? 'neg' : '');

    var temFiltro = Boolean(filtroTexto || filtroCat);
    var base = ambito === 'todos' ? D.estado.despesas : doMes;
    var textoAlvo = normalizar(filtroTexto);
    var lista = base.filter(function (d) {
      if (filtroCat && d.cat !== filtroCat) return false;
      if (textoAlvo) {
        var alvo = normalizar((d.desc || '') + ' ' + d.cat);
        if (alvo.indexOf(textoAlvo) === -1) return false;
      }
      return true;
    });
    $('d-titulo').textContent = temFiltro ? 'Resultados (' + lista.length + ')' : (ambito === 'todos' ? 'Todos os meses (' + lista.length + ')' : 'Lançamentos do mês');

    var corpo = $('corpo-despesas');
    corpo.textContent = '';
    var ordenadas = lista.slice().sort(function (a, b) {
      return a.data < b.data ? 1 : (a.data > b.data ? -1 : (a.id < b.id ? 1 : -1));
    });
    ordenadas.forEach(function (d) {
      var tr = document.createElement('tr');
      if (d.id === editando) tr.className = 'editada';

      var tdData = document.createElement('td');
      tdData.textContent = dataCurtaOuAno(d.data);
      tr.appendChild(tdData);

      var tdDesc = document.createElement('td');
      tdDesc.textContent = d.desc || d.cat;
      tr.appendChild(tdDesc);

      var tdCat = document.createElement('td');
      tdCat.textContent = d.cat;
      tr.appendChild(tdCat);

      var tdVal = document.createElement('td');
      tdVal.className = 'dir' + (d.cat === 'Receita' ? ' val-receita' : '');
      tdVal.textContent = (d.cat === 'Receita' ? '+' : '−') + D.euros(d.centes);
      tr.appendChild(tdVal);

      var tdApagar = document.createElement('td');
      tdApagar.className = 'dir';
      var bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'apagar';
      bt.setAttribute('aria-label', 'Apagar lançamento ' + (d.desc || d.cat));
      bt.textContent = '×';
      bt.addEventListener('click', function (ev) {
        ev.stopPropagation();
        apagarDespesa(d.id);
      });
      tdApagar.appendChild(bt);
      tr.appendChild(tdApagar);

      tr.addEventListener('click', function () { editarDespesa(d.id); });
      corpo.appendChild(tr);
    });
    var vazio = $('d-vazio');
    vazio.textContent = temFiltro ? 'Sem lançamentos com esses filtros.' : (ambito === 'todos' ? 'Ainda não há lançamentos.' : 'Sem lançamentos neste mês.');
    vazio.classList.toggle('escondido', ordenadas.length > 0);

    var corpoCat = $('corpo-categorias');
    corpoCat.textContent = '';
    var cats = Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; });
    cats.forEach(function (c) {
      var tr = document.createElement('tr');
      var td1 = document.createElement('td');
      td1.textContent = c;
      var td2 = document.createElement('td');
      td2.className = 'dir';
      td2.textContent = D.euros(porCat[c]);
      tr.appendChild(td1); tr.appendChild(td2);
      corpoCat.appendChild(tr);
    });
    $('c-vazio').classList.toggle('escondido', cats.length > 0);
    renderResumo();
  }

  function renderResumo() {
    var container = $('resumo-meses');
    if (!container) return;
    var hojeYm = D.ymHoje();
    var meses = [], totais = {}, max = 0;
    for (var i = 11; i >= 0; i--) {
      var ym = D.mesSoma(hojeYm, -i);
      meses.push(ym);
      totais[ym] = 0;
    }
    D.estado.despesas.forEach(function (d) {
      if (d.cat === 'Receita') return;
      var ym = d.data.slice(0, 7);
      if (Object.prototype.hasOwnProperty.call(totais, ym)) totais[ym] += d.centes;
    });
    meses.forEach(function (ym) { if (totais[ym] > max) max = totais[ym]; });
    container.textContent = '';
    meses.forEach(function (ym) {
      var valor = totais[ym];
      var col = document.createElement('button');
      col.type = 'button';
      col.className = 'rm-col' + (ym === dMes ? ' atual' : '');
      col.setAttribute('aria-label', D.nomeMes(ym) + ': ' + D.euros(valor) + '. Ver mês.');
      col.title = D.nomeMes(ym) + ': ' + D.euros(valor);
      var barra = document.createElement('span');
      barra.className = 'rm-barra';
      var bar = document.createElement('i');
      bar.style.height = (valor > 0 ? Math.max(4, Math.round(valor / max * 100)) : 0) + '%';
      barra.appendChild(bar);
      col.appendChild(barra);
      var rot = document.createElement('span');
      rot.textContent = D.MESES[Number(ym.slice(5, 7)) - 1].slice(0, 3);
      col.appendChild(rot);
      col.addEventListener('click', function () { dMes = ym; renderDespesas(); });
      container.appendChild(col);
    });
    var atual = totais[hojeYm] || 0;
    var antYm = meses[meses.length - 2];
    var anterior = totais[antYm] || 0;
    var txt = 'Este mês (' + D.nomeMes(hojeYm) + '): ' + D.euros(atual) + '. Mês anterior (' + D.nomeMes(antYm) + '): ' + D.euros(anterior) + '.';
    if (anterior > 0) {
      var diff = atual - anterior;
      if (diff > 0) txt += ' Gastaste mais ' + D.euros(diff) + ' (+' + Math.round(diff / anterior * 100) + '%).';
      else if (diff < 0) { var menos = -diff; txt += ' Gastaste menos ' + D.euros(menos) + ' (−' + Math.round(menos / anterior * 100) + '%).'; }
      else txt += ' Igual ao mês anterior.';
    }
    $('resumo-compara').textContent = txt;
  }

  function limparForm() {
    editando = null;
    $('f-desc').value = '';
    $('f-valor').value = '';
    $('f-guardar').textContent = 'Adicionar';
    $('f-cancelar').classList.add('escondido');
  }
  function editarDespesa(id) {
    var d = D.estado.despesas.find(function (x) { return x.id === id; });
    if (!d) return;
    if (d.subId) { D.aviso('Lançamento fixo. Edita na aba Subscrições.'); return; }
    editando = id;
    $('f-data').value = d.data;
    $('f-valor').value = (d.centes / 100).toFixed(2).replace('.', ',');
    $('f-desc').value = d.desc;
    $('f-cat').value = d.cat;
    $('f-guardar').textContent = 'Guardar';
    $('f-cancelar').classList.remove('escondido');
    renderDespesas();
    $('f-valor').focus();
  }
  function apagarDespesa(id) {
    var d = D.estado.despesas.find(function (x) { return x.id === id; });
    if (!d) return;
    if (d.subId) { D.aviso('Vem de uma subscrição fixa. Trata-a na aba Subscrições.'); return; }
    if (!window.confirm('Apagar "' + (d.desc || d.cat) + '" de ' + D.euros(d.centes) + '?')) return;
    D.estado.despesas = D.estado.despesas.filter(function (x) { return x.id !== id; });
    if (editando === id) limparForm();
    D.guardar();
    renderDespesas();
    D.aviso('Apagado.');
  }

  $('f-despesa').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var data = $('f-data').value;
    var centes = D.paraCentes($('f-valor').value);
    var cat = $('f-cat').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) { D.aviso('Escolhe uma data.'); return; }
    if (!isFinite(centes)) { D.aviso('Escreve um valor maior que zero. Ex.: 1,20'); return; }
    if (CATS.indexOf(cat) === -1) cat = 'Essenciais';
    var desc = $('f-desc').value.trim().slice(0, 60);
    var eraEdicao = Boolean(editando);
    if (editando) {
      var d = D.estado.despesas.find(function (x) { return x.id === editando; });
      if (d) { d.data = data; d.centes = centes; d.cat = cat; d.desc = desc; }
    } else {
      D.estado.despesas.push({ id: D.novoId(), data: data, desc: desc, cat: cat, centes: centes });
    }
    D.guardar();
    dMes = data.slice(0, 7);
    limparForm();
    renderDespesas();
    D.aviso(eraEdicao ? 'Alterações guardadas.' : 'Guardado.');
  });
  $('f-cancelar').addEventListener('click', function () { limparForm(); renderDespesas(); });
  $('d-ant').addEventListener('click', function () { dMes = D.mesSoma(dMes, -1); renderDespesas(); });
  $('d-prox').addEventListener('click', function () { dMes = D.mesSoma(dMes, 1); renderDespesas(); });
  $('d-hoje').addEventListener('click', function () { dMes = D.ymHoje(); renderDespesas(); });
  $('d-procurar').addEventListener('input', function () { filtroTexto = this.value; renderDespesas(); });
  $('d-procurar').addEventListener('search', function () { filtroTexto = this.value; renderDespesas(); });
  $('d-filtro-cat').addEventListener('change', function () { filtroCat = this.value; renderDespesas(); });
  $('d-ambito').addEventListener('change', function () { ambito = this.value === 'todos' ? 'todos' : 'mes'; renderDespesas(); });

  $('d-csv').addEventListener('click', function () {
    if (!D.estado.despesas.length) { D.aviso('Ainda não há lançamentos.'); return; }
    var linhas = ['Data;Descrição;Categoria;Tipo;Valor'];
    D.estado.despesas.slice().sort(function (a, b) {
      return a.data < b.data ? -1 : (a.data > b.data ? 1 : 0);
    }).forEach(function (d) {
      linhas.push([
        D.dataLonga(d.data), D.textoCSV(d.desc || d.cat), d.cat,
        d.cat === 'Receita' ? 'Receita' : 'Despesa',
        (d.centes / 100).toFixed(2).replace('.', ',')
      ].join(';'));
    });
    D.baixarCSV('despesas.csv', linhas);
    D.aviso('CSV pronto (despesas.csv).');
  });

  D.renderDespesas = renderDespesas;
  D.limparFormDespesa = limparForm;
  D.inits.push(function () {
    $('f-data').value = D.isoHoje();
    renderDespesas();
  });
})();
