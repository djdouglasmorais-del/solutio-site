// =========================================================
// SOLUTIO — Painel: gerenciador dos banners do topo
// Usa o mesmo login do painel (admin.js). Cada banner pode ser:
//  - só texto (fundo azul da marca, montado automaticamente), ou
//  - imagem de fundo + texto por cima, ou
//  - só imagem (arte pronta, com o texto já escrito nela).
// =========================================================
(function () {
  var BUCKET = 'solutio-site-banners';
  var MAX_W = 2000; // largura máxima da imagem enviada (reduz o peso)
  var supabase = null;
  var items = [];      // estado local
  var removed = [];    // ids apagados (removidos ao salvar)
  var dirty = false;
  var el = {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function shell() {
    var root = document.getElementById('bannerManager');
    root.innerHTML =
      '<details class="admin-section" open><summary>Banners do topo (carrossel)</summary><div class="section-body">' +
        '<p class="bm-help">Os banners giram sozinhos no topo do site, na ordem desta lista. ' +
        'Você pode <strong>só escrever o texto</strong> (o site monta o banner nas cores da marca) ' +
        'ou <strong>enviar uma imagem</strong>. Tamanho ideal da imagem: <strong>1600 × 500 px</strong>, com o conteúdo importante no centro. ' +
        'Se a imagem já tiver o texto escrito nela, deixe Título e Texto em branco.</p>' +
        '<div id="bmList" class="bm-list"></div>' +
        '<div class="bm-bar">' +
          '<button type="button" class="btn btn-outline btn-sm" id="bmAdd">+ Adicionar banner</button>' +
          '<span class="status" id="bmStatus"></span>' +
          '<button type="button" class="btn btn-dark btn-sm" id="bmSave">Salvar banners</button>' +
        '</div>' +
      '</div></details>';
    el.list = root.querySelector('#bmList');
    el.status = root.querySelector('#bmStatus');
    el.save = root.querySelector('#bmSave');
    root.querySelector('#bmAdd').addEventListener('click', function () {
      items.push({ id: null, active: true, photo_color: false, image_url: '', eyebrow: '', title: 'Novo banner', subtitle: '', cta_label: '', cta_url: '' });
      markDirty();
      render();
      var cards = el.list.querySelectorAll('.bm-item');
      var last = cards[cards.length - 1];
      if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); var t = last.querySelector('[data-f="title"]'); if (t) t.select(); }
    });
    el.save.addEventListener('click', save);
    window.addEventListener('beforeunload', function (e) {
      if (dirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }

  function status(text, kind) {
    el.status.textContent = text;
    el.status.className = 'status' + (kind ? ' ' + kind : '');
  }
  function markDirty() {
    dirty = true;
    status('Alterações ainda não salvas.', 'warn');
  }

  function preview(it) {
    var hasText = it.title || it.subtitle || it.eyebrow;
    var bg = it.image_url ? '<img src="' + esc(it.image_url) + '" alt="">' : '';
    var txt = hasText ? '<div class="bm-pv-text">' +
      (it.eyebrow ? '<em>' + esc(it.eyebrow) + '</em>' : '') +
      (it.title ? '<b>' + esc(it.title) + '</b>' : '') +
      (it.cta_label ? '<i>' + esc(it.cta_label) + ' →</i>' : '') + '</div>' : '';
    return '<div class="bm-preview' + (it.image_url ? ' has-img' : '') + (it.photo_color ? ' color' : '') + (it.image_url && !hasText ? ' only-img' : '') + '">' + bg + txt + '</div>';
  }

  function field(i, key, label, val, opts) {
    opts = opts || {};
    var id = 'bm_' + i + '_' + key;
    var input = opts.textarea
      ? '<textarea id="' + id + '" data-i="' + i + '" data-f="' + key + '" rows="2">' + esc(val) + '</textarea>'
      : '<input id="' + id + '" data-i="' + i + '" data-f="' + key + '" type="text" value="' + esc(val) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + '>';
    return '<div class="field"><label for="' + id + '">' + label + '</label>' + input + (opts.hint ? '<div class="hint">' + opts.hint + '</div>' : '') + '</div>';
  }

  function render() {
    if (!items.length) {
      el.list.innerHTML = '<div class="bm-empty">Nenhum banner. Clique em <strong>+ Adicionar banner</strong>. Enquanto a lista estiver vazia, o site mostra os banners padrão.</div>';
      return;
    }
    el.list.innerHTML = items.map(function (it, i) {
      return '<div class="bm-item' + (it.active ? '' : ' is-off') + '">' +
        '<div class="bm-top">' +
          '<span class="bm-num">' + (i + 1) + '</span>' +
          '<label class="bm-switch"><input type="checkbox" data-i="' + i + '" data-f="active"' + (it.active ? ' checked' : '') + '> Mostrar no site</label>' +
          '<span class="bm-actions">' +
            '<button type="button" class="bm-btn" data-act="up" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' title="Subir">↑</button>' +
            '<button type="button" class="bm-btn" data-act="down" data-i="' + i + '"' + (i === items.length - 1 ? ' disabled' : '') + ' title="Descer">↓</button>' +
            '<button type="button" class="bm-btn danger" data-act="del" data-i="' + i + '" title="Excluir">Excluir</button>' +
          '</span>' +
        '</div>' +
        '<div class="bm-grid">' +
          '<div class="bm-left">' + preview(it) +
            '<div class="bm-img-actions">' +
              '<label class="btn btn-outline btn-sm bm-upload">' + (it.image_url ? 'Trocar imagem' : 'Enviar imagem') +
                '<input type="file" accept="image/jpeg,image/png,image/webp" data-i="' + i + '" data-act="file" hidden></label>' +
              (it.image_url ? '<button type="button" class="link-btn" data-act="noimg" data-i="' + i + '">Remover imagem</button>' : '') +
            '</div>' +
            (it.image_url ? '<label class="bm-switch bm-color"><input type="checkbox" data-i="' + i + '" data-f="photo_color"' + (it.photo_color ? ' checked' : '') + '> Manter foto colorida</label>' : '') +
            '<div class="hint">Opcional · JPG, PNG ou WebP. Por padrão a foto fica nos tons da marca.</div>' +
          '</div>' +
          '<div class="bm-right">' +
            field(i, 'eyebrow', 'Etiqueta (texto pequeno em dourado)', it.eyebrow, { ph: 'Ex.: Novidade' }) +
            field(i, 'title', 'Título', it.title) +
            field(i, 'subtitle', 'Texto', it.subtitle, { textarea: true }) +
            '<div class="row2">' +
              field(i, 'cta_label', 'Texto do botão', it.cta_label, { ph: 'Ex.: Saiba mais' }) +
              field(i, 'cta_url', 'Link do botão', it.cta_url, { ph: 'https://… ou #contato', hint: 'Endereço completo (https://…), uma página do site (certidoes.html) ou uma seção (#contato).' }) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function onInput(e) {
    var t = e.target;
    if (!t.dataset || t.dataset.i === undefined || !t.dataset.f) return;
    var it = items[+t.dataset.i];
    if (t.dataset.f === 'active') {
      it.active = t.checked;
      t.closest('.bm-item').classList.toggle('is-off', !t.checked);
    } else if (t.dataset.f === 'photo_color') {
      it.photo_color = t.checked;
      var pv0 = t.closest('.bm-item').querySelector('.bm-preview');
      if (pv0) pv0.outerHTML = preview(it);
    } else {
      it[t.dataset.f] = t.value;
      var pv = t.closest('.bm-item').querySelector('.bm-preview');
      if (pv) pv.outerHTML = preview(it);
    }
    markDirty();
  }

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT') return;
    var i = +b.dataset.i;
    var act = b.dataset.act;
    if (act === 'up' && i > 0) { var a = items[i - 1]; items[i - 1] = items[i]; items[i] = a; }
    else if (act === 'down' && i < items.length - 1) { var c = items[i + 1]; items[i + 1] = items[i]; items[i] = c; }
    else if (act === 'del') {
      if (!window.confirm('Excluir o banner "' + (items[i].title || 'sem título') + '"? (só vale depois de clicar em Salvar banners)')) return;
      if (items[i].id) removed.push(items[i].id);
      items.splice(i, 1);
    }
    else if (act === 'noimg') { items[i].image_url = ''; }
    else return;
    markDirty();
    render();
  }

  // reduz a imagem no navegador antes de enviar (fotos de celular são enormes)
  function shrink(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return resolve(file);
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        if (img.width <= MAX_W && file.size < 1.5 * 1024 * 1024) return resolve(file);
        var scale = Math.min(1, MAX_W / img.width);
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (blob) { resolve(blob ? new File([blob], 'banner.webp', { type: 'image/webp' }) : file); }, 'image/webp', 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  function onFile(e) {
    var t = e.target;
    if (t.dataset.act !== 'file' || !t.files || !t.files[0]) return;
    var i = +t.dataset.i;
    var original = t.files[0];
    status('Preparando a imagem...', '');
    shrink(original).then(function (file) {
      if (file.size > 5 * 1024 * 1024) { status('Imagem muito grande (máx. 5 MB). Tente outra.', 'err'); return; }
      var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      var path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      status('Enviando a imagem...', '');
      return supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false })
        .then(function (res) {
          if (res.error) { status('Erro ao enviar a imagem: ' + res.error.message, 'err'); return; }
          var pub = supabase.storage.from(BUCKET).getPublicUrl(path);
          items[i].image_url = pub.data.publicUrl;
          render();
          markDirty();
          status('Imagem enviada. Clique em "Salvar banners" para publicar.', 'warn');
        });
    });
  }

  function load(client, doneMsg) {
    supabase = client;
    if (!el.list) {
      shell();
      el.list.addEventListener('input', onInput);
      el.list.addEventListener('change', function (e) { if (e.target.dataset.f === 'active' || e.target.dataset.f === 'photo_color') onInput(e); onFile(e); });
      el.list.addEventListener('click', onClick);
    }
    status('Carregando banners...', '');
    supabase.from('solutio_site_banners').select('*').order('position', { ascending: true }).order('created_at', { ascending: true })
      .then(function (res) {
        if (res.error) { status('Erro ao carregar banners: ' + res.error.message, 'err'); return; }
        items = res.data.map(function (r) {
          return { id: r.id, active: r.active, photo_color: !!r.photo_color, image_url: r.image_url || '', eyebrow: r.eyebrow || '', title: r.title || '', subtitle: r.subtitle || '', cta_label: r.cta_label || '', cta_url: r.cta_url || '' };
        });
        removed = [];
        dirty = false;
        render();
        if (doneMsg) status(doneMsg, 'ok');
        else status(items.length + ' banner(s) carregado(s).', '');
      });
  }

  function save() {
    el.save.disabled = true;
    status('Salvando banners...', '');
    var rows = items.map(function (it, i) {
      var row = {
        position: i + 1, active: !!it.active, photo_color: !!it.photo_color,
        image_url: it.image_url || null, eyebrow: it.eyebrow.trim() || null, title: it.title.trim() || null,
        subtitle: it.subtitle.trim() || null, cta_label: it.cta_label.trim() || null, cta_url: it.cta_url.trim() || null,
      };
      if (it.id) row.id = it.id;
      return row;
    });
    var withId = rows.filter(function (r) { return r.id; });
    var withoutId = rows.filter(function (r) { return !r.id; });
    var jobs = [];
    if (removed.length) jobs.push(supabase.from('solutio_site_banners').delete().in('id', removed));
    if (withId.length) jobs.push(supabase.from('solutio_site_banners').upsert(withId, { onConflict: 'id' }));
    if (withoutId.length) jobs.push(supabase.from('solutio_site_banners').insert(withoutId));
    Promise.all(jobs).then(function (results) {
      el.save.disabled = false;
      var err = results.filter(function (r) { return r && r.error; })[0];
      if (err) { status('Erro ao salvar: ' + err.error.message, 'err'); return; }
      dirty = false;
      load(supabase, 'Banners salvos às ' + new Date().toLocaleTimeString('pt-BR') + '. O site já mostra a nova versão.');
    });
  }

  window.SolutioBanners = { load: load, saveIfDirty: function () { if (dirty && supabase) save(); } };
})();
