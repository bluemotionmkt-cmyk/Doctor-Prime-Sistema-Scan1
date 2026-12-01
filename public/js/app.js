(function () {
  'use strict';
  // Confirmação antes de ações sensíveis (desativar, excluir, cancelar)
  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    var btn = ev.submitter;
    var msg = (btn && btn.dataset.confirm) || form.dataset.confirm;
    if (msg && !window.confirm(msg)) ev.preventDefault();
  });

  // Status do lead: mostra os campos do fechamento ao escolher "Convertido"
  var statusForm = document.getElementById('status-form');
  if (statusForm) {
    var conv = document.getElementById('conv-fields');
    statusForm.addEventListener('change', function () {
      var sel = statusForm.querySelector('input[name=status]:checked');
      conv.hidden = !sel || sel.value !== 'convertido';
    });
  }

  // Comissões: seleção em massa e validação dos botões
  var cmForm = document.getElementById('cm-form');
  if (cmForm) {
    var boxes = function () { return Array.prototype.slice.call(cmForm.querySelectorAll('input[name=ids]')); };
    var all = document.getElementById('cm-all');
    var count = document.getElementById('cm-count');
    var update = function () {
      var sel = boxes().filter(function (b) { return b.checked; });
      var pend = sel.filter(function (b) { return b.dataset.status === 'pendente'; }).length;
      var apr = sel.filter(function (b) { return b.dataset.status === 'aprovada'; });
      var partners = {};
      apr.forEach(function (b) { partners[b.dataset.partner] = true; });
      count.textContent = sel.length ? sel.length + (sel.length === 1 ? ' comissão selecionada' : ' comissões selecionadas') +
        ' (' + pend + ' pendentes, ' + apr.length + ' aprovadas).' : 'Nenhuma comissão selecionada.';
      cmForm.querySelectorAll('[data-needs]').forEach(function (b) {
        var need = b.dataset.needs;
        b.disabled = need === 'pendente' ? pend === 0 : need === 'aprovada' ? (apr.length === 0 || Object.keys(partners).length !== 1 || apr.length !== sel.length) : sel.length === 0;
      });
    };
    if (all) all.addEventListener('change', function () { boxes().forEach(function (b) { b.checked = all.checked; }); update(); });
    cmForm.addEventListener('change', update);
    update();
  }

  // Copiar credenciais
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
        btn.textContent = 'Mensagem copiada';
      }).catch(function () { window.prompt('Copie o texto:', text); });
    });
  });

  // Página de impressão
  document.querySelectorAll('[data-print]').forEach(function (btn) {
    btn.addEventListener('click', function () { window.print(); });
  });
})();
