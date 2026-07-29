/* ============================================================
   JM CONSTRUCCIÓN — JavaScript vanilla
   1. Medición de eventos
   2. Menú móvil
   3. Vista previa de servicios que sigue al cursor
   4. Validación del formulario + envío por WhatsApp y e-mail
   5. Preguntas frecuentes (acordeón)
   6. Aparición al hacer scroll
   7. Año actual
   ============================================================ */

(function () {
  'use strict';

  var WHATSAPP = '5493516671475'; // 54 + 9 + 351 + número
  var ACCESS_KEY = 'a3c67e7c-218e-4e3a-963d-eaa57618f93f'; // Web3Forms: reenvía el formulario por e-mail

  /* ---------- 1. Medición ----------
     Envía un evento a Vercel Web Analytics si está disponible.
     Si no lo está (o el plan no incluye eventos), no hace nada. */
  function track(nombre, datos) {
    try {
      if (typeof window.va === 'function') window.va('event', { name: nombre, data: datos || {} });
    } catch (e) { /* la medición nunca debe romper la página */ }
  }

  // Clics en cualquier enlace marcado con data-track
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-track]') : null;
    if (el) track(el.getAttribute('data-track'));
  });

  /* ---------- 2. Menú móvil ---------- */
  var burger = document.getElementById('burger');
  var bar = document.querySelector('.head__bar');

  if (burger && bar) {
    burger.addEventListener('click', function () {
      var open = bar.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    });
    bar.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        bar.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- 3. Vista previa de servicios ----------
     Al pasar el mouse por una fila se muestra la foto de ese servicio
     siguiendo al cursor. Se desactiva en pantallas táctiles. */
  var preview = document.getElementById('svcPreview');
  var list = document.getElementById('svcList');
  var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  if (preview && list && finePointer) {
    var img = preview.querySelector('img');
    var targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = null;

    function loop() {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      preview.style.transform =
        'translate(' + currentX + 'px,' + currentY + 'px) translate(-50%,-50%)' +
        (preview.classList.contains('is-on') ? ' scale(1)' : ' scale(.94)');
      raf = requestAnimationFrame(loop);
    }

    list.addEventListener('mousemove', function (e) {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!raf) { currentX = targetX; currentY = targetY; loop(); }
    });

    Array.prototype.forEach.call(list.querySelectorAll('.svc__row'), function (row) {
      row.addEventListener('mouseenter', function () {
        var src = row.getAttribute('data-img');
        if (src && img.getAttribute('src') !== src) img.setAttribute('src', src);
        preview.classList.add('is-on');
      });
    });

    list.addEventListener('mouseleave', function () {
      preview.classList.remove('is-on');
    });
  }

  /* ---------- 4. Formulario ---------- */
  var form = document.getElementById('leadForm');
  var okMsg = document.getElementById('formOk');

  var rules = {
    nombre: {
      test: function (v) { return v.trim().length >= 2; },
      msg: 'Escribí tu nombre.'
    },
    email: {
      test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
      msg: 'Revisá el correo: falta el @ o el dominio.'
    },
    telefono: {
      test: function (v) { return v.replace(/\D/g, '').length >= 8; },
      msg: 'Ingresá un teléfono con característica, por ejemplo 351 1234567.'
    },
    mensaje: {
      test: function (v) { return v.trim().length >= 10; },
      msg: 'Contanos un poco más: qué trabajo necesitás y dónde.'
    }
  };

  function validateField(field) {
    var rule = rules[field.name];
    if (!rule) return true;
    var wrapper = field.closest('.field');
    var slot = wrapper.querySelector('.error');
    if (rule.test(field.value)) {
      wrapper.classList.remove('is-invalid');
      slot.textContent = '';
      field.removeAttribute('aria-invalid');
      return true;
    }
    wrapper.classList.add('is-invalid');
    slot.textContent = rule.msg;
    field.setAttribute('aria-invalid', 'true');
    return false;
  }

  if (form) {
    Object.keys(rules).forEach(function (name) {
      var field = form.elements[name];
      if (!field) return;
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
      });
      field.addEventListener('blur', function () {
        if (field.value.trim() !== '') validateField(field);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var firstInvalid = null;
      Object.keys(rules).forEach(function (name) {
        var field = form.elements[name];
        if (!validateField(field) && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var texto =
        'Hola JM Construcción, quiero pedir un presupuesto.\n\n' +
        'Nombre: ' + form.elements.nombre.value.trim() + '\n' +
        'E-mail: ' + form.elements.email.value.trim() + '\n' +
        'Teléfono: ' + form.elements.telefono.value.trim() + '\n' +
        'Consulta: ' + form.elements.mensaje.value.trim();

      track('formulario-enviado');

      // 1) WhatsApp primero y de forma sincrónica: si se abriera después
      //    del fetch, el navegador lo bloquearía por no venir directo del clic.
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');

      // 2) Copia por e-mail, en segundo plano
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: ACCESS_KEY,
          subject: 'Consulta desde la web — ' + form.elements.nombre.value.trim(),
          from_name: 'Landing JM Construcción',
          nombre: form.elements.nombre.value.trim(),
          email: form.elements.email.value.trim(),
          telefono: form.elements.telefono.value.trim(),
          mensaje: form.elements.mensaje.value.trim(),
          botcheck: form.elements.botcheck ? form.elements.botcheck.checked : false
        })
      }).catch(function () {
        // Si falla el mail, la consulta igual llegó por WhatsApp
      });

      if (okMsg) {
        okMsg.textContent = 'Listo. Te abrimos WhatsApp y nos llega una copia por mail.';
        okMsg.hidden = false;
        setTimeout(function () { okMsg.hidden = true; }, 6000);
      }
      form.reset();
    });
  }

  /* ---------- 5. Preguntas frecuentes: una respuesta abierta por vez ---------- */
  var faqList = document.getElementById('faqList');
  if (faqList) {
    var qas = faqList.querySelectorAll('.qa');
    Array.prototype.forEach.call(qas, function (qa) {
      qa.addEventListener('toggle', function () {
        if (!qa.open) return;
        Array.prototype.forEach.call(qas, function (other) {
          if (other !== qa) other.open = false;
        });
      });
    });
  }

  /* ---------- 6. Aparición al hacer scroll ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    Array.prototype.forEach.call(items, function (el) { obs.observe(el); });
  } else {
    Array.prototype.forEach.call(items, function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- 7. Año ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
