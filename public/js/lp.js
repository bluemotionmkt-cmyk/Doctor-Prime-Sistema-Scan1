(function () {
  'use strict';
  var body = document.body;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* armazenamento indisponível */ } },
  };

  // 1) Guarda o parceiro atribuído no navegador (alternativa caso os cookies sejam apagados)
  var days = Number(body.dataset.refDays) || 30;
  var ref = body.dataset.ref;
  var refAt = Number(body.dataset.refAt);
  if (ref && refAt) store.set('dp_ref', { t: ref, at: refAt });
  var saved = store.get('dp_ref');
  var savedValid = saved && saved.t && saved.at && Date.now() - saved.at <= days * 86400000;

  var form = document.getElementById('lead-form');
  if (form) {
    if (savedValid) {
      form.elements.ref.value = saved.t;
      form.elements.ref_ts.value = String(saved.at);
    }

    // 2) Máscara de telefone
    var phone = form.elements.phone;
    phone.addEventListener('input', function () {
      var d = phone.value.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
      var out = d;
      if (d.length > 2) out = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 6 && d.length <= 10) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
      if (d.length === 11) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
      phone.value = out;
    });

    var alertBox = document.getElementById('form-alert');
    var button = form.querySelector('button[type=submit]');

    function setError(name, msg) {
      var el = document.getElementById('e-' + name);
      if (el) el.textContent = msg || '';
      var field = el && el.closest('.field');
      if (field) field.classList.toggle('has-error', !!msg);
    }
    function clearErrors() {
      ['name', 'phone', 'email', 'interest', 'consent'].forEach(function (n) { setError(n, ''); });
      alertBox.classList.remove('show');
      alertBox.textContent = '';
    }
    function showAlert(msg) {
      alertBox.textContent = msg;
      alertBox.classList.add('show');
    }

    // 3) Envio sem recarregar a página (com recuo para envio tradicional se o JavaScript falhar)
    form.addEventListener('submit', function (ev) {
      if (!window.fetch) return;
      ev.preventDefault();
      clearErrors();
      var fd = new FormData(form);
      var data = {};
      fd.forEach(function (v, k) { data[k] = v; });
      data.consent = form.elements.consent.checked;
      data.marketing = form.elements.marketing.checked;

      button.disabled = true;
      button.textContent = 'Enviando…';
      fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data),
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) { return { status: res.status, json: json }; });
      }).then(function (r) {
        if (r.json && r.json.ok) {
          document.getElementById('form-area').hidden = true;
          var ok = document.getElementById('form-success');
          var first = r.json.firstName ? ', ' + r.json.firstName : '';
          ok.querySelector('[data-first-name]').textContent = first;
          ok.hidden = false;
          ok.focus();
          return;
        }
        if (r.status === 422 && r.json.errors) {
          Object.keys(r.json.errors).forEach(function (k) { setError(k, r.json.errors[k]); });
          showAlert('Confira os campos destacados.');
          var firstBad = form.querySelector('.has-error input');
          if (firstBad) firstBad.focus();
        } else {
          showAlert((r.json && r.json.message) || 'Não foi possível enviar agora. Tente novamente em instantes.');
        }
      }).catch(function () {
        showAlert('Sem conexão. Verifique sua internet e tente novamente.');
      }).then(function () {
        button.disabled = false;
        button.textContent = 'Quero receber contato';
      });
    });
  }

  // 4) Aviso de cookies
  var bar = document.getElementById('cookie-bar');
  if (bar && !store.get('dp_cookie_ok')) {
    bar.classList.add('show');
    document.getElementById('cookie-ok').addEventListener('click', function () {
      store.set('dp_cookie_ok', true);
      bar.classList.remove('show');
    });
  }
})();

// Vídeos do YouTube: mostra a capa e só carrega o player quando a pessoa clica (página mais leve)
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('.yt'), function (a) {
    var img = a.querySelector('img');
    if (img) {
      var fallback = function () {
        if (img.dataset.fallback && img.src !== img.dataset.fallback) img.src = img.dataset.fallback;
        else img.style.visibility = 'hidden';   // sem capa: fica o fundo preto com o botão de play
      };
      // vídeos sem capa em alta resolução devolvem uma imagem cinza de 120 px
      img.addEventListener('load', function () { if (img.naturalWidth && img.naturalWidth <= 120) fallback(); });
      img.addEventListener('error', fallback);
      if (img.complete && img.naturalWidth && img.naturalWidth <= 120) fallback();
    }
    a.addEventListener('click', function (ev) {
      if (!a.dataset.embed) return;
      ev.preventDefault();
      var f = document.createElement('iframe');
      f.src = a.dataset.embed;
      f.title = a.getAttribute('aria-label') || 'Vídeo';
      f.setAttribute('allow', 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      a.replaceWith(f);
      f.focus();
    });
  });
})();
