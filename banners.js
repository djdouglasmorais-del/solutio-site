// =========================================================
// SOLUTIO — carrossel de banners do topo
// - Os banners vêm do Supabase (tabela solutio_site_banners),
//   editados pelo painel /admin.html.
// - Se o Supabase não responder, ficam os banners padrão do HTML.
// - Gira sozinho a cada 7s; pausa com o mouse em cima, com o
//   foco do teclado ou quando a aba não está visível.
// =========================================================
(function () {
  var INTERVAL = 7000;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function isExternal(url) { return /^https?:\/\//i.test(url || ''); }
  function safeUrl(url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (/^(https?:\/\/|#|mailto:|tel:)/i.test(url)) return url;
    if (/^[a-z0-9\-_.\/]+(\.html)?(#[\w\-]*)?$/i.test(url)) return url; // página do próprio site
    return '';
  }

  function slideHtml(b) {
    var url = safeUrl(b.cta_url);
    var tgt = isExternal(url) ? ' target="_blank" rel="noopener"' : '';
    var hasText = !!(b.title || b.subtitle || b.eyebrow);
    var cls = 'banner-slide' + (b.image_url ? ' has-image' : '') + (b.image_url && !hasText ? ' image-only' : '');
    var img = b.image_url ? '<img class="banner-img" src="' + esc(b.image_url) + '" alt="' + esc(b.title || 'Destaque da Solutio') + '" loading="lazy">' : '';

    if (b.image_url && !hasText) {
      // Banner pronto (arte com o texto já escrito): mostra a arte inteira,
      // com o fundo preenchido pela própria imagem desfocada; ela toda é clicável
      img = '<img class="banner-img-fill" src="' + esc(b.image_url) + '" alt="" aria-hidden="true" loading="lazy">' +
            '<img class="banner-img banner-img-full" src="' + esc(b.image_url) + '" alt="' + esc(b.title || 'Destaque da Solutio') + '" loading="lazy">';
      return url
        ? '<a class="' + cls + '" href="' + esc(url) + '"' + tgt + '>' + img + '</a>'
        : '<div class="' + cls + '">' + img + '</div>';
    }

    // Foto ilustrativa: fica à direita, em tons da marca, sumindo em degradê para a esquerda
    if (b.image_url) {
      img = '<div class="banner-photo' + (b.photo_color ? ' keep-color' : '') + '" aria-hidden="true"><img src="' + esc(b.image_url) + '" alt="" loading="lazy"></div>';
    }
    var content = '<div class="banner-content">' +
      (b.eyebrow ? '<span class="banner-eyebrow">' + esc(b.eyebrow) + '</span>' : '') +
      (b.title ? '<h2>' + esc(b.title) + '</h2>' : '') +
      (b.subtitle ? '<p>' + esc(b.subtitle) + '</p>' : '') +
      (url && b.cta_label ? '<a href="' + esc(url) + '" class="btn btn-gold btn-sm"' + tgt + '>' + esc(b.cta_label) + ' →</a>' : '') +
      '</div>';
    var emblem = b.image_url ? '' : '<img class="banner-emblem" src="banner-emblema.png" alt="" aria-hidden="true">';
    return '<div class="' + cls + '">' + img + content + emblem + '</div>';
  }

  function Carousel(root) {
    this.root = root;
    this.track = root.querySelector('#bannerTrack');
    this.dotsEl = root.querySelector('#bannerDots');
    this.prev = root.querySelector('#bannerPrev');
    this.next = root.querySelector('#bannerNext');
    this.index = 0;
    this.timer = null;
    this.paused = false;
    this.reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var self = this;

    this.prev.addEventListener('click', function () { self.go(self.index - 1, true); });
    this.next.addEventListener('click', function () { self.go(self.index + 1, true); });

    root.addEventListener('mouseenter', function () { self.pause(true); });
    root.addEventListener('mouseleave', function () { self.pause(false); });
    root.addEventListener('focusin', function () { self.pause(true); });
    root.addEventListener('focusout', function () { self.pause(false); });
    document.addEventListener('visibilitychange', function () { self.pause(document.hidden); });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { self.go(self.index - 1, true); }
      if (e.key === 'ArrowRight') { self.go(self.index + 1, true); }
    });

    // arrastar com o dedo no celular
    var startX = null;
    root.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) self.go(self.index + (dx < 0 ? 1 : -1), true);
      startX = null;
    }, { passive: true });

    this.refresh();
  }

  Carousel.prototype.slides = function () { return this.track.querySelectorAll('.banner-slide'); };

  Carousel.prototype.refresh = function () {
    var slides = this.slides();
    var self = this;
    this.index = 0;
    this.dotsEl.innerHTML = '';
    slides.forEach(function (s, i) {
      s.classList.toggle('is-active', i === 0);
      s.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
      s.setAttribute('role', 'group');
      s.setAttribute('aria-roledescription', 'destaque');
      s.setAttribute('aria-label', (i + 1) + ' de ' + slides.length);
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'banner-dot' + (i === 0 ? ' is-active' : '');
      d.setAttribute('role', 'tab');
      d.setAttribute('aria-label', 'Ir para o destaque ' + (i + 1));
      d.innerHTML = '<span></span>';
      d.addEventListener('click', function () { self.go(i, true); });
      self.dotsEl.appendChild(d);
    });
    this.root.classList.toggle('single', slides.length < 2);
    // fotos verticais/estreitas aparecem inteiras (sem zoom exagerado)
    this.root.querySelectorAll('.banner-photo img').forEach(function (im) {
      var mark = function () {
        if (im.naturalWidth && im.naturalWidth / im.naturalHeight < 1.25) im.parentNode.classList.add('is-narrow');
      };
      if (im.complete) mark(); else im.addEventListener('load', mark);
    });
    this.syncLinks();
    this.restart();
  };

  // links dentro de banners escondidos não recebem foco do teclado
  Carousel.prototype.syncLinks = function () {
    var self = this;
    this.slides().forEach(function (s, i) {
      var focusables = s.matches('a') ? [s] : s.querySelectorAll('a');
      Array.prototype.forEach.call(focusables, function (a) {
        a.tabIndex = i === self.index ? 0 : -1;
      });
    });
  };

  Carousel.prototype.go = function (i, user) {
    var slides = this.slides();
    if (!slides.length) return;
    var n = slides.length;
    this.index = (i + n) % n;
    var self = this;
    slides.forEach(function (s, k) {
      s.classList.toggle('is-active', k === self.index);
      s.setAttribute('aria-hidden', k === self.index ? 'false' : 'true');
    });
    this.dotsEl.querySelectorAll('.banner-dot').forEach(function (d, k) {
      d.classList.toggle('is-active', k === self.index);
      d.setAttribute('aria-selected', k === self.index ? 'true' : 'false');
    });
    this.syncLinks();
    if (user) this.restart();
  };

  Carousel.prototype.restart = function () {
    var self = this;
    clearInterval(this.timer);
    this.root.classList.remove('is-paused');
    // reinicia a barrinha de progresso do ponto ativo
    var active = this.dotsEl.querySelector('.banner-dot.is-active span');
    if (active) { active.style.animation = 'none'; void active.offsetWidth; active.style.animation = ''; }
    if (this.reduced || this.slides().length < 2) return;
    this.timer = setInterval(function () { if (!self.paused) self.go(self.index + 1); }, INTERVAL);
  };

  Carousel.prototype.pause = function (on) {
    this.paused = on;
    this.root.classList.toggle('is-paused', on);
  };

  function init() {
    var root = document.getElementById('bannerCarousel');
    if (!root) return;
    var carousel = new Carousel(root);

    var url = window.SOLUTIO_SUPABASE_URL;
    var key = window.SOLUTIO_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    fetch(url + '/rest/v1/solutio_site_banners?select=*&active=eq.true&order=position.asc,created_at.asc', {
      headers: { apikey: key, Authorization: 'Bearer ' + key },
    })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (rows) {
        if (!rows || !rows.length) return; // nenhum banner ativo: mantém os padrões
        carousel.track.innerHTML = rows.map(slideHtml).join('');
        carousel.refresh();
      })
      .catch(function (err) {
        console.warn('[Solutio] não foi possível carregar os banners, usando os padrões.', err);
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
