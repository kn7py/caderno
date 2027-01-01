/* Caderno — separador das subscrições fixas. */
(function () {
  'use strict';
  var D = window.DD, $ = D.$;
  var editando = null;

  function acharSub(id) {
    return D.estado.subscricoes.find(function (s) { return s.id === id; });
  }
  function ehQuinzenal(s) { return s.freq === 'quinzenal'; }
  function somarDias(iso, n) {
    var p = iso.split('-');
    var dt = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n));
    return dt.getUTCFullYear() + '-' + D.dois(dt.getUTCMonth() + 1) + '-' + D.dois(dt.getUTCDate());
  }
  function diasEntre(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    return Math.round((Date.UTC(Number(pb[0]), Number(pb[1]) - 1, Number(pb[2])) - Date.UTC(Number(pa[0]), Number(pa[1]) - 1, Number(pa[2]))) / 86400000);
  }
  function dataDoDia(ym, dia) {
    var d = Math.round(Number(dia)) || 1;
    if (d < 1) d = 1;
    var max = D.diasNoMes(ym);
    if (d > max) d = max;
    return ym + '-' + D.dois(d);
  }

  /* Data da próxima cobrança a partir de hoje (para mostrar na lista). */
  function proximaCobranca(s) {
    if (!s.ativo) return '';
    var hoje = D.isoHoje();
    if (ehQuinzenal(s)) {
      if (!D.dataValida || !D.dataValida(s.dataInicio)) return '';
      if (s.dataInicio >= hoje) return s.dataInicio;
      var k = Math.ceil(diasEntre(s.dataInicio, hoje) / 15);
      return somarDias(s.dataInicio, k * 15);
    }
    var ym = hoje.slice(0, 7);
    var data = dataDoDia(ym, s.dia);
    if (data >= hoje) return data;
    return dataDoDia(D.mesSoma(ym, 1), s.dia);
  }

  /* Datas de cobrança de 15 em 15 dias que caem no mês ym. */
  function datasQuinzenal(s, ym) {
    var datas = [];
    var ini = s.dataInicio;
    if (!D.dataValida || !D.dataValida(ini)) return datas;
    var mFim = ym + '-' + D.dois(D.diasNoMes(ym));
    if (mFim < ini) return datas;
    var mIni = ym + '-01';
    var base = mIni > ini ? mIni : ini;
    var k = Math.ceil(diasEntre(ini, base) / 15);
    if (k < 0) k = 0;
    for (var n = 0; n < 4; n++) {
      var data = somarDias(ini, k * 15);
      if (data > mFim) break;
      if (data >= base) datas.push(data);
      k++;
    }
    return datas;
  }

  /* Cria um lançamento gerado, se ainda não existir. */
  function garantirLanc(s, ym, data) {
    var id = 'sub-' + s.id + '-' + (ehQuinzenal(s) ? data : ym);
    var existe = D.estado.despesas.some(function (d) { return d.id === id; });
    if (existe) return false;
    D.estado.despesas.push({
      id: id,
      data: data,
      desc: s.nome,
      cat: 'Subscrições',
      centes: s.centes,
      subId: s.id
    });
    return true;
  }

  /* Garante os lançamentos de um mês para uma subscrição. */
  function garantirMesSub(s, ym) {
    var mudou = false;
    if (ehQuinzenal(s)) {
      datasQuinzenal(s, ym).forEach(function (data) {
        if (garantirLanc(s, ym, data)) mudou = true;
      });
      return mudou;
    }
    if (s.inicio > ym) return false;
    return garantirLanc(s, ym, dataDoDia(ym, s.dia));
  }

  /* Garante os lançamentos do mês pedido (usado ao ver as Despesas). */
  D.garantirSubscricoes = function (ym) {
    if (!/^\d{4}-\d{2}$/.test(ym)) return false;
    var mudou = false;
    D.estado.subscricoes.forEach(function (s) {
      if (!s.ativo) return;
      if (garantirMesSub(s, ym)) mudou = true;
    });
    if (mudou) D.guardar();
    return mudou;
  };

  /* Preenche todos os meses desde o início de cada subscrição até ao mês atual. */
  D.sincronizarSubscricoes = function () {
    var hoje = D.ymHoje();
    var mudou = false;
    D.estado.subscricoes.forEach(function (s) {
      if (!s.ativo) return;
      var inicio = ehQuinzenal(s) ? (s.dataInicio || '').slice(0, 7) : s.inicio;
      if (!/^\d{4}-\d{2}$/.test(inicio)) return;
      var m = inicio, n = 0;
      while (m <= hoje && n < 600) {
        if (garantirMesSub(s, m)) mudou = true;
        m = D.mesSoma(m, 1);
        n++;
      }
    });
    if (mudou) D.guardar();
    return mudou;
  };

  function removerGeradosDesde(s, desdeYm) {
    D.estado.despesas = D.estado.despesas.filter(function (d) {
      return !(d.subId === s.id && d.data.slice(0, 7) >= desdeYm);
    });
  }

  /* Atualiza nome, valor e (nas mensais) o dia nos lançamentos do mês atual e futuros. */
  function atualizarGerados(s, desdeYm) {
    D.estado.despesas.forEach(function (d) {
      if (d.subId !== s.id) return;
      var ym = d.data.slice(0, 7);
      if (ym < desdeYm) return;
      d.desc = s.nome;
      d.centes = s.centes;
      d.cat = 'Subscrições';
      if (!ehQuinzenal(s)) d.data = dataDoDia(ym, s.dia);
    });
  }

  function renderSubscricoes() {
    var todas = D.estado.subscricoes;
    var ativas = todas.filter(function (s) { return s.ativo; });
    var totalAno = 0;
    ativas.forEach(function (s) {
      totalAno += ehQuinzenal(s) ? Math.round(s.centes * 365 / 15) : s.centes * 12;
    });
    $('s-ativas').textContent = String(ativas.length);
    $('s-mes').textContent = D.euros(Math.round(totalAno / 12));
    $('s-ano').textContent = D.euros(totalAno);

    var lista = $('lista-subs');
    lista.textContent = '';
    var ordenadas = todas.slice().sort(function (a, b) {
      if (a.ativo !== b.ativo) return a.ativo ? -1 : 1;
      return a.nome.localeCompare(b.nome, 'pt');
    });
    ordenadas.forEach(function (s) {
      var li = document.createElement('li');
      li.className = 'sub-item' + (s.ativo ? '' : ' pausada');

      var info = document.createElement('div');
      info.className = 'sub-info';
      var nome = document.createElement('strong');
      nome.textContent = s.nome;
      info.appendChild(nome);
      var meta = document.createElement('span');
      meta.className = 'meta';
      if (ehQuinzenal(s)) {
        meta.textContent = 'A cada 15 dias · desde ' + D.dataLonga(s.dataInicio);
      } else {
        meta.textContent = 'Dia ' + s.dia + ' · desde ' + D.nomeMes(s.inicio);
      }
      info.appendChild(meta);
      if (s.ativo) {
        var prox = proximaCobranca(s);
        if (prox) {
          var proxEl = document.createElement('span');
          proxEl.className = 'meta proxima';
          proxEl.textContent = 'Próxima: ' + D.dataLonga(prox);
          info.appendChild(proxEl);
        }
      }
      if (!s.ativo) {
        var estado = document.createElement('span');
        estado.className = 'sub-estado';
        estado.textContent = 'Pausada';
        info.appendChild(estado);
      }
      li.appendChild(info);

      var valor = document.createElement('div');
      valor.className = 'sub-valor';
      valor.textContent = D.euros(s.centes) + (ehQuinzenal(s) ? ' /15 dias' : ' /mês');
      li.appendChild(valor);

      var acoes = document.createElement('div');
      acoes.className = 'sub-acoes';

      var bEdit = document.createElement('button');
      bEdit.type = 'button';
      bEdit.className = 'mini';
      bEdit.textContent = 'Editar';
      bEdit.setAttribute('aria-label', 'Editar subscrição ' + s.nome);
      bEdit.addEventListener('click', function () { editarSub(s.id); });
      acoes.appendChild(bEdit);

      var bPausa = document.createElement('button');
      bPausa.type = 'button';
      bPausa.className = 'mini';
      bPausa.textContent = s.ativo ? 'Pausar' : 'Retomar';
      bPausa.setAttribute('aria-label', (s.ativo ? 'Pausar' : 'Retomar') + ' subscrição ' + s.nome);
      bPausa.addEventListener('click', function () { alternarSub(s.id); });
      acoes.appendChild(bPausa);

      var bApagar = document.createElement('button');
      bApagar.type = 'button';
      bApagar.className = 'mini perigo';
      bApagar.textContent = 'Apagar';
      bApagar.setAttribute('aria-label', 'Apagar subscrição ' + s.nome);
      bApagar.addEventListener('click', function () { apagarSub(s.id); });
      acoes.appendChild(bApagar);

      li.appendChild(acoes);
      lista.appendChild(li);
    });
    $('s-vazio').classList.toggle('escondido', ordenadas.length > 0);
  }

  function aplicarFreq() {
    var q = $('fs-freq').value === 'quinzenal';
    $('linha-dia').classList.toggle('escondido', q);
    $('linha-data').classList.toggle('escondido', !q);
    if (q && !$('fs-data').value) $('fs-data').value = D.isoHoje();
  }
  function limparForm() {
    editando = null;
    $('fs-nome').value = '';
    $('fs-valor').value = '';
    $('fs-dia').value = '1';
    $('fs-freq').value = 'mes';
    $('fs-data').value = D.isoHoje();
    $('fs-guardar').textContent = 'Adicionar';
    $('fs-cancelar').classList.add('escondido');
    aplicarFreq();
  }
  function editarSub(id) {
    var s = acharSub(id);
    if (!s) return;
    editando = id;
    $('fs-nome').value = s.nome;
    $('fs-valor').value = (s.centes / 100).toFixed(2).replace('.', ',');
    $('fs-dia').value = String(s.dia);
    $('fs-freq').value = ehQuinzenal(s) ? 'quinzenal' : 'mes';
    $('fs-data').value = ehQuinzenal(s) && s.dataInicio ? s.dataInicio : D.isoHoje();
    $('fs-guardar').textContent = 'Guardar';
    $('fs-cancelar').classList.remove('escondido');
    aplicarFreq();
    renderSubscricoes();
    $('fs-valor').focus();
  }
  function alternarSub(id) {
    var s = acharSub(id);
    if (!s) return;
    if (s.ativo) {
      s.ativo = false;
      var hoje = D.ymHoje();
      D.estado.despesas = D.estado.despesas.filter(function (d) {
        return !(d.subId === id && d.data.slice(0, 7) > hoje);
      });
      D.aviso('Subscrição pausada. Não entra nos próximos meses.');
    } else {
      s.ativo = true;
      D.sincronizarSubscricoes();
      D.aviso('Subscrição retomada.');
    }
    D.guardar();
    renderSubscricoes();
    D.renderDespesas();
  }
  function apagarSub(id) {
    var s = acharSub(id);
    if (!s) return;
    if (!window.confirm('Apagar "' + s.nome + '"? Os lançamentos deste mês e dos meses futuros são apagados. Os meses anteriores ficam nas Despesas.')) return;
    var hoje = D.ymHoje();
    D.estado.despesas = D.estado.despesas.filter(function (d) {
      return !(d.subId === id && d.data.slice(0, 7) >= hoje);
    });
    D.estado.subscricoes = D.estado.subscricoes.filter(function (x) { return x.id !== id; });
    if (editando === id) limparForm();
    D.guardar();
    renderSubscricoes();
    D.renderDespesas();
    D.aviso('Subscrição apagada.');
  }

  $('f-sub').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var nome = $('fs-nome').value.trim().slice(0, 60);
    var centes = D.paraCentes($('fs-valor').value);
    var freq = $('fs-freq').value === 'quinzenal' ? 'quinzenal' : 'mes';
    var dia = 1, dataInicio = '';
    if (freq === 'mes') {
      dia = Math.round(Number($('fs-dia').value));
      if (!isFinite(dia) || dia < 1 || dia > 31) { D.aviso('Escolhe um dia entre 1 e 31.'); return; }
    } else {
      dataInicio = $('fs-data').value;
      if (!D.dataValida(dataInicio)) { D.aviso('Escolhe a data da primeira cobrança.'); return; }
    }
    if (!nome) { D.aviso('Escreve o nome da subscrição.'); return; }
    if (!isFinite(centes)) { D.aviso('Escreve um valor maior que zero. Ex.: 9,99'); return; }

    var eraEdicao = Boolean(editando);
    var hojeYm = D.ymHoje();
    if (editando) {
      var s = acharSub(editando);
      if (s) {
        var eraFreq = ehQuinzenal(s) ? 'quinzenal' : 'mes';
        var eraData = s.dataInicio || '';
        s.nome = nome;
        s.centes = centes;
        s.freq = freq;
        s.dia = dia;
        if (freq === 'quinzenal') {
          s.dataInicio = dataInicio;
          s.inicio = dataInicio.slice(0, 7);
        } else {
          s.dataInicio = '';
        }
        if (eraFreq !== freq || (freq === 'quinzenal' && eraData !== dataInicio)) {
          removerGeradosDesde(s, hojeYm);
          if (s.ativo) garantirMesSub(s, hojeYm);
        } else {
          atualizarGerados(s, hojeYm);
          if (s.ativo) garantirMesSub(s, hojeYm);
        }
      }
    } else {
      var nova = { id: D.novoId(), nome: nome, centes: centes, dia: dia, inicio: D.ymHoje(), ativo: true, freq: freq };
      if (freq === 'quinzenal') {
        nova.dataInicio = dataInicio;
        nova.inicio = dataInicio.slice(0, 7);
      }
      D.estado.subscricoes.push(nova);
      if (freq === 'quinzenal') {
        D.sincronizarSubscricoes();
      } else {
        garantirMesSub(nova, nova.inicio);
      }
    }
    D.guardar();
    limparForm();
    renderSubscricoes();
    D.renderDespesas();
    D.aviso(eraEdicao ? 'Subscrição atualizada.' : (freq === 'quinzenal' ? 'Subscrição adicionada.' : 'Subscrição adicionada às Despesas deste mês.'));
  });
  $('fs-freq').addEventListener('change', aplicarFreq);
  $('fs-cancelar').addEventListener('click', function () { limparForm(); renderSubscricoes(); });

  D.renderSubscricoes = renderSubscricoes;
  D.inits.push(function () {
    $('fs-data').value = D.isoHoje();
    aplicarFreq();
    renderSubscricoes();
  });
})();
