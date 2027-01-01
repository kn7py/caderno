/* Dia a Dia — abas, cópia de segurança e arranque. */
(function () {
  'use strict';
  var D = window.DD, $ = D.$;

  document.querySelectorAll('.aba').forEach(function (bt) {
    bt.addEventListener('click', function () {
      var alvo = bt.getAttribute('data-aba');
      document.querySelectorAll('.aba').forEach(function (b) {
        var ativa = b.getAttribute('data-aba') === alvo;
        b.classList.toggle('ativa', ativa);
        b.setAttribute('aria-selected', ativa ? 'true' : 'false');
      });
      document.querySelectorAll('.painel').forEach(function (p) {
        p.classList.toggle('ativa', p.id === 'painel-' + alvo);
      });
    });
  });

  $('b-copia').addEventListener('click', function () {
    var texto = JSON.stringify(D.estado);
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = texto;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      D.aviso(ok ? 'Cópia copiada. Cola numa nota ou email.' : 'Não foi possível copiar.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () {
        D.aviso('Cópia copiada. Cola numa nota ou email.');
      }, fallback);
    } else { fallback(); }
  });

  $('b-ficheiro').addEventListener('click', function () {
    var nome = 'caderno-copia-' + D.isoHoje() + '.json';
    try {
      var blob = new Blob([JSON.stringify(D.estado)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = nome;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      D.aviso('Ficheiro guardado: ' + nome);
    } catch (e) {
      D.aviso('Não foi possível guardar o ficheiro.');
    }
  });

  function restaurarCopia(t) {
    var o;
    try { o = JSON.parse(t); } catch (e) { D.aviso('Cópia inválida.'); return false; }
    if (!o || !Array.isArray(o.despesas) || !Array.isArray(o.habitos)) { D.aviso('Cópia inválida.'); return false; }
    if (!window.confirm('Substituir os dados atuais pela cópia?')) return false;
    D.estado = D.limpar(o);
    D.guardar();
    D.limparFormDespesa();
    if (D.sincronizarSubscricoes) D.sincronizarSubscricoes();
    D.renderDespesas();
    D.renderHabitos();
    if (D.renderSubscricoes) D.renderSubscricoes();
    D.aviso('Cópia restaurada.');
    return true;
  }

  $('b-restaurar').addEventListener('click', function () {
    var t = window.prompt('Cola aqui a cópia de segurança:');
    if (t === null) return;
    restaurarCopia(t);
  });

  $('b-restaurar-ficheiro').addEventListener('click', function () {
    $('a-restaurar-ficheiro').click();
  });
  $('a-restaurar-ficheiro').addEventListener('change', function () {
    var inp = this;
    var file = inp.files && inp.files[0];
    if (!file) return;
    function feito(texto) {
      inp.value = '';
      restaurarCopia(texto);
    }
    function falhou() {
      inp.value = '';
      D.aviso('Não foi possível ler o ficheiro.');
    }
    if (file.size > 2 * 1024 * 1024) { inp.value = ''; D.aviso('Ficheiro demasiado grande.'); return; }
    if (file.text) { file.text().then(feito, falhou); return; }
    try {
      var r = new FileReader();
      r.onload = function () { feito(String(r.result || '')); };
      r.onerror = falhou;
      r.readAsText(file);
    } catch (e) { falhou(); }
  });

  if (D.sincronizarSubscricoes) D.sincronizarSubscricoes();
  D.inits.forEach(function (f) { f(); });

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
