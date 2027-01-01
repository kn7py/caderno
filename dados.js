/* Dia a Dia — utilidades e estado guardado no próprio telemóvel (localStorage). */
(function () {
  'use strict';

  var DD = window.DD = {};
  var CHAVE = 'diadia-v1';

  DD.CATS = ['Alimentação', 'Subscrições', 'Lazer', 'Essenciais', 'Investimentos', 'Receita'];
  DD.MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  DD.inits = [];

  DD.$ = function (id) { return document.getElementById(id); };
  DD.novoId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  function dois(n) { return String(n).padStart(2, '0'); }
  DD.dois = dois;
  DD.isoHoje = function () {
    var d = new Date();
    return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
  };
  DD.ymHoje = function () { return DD.isoHoje().slice(0, 7); };
  DD.dataValida = function (iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return false;
    var p = iso.split('-');
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])));
    return d.getUTCFullYear() === Number(p[0]) && d.getUTCMonth() === Number(p[1]) - 1 && d.getUTCDate() === Number(p[2]);
  };
  DD.mesSoma = function (ym, n) {
    var p = ym.split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1 + n, 1);
    return d.getFullYear() + '-' + dois(d.getMonth() + 1);
  };
  DD.nomeMes = function (ym) {
    var p = ym.split('-');
    return DD.MESES[Number(p[1]) - 1] + ' de ' + p[0];
  };
  DD.diasNoMes = function (ym) {
    var p = ym.split('-');
    return new Date(Number(p[0]), Number(p[1]), 0).getDate();
  };
  DD.euros = function (centes) {
    return (centes / 100).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });
  };
  DD.paraCentes = function (texto) {
    var t = String(texto).trim().replace(/\s/g, '').replace(/€/g, '');
    if (!t) return NaN;
    if (t.indexOf(',') !== -1) t = t.replace(/\./g, '').replace(',', '.');
    var n = Number(t);
    if (!isFinite(n) || n <= 0) return NaN;
    var c = Math.round(n * 100);
    return c > 0 && c < 1e11 ? c : NaN;
  };
  DD.textoCSV = function (v) {
    v = String(v);
    return /[";\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  DD.dataCurta = function (iso) { var p = iso.split('-'); return p[2] + '/' + p[1]; };
  DD.dataLonga = function (iso) { var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  DD.baixarCSV = function (nome, linhas) {
    var csv = '\ufeff' + linhas.join('\r\n') + '\r\n';
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };
  var avisoTimer = null;
  DD.aviso = function (msg) {
    var el = DD.$('aviso');
    el.textContent = msg;
    el.classList.add('visivel');
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () { el.classList.remove('visivel'); }, 2600);
  };

  /* Confirma que os dados têm a forma esperada. Evita erros ao restaurar cópias antigas. */
  DD.limpar = function (o) {
    var desp = [], hab = [];
    if (o && Array.isArray(o.despesas)) {
      o.despesas.forEach(function (d) {
        if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d.data) || !isFinite(d.centes) || d.centes <= 0) return;
        var e = {
          id: String(d.id || DD.novoId()),
          data: d.data,
          desc: String(d.desc || '').slice(0, 60),
          cat: DD.CATS.indexOf(d.cat) !== -1 ? d.cat : 'Essenciais',
          centes: Math.round(d.centes)
        };
        if (d.subId) e.subId = String(d.subId).slice(0, 40);
        desp.push(e);
      });
    }
    if (o && Array.isArray(o.habitos)) {
      o.habitos.forEach(function (h) {
        if (!h || !h.nome) return;
        var dias = {};
        if (h.dias && typeof h.dias === 'object') {
          Object.keys(h.dias).forEach(function (k) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(k) && h.dias[k] === true) dias[k] = true;
          });
        }
        hab.push({ id: String(h.id || DD.novoId()), nome: String(h.nome).slice(0, 30), dias: dias });
      });
    }
    var subs = [];
    if (o && Array.isArray(o.subscricoes)) {
      o.subscricoes.forEach(function (x) {
        if (!x || !x.nome || !isFinite(x.centes) || x.centes <= 0) return;
        var dia = Math.round(Number(x.dia));
        var inicio = /^\d{4}-\d{2}$/.test(x.inicio) ? x.inicio : DD.ymHoje();
        var freq = x.freq === 'quinzenal' && DD.dataValida(x.dataInicio) ? 'quinzenal' : 'mes';
        var sub = {
          id: String(x.id || DD.novoId()),
          nome: String(x.nome).slice(0, 60),
          centes: Math.round(x.centes),
          dia: (isFinite(dia) && dia >= 1 && dia <= 31) ? dia : 1,
          inicio: inicio,
          ativo: x.ativo !== false,
          freq: freq
        };
        if (freq === 'quinzenal') {
          sub.dataInicio = x.dataInicio;
          sub.inicio = x.dataInicio.slice(0, 7);
        }
        subs.push(sub);
      });
    }
    return { despesas: desp, habitos: hab, subscricoes: subs };
  };

  try { DD.estado = DD.limpar(JSON.parse(localStorage.getItem(CHAVE) || 'null')); }
  catch (e) { DD.estado = DD.limpar(null); }

  DD.guardar = function () {
    try { localStorage.setItem(CHAVE, JSON.stringify(DD.estado)); }
    catch (e) { DD.aviso('Não foi possível guardar neste browser.'); }
  };
})();
