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

// Configurações › Landing page: imagem do topo (reduz no navegador e envia como JPEG) e prévia ao vivo
(function () {
  'use strict';
  var box = document.querySelector('[data-hero-upload]');
  if (!box) return;
  var csrf = box.dataset.csrf;
  var prev = document.getElementById('hero-prev');
  var file = document.getElementById('hero-file');
  var remove = document.getElementById('hero-remove');
  var status = document.getElementById('hero-status');
  var ov = document.getElementById('lp_hero_overlay');
  var ovVal = document.getElementById('ov-val');
  var head = document.getElementById('lp_headline');
  var say = function (msg, bad) { status.textContent = msg; status.style.color = bad ? 'var(--c-red-700)' : ''; };

  if (ov) ov.addEventListener('input', function () { prev.style.setProperty('--ov', ov.value / 100); ovVal.textContent = ov.value + '%'; });
  if (head) head.addEventListener('input', function () { prev.querySelector('span').textContent = head.value; });

  function draw(src, w, h) {
    return new Promise(function (resolve, reject) {
      var k = Math.min(1, 2400 / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      var ctx = c.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(src, 0, 0, c.width, c.height);
      c.toBlob(function (b) { b ? resolve(b) : reject(new Error('blob')); }, 'image/jpeg', 0.84);
    });
  }

  function shrink(f) {
    if (window.createImageBitmap) {
      return createImageBitmap(f).then(function (bmp) { return draw(bmp, bmp.width, bmp.height); });
    }
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(f);
      var img = new Image();
      img.onload = function () {
        var max = 2400, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('blob')); }, 'image/jpeg', 0.84);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  file.addEventListener('change', function () {
    var f = file.files && file.files[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { say('Use uma imagem JPG, PNG ou WebP.', true); return; }
    say('Enviando a imagem…');
    shrink(f).then(function (blob) {
      return fetch('/admin/configuracoes/imagem-topo', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'image/jpeg', 'X-CSRF-Token': csrf }, body: blob });
    }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
      if (!j.ok) throw new Error(j.message || 'erro');
      prev.style.backgroundImage = "url('" + j.url + "')"; prev.classList.remove('empty');
      remove.hidden = false; say('Imagem do topo atualizada.');
    }).catch(function () { say('Não foi possível enviar a imagem. Tente outra foto ou atualize a página.', true); })
      .then(function () { file.value = ''; });
  });

  remove.addEventListener('click', function () {
    if (!window.confirm('Remover a imagem do topo?')) return;
    fetch('/admin/configuracoes/imagem-topo/remover', { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': csrf } })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) throw new Error();
        prev.style.backgroundImage = ''; prev.classList.add('empty'); remove.hidden = true; say('Imagem removida. O topo usa o fundo azul padrão.');
      }).catch(function () { say('Não foi possível remover. Atualize a página e tente de novo.', true); });
  });
})();
