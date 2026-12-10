// =========================================================
// SOLUTIO — páginas de links (Certidões / PDAF-PDDE)
// A lista vem do painel (campo de texto, um link por linha:
// "Título | descrição | endereço"). Sem conexão, fica a lista padrão do HTML.
// =========================================================
(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var EXT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';

  function parse(text) {
    return String(text || '').split('\n').map(function (line) {
      var p = line.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return null;
      var url = p[p.length - 1];
      if (!/^https?:\/\//i.test(url)) return null;
      return { title: p[0], desc: p.length > 2 ? p.slice(1, -1).join(' | ') : '', url: url };
    }).filter(Boolean);
  }

  function render(list, items) {
    list.innerHTML = items.map(function (it, i) {
      var host = '';
      try { host = new URL(it.url).hostname.replace(/^www\./, ''); } catch (e) {}
      var n = (i + 1 < 10 ? '0' : '') + (i + 1);
      return '<a class="link-item" href="' + esc(it.url) + '" target="_blank" rel="noopener">' +
        '<span class="link-num">' + n + '</span>' +
        '<span class="link-body"><strong>' + esc(it.title) + '</strong>' +
        (it.desc ? '<span>' + esc(it.desc) + '</span>' : '') +
        '<small>' + esc(host) + '</small></span>' +
        '<span class="link-go"><span class="lbl">Acessar</span> ' + EXT + '</span></a>';
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', function () {
    // cabeçalho, menu do celular, ano e botão claro/escuro
    var header = document.getElementById('siteHeader');
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 12); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('mainNav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    var btn = document.getElementById('themeToggle');
    var root = document.documentElement;
    if (btn) {
      var sync = function () {
        var dark = root.getAttribute('data-theme') === 'dark';
        btn.setAttribute('aria-pressed', String(dark));
        btn.setAttribute('aria-label', dark ? 'Mudar para modo claro' : 'Mudar para modo escuro');
      };
      sync();
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('solutio-theme', next); } catch (e) {}
        sync();
      });
    }

    // lista de links editável pelo painel
    var list = document.getElementById('linkList');
    var key = list && list.getAttribute('data-links-key');
    var url = window.SOLUTIO_SUPABASE_URL;
    var apikey = window.SOLUTIO_SUPABASE_ANON_KEY;
    if (!key || !url || !apikey) return;
    fetch(url + '/rest/v1/solutio_site_content_blocks?select=value&key=eq.' + encodeURIComponent(key), {
      headers: { apikey: apikey, Authorization: 'Bearer ' + apikey },
    })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) {
        var items = rows && rows[0] ? parse(rows[0].value) : [];
        if (items.length) render(list, items);
      })
      .catch(function (err) { console.warn('[Solutio] usando a lista de links padrão.', err); });
  });
})();
