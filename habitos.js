/* Dia a Dia — separador dos hábitos. */
(function () {
  'use strict';
  var D = window.DD, $ = D.$;
  var hMes = D.ymHoje();

  function seguidos(h) {
    var hoje = D.isoHoje();
    var p = hoje.split('-');
    var base = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (!h.dias[hoje]) base.setDate(base.getDate() - 1);
    var n = 0;
    for (var i = 0; i < 3660; i++) {
      var chave = base.getFullYear() + '-' + D.dois(base.getMonth() + 1) + '-' + D.dois(base.getDate());
      if (!h.dias[chave]) break;
      n++;
      base.setDate(base.getDate() - 1);
    }
    return n;
  }

  function diaSeguinte(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    return Math.round((Date.UTC(Number(pb[0]), Number(pb[1]) - 1, Number(pb[2])) - Date.UTC(Number(pa[0]), Number(pa[1]) - 1, Number(pa[2]))) / 86400000) === 1;
  }
  function recorde(h) {
    var chaves = Object.keys(h.dias).filter(function (k) { return h.dias[k] === true; }).sort();
    var melhor = 0, atual = 0, anterior = '';
    chaves.forEach(function (k) {
      atual = anterior && diaSeguinte(anterior, k) ? atual + 1 : 1;
      if (atual > melhor) melhor = atual;
      anterior = k;
    });
    return melhor;
  }
  function percentagemMes(h, ym) {
    var hojeYm = D.ymHoje();
    if (ym > hojeYm) return null;
    var base = ym === hojeYm ? Number(D.isoHoje().slice(8, 10)) : D.diasNoMes(ym);
    if (!base) return 0;
    var feitos = 0, total = D.diasNoMes(ym);
    for (var d = 1; d <= total; d++) {
      if (h.dias[ym + '-' + D.dois(d)] === true) feitos++;
    }
    return Math.round(feitos / base * 100);
  }

  function renderHabitos() {
    $('h-mes').textContent = D.nomeMes(hMes);
    var total = D.diasNoMes(hMes);
    var hoje = D.isoHoje();
    var tabela = $('tab-habitos');
    var vazio = $('h-vazio');
    tabela.classList.toggle('escondido', D.estado.habitos.length === 0);
    vazio.classList.toggle('escondido', D.estado.habitos.length > 0);

    var cab = $('cabeca-habitos');
    cab.textContent = '';
    var trCab = document.createElement('tr');
    var thNome = document.createElement('th');
    thNome.scope = 'col';
    thNome.textContent = 'Hábito';
    trCab.appendChild(thNome);
    for (var dia = 1; dia <= total; dia++) {
      var th = document.createElement('th');
      th.scope = 'col';
      th.className = 'dia' + (hMes + '-' + D.dois(dia) === hoje ? ' hoje' : '');
      th.textContent = String(dia);
      trCab.appendChild(th);
    }
    cab.appendChild(trCab);

    var corpo = $('corpo-habitos');
    corpo.textContent = '';
    D.estado.habitos.forEach(function (h) {
      var tr = document.createElement('tr');
      var tdNome = document.createElement('td');
      tdNome.className = 'nome-cel';

      var btNome = document.createElement('button');
      btNome.type = 'button';
      btNome.className = 'nome';
      btNome.title = 'Mudar o nome';
      btNome.textContent = h.nome;
      btNome.addEventListener('click', function () { mudarNomeHabito(h.id); });

      var btX = document.createElement('button');
      btX.type = 'button';
      btX.className = 'remover';
      btX.setAttribute('aria-label', 'Apagar hábito ' + h.nome);
      btX.textContent = '×';
      btX.addEventListener('click', function () { apagarHabito(h.id); });

      var s = seguidos(h);
      var seg = document.createElement('span');
      seg.className = 'seguidos' + (s >= 3 ? ' forte' : '');
      seg.textContent = s > 0 ? s + (s === 1 ? ' dia seguido' : ' dias seguidos') : 'sem sequência';

      tdNome.appendChild(btX);
      tdNome.appendChild(btNome);
      tdNome.appendChild(seg);
      var pct = percentagemMes(h, hMes);
      var rec = recorde(h);
      var partes = [];
      if (pct !== null) partes.push(pct + '% do mês');
      if (rec > 0) partes.push('recorde ' + rec + (rec === 1 ? ' dia' : ' dias'));
      if (partes.length) {
        var res = document.createElement('span');
        res.className = 'resumo';
        res.textContent = partes.join(' · ');
        tdNome.appendChild(res);
      }
      tr.appendChild(tdNome);

      for (var d = 1; d <= total; d++) {
        var iso = hMes + '-' + D.dois(d);
        var td = document.createElement('td');
        td.className = 'dia' + (iso === hoje ? ' hoje' : '');
        var bt = document.createElement('button');
        bt.type = 'button';
        var feito = h.dias[iso] === true;
        bt.className = 'marcar' + (feito ? ' feito' : '');
        bt.textContent = '✓';
        bt.setAttribute('aria-label', h.nome + ', dia ' + d + (feito ? ', feito' : ''));
        bt.setAttribute('aria-pressed', feito ? 'true' : 'false');
        bt.disabled = iso > hoje;
        if (iso === hoje) bt.title = 'Hoje';
        (function (habito, chave, botao) {
          botao.addEventListener('click', function () {
            if (chave > D.isoHoje()) return;
            if (habito.dias[chave]) delete habito.dias[chave];
            else habito.dias[chave] = true;
            D.guardar();
            renderHabitos();
          });
        })(h, iso, bt);
        td.appendChild(bt);
        tr.appendChild(td);
      }
      corpo.appendChild(tr);
    });
  }

  function apagarHabito(id) {
    var h = D.estado.habitos.find(function (x) { return x.id === id; });
    if (!h) return;
    if (!window.confirm('Apagar o hábito "' + h.nome + '" e o histórico dele?')) return;
    D.estado.habitos = D.estado.habitos.filter(function (x) { return x.id !== id; });
    D.guardar();
    renderHabitos();
    D.aviso('Hábito apagado.');
  }
  function mudarNomeHabito(id) {
    var h = D.estado.habitos.find(function (x) { return x.id === id; });
    if (!h) return;
    var novo = window.prompt('Nome do hábito:', h.nome);
    if (novo === null) return;
    novo = novo.trim().slice(0, 30);
    if (!novo) { D.aviso('O nome não pode ficar vazio.'); return; }
    var repetido = D.estado.habitos.some(function (x) {
      return x.id !== id && x.nome.toLowerCase() === novo.toLowerCase();
    });
    if (repetido) { D.aviso('Já tens um hábito com esse nome.'); return; }
    h.nome = novo;
    D.guardar();
    renderHabitos();
    D.aviso('Nome mudado.');
  }

  $('f-habito').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var nome = $('f-nome').value.trim().slice(0, 30);
    if (!nome) { D.aviso('Escreve o nome do hábito.'); return; }
    var repetido = D.estado.habitos.some(function (x) { return x.nome.toLowerCase() === nome.toLowerCase(); });
    if (repetido) { D.aviso('Já tens um hábito com esse nome.'); return; }
    D.estado.habitos.push({ id: D.novoId(), nome: nome, dias: {} });
    $('f-nome').value = '';
    D.guardar();
    renderHabitos();
    D.aviso('Hábito adicionado.');
  });
  $('h-ant').addEventListener('click', function () { hMes = D.mesSoma(hMes, -1); renderHabitos(); });
  $('h-prox').addEventListener('click', function () { hMes = D.mesSoma(hMes, 1); renderHabitos(); });
  $('h-hoje').addEventListener('click', function () { hMes = D.ymHoje(); renderHabitos(); });
  $('h-csv').addEventListener('click', function () {
    var linhas = ['Hábito;Data'];
    var total = 0;
    D.estado.habitos.forEach(function (h) {
      Object.keys(h.dias).filter(function (k) { return h.dias[k] === true; }).sort().forEach(function (k) {
        linhas.push(D.textoCSV(h.nome) + ';' + D.dataLonga(k));
        total++;
      });
    });
    if (!total) { D.aviso('Ainda não há dias marcados.'); return; }
    D.baixarCSV('habitos.csv', linhas);
    D.aviso('CSV pronto (habitos.csv).');
  });

  D.renderHabitos = renderHabitos;
  D.inits.push(renderHabitos);
})();
