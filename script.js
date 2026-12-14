// =========================================================
// SOLUTIO — interações do site
// =========================================================
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Header: sombra ao rolar ---------- */
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menu mobile ---------- */
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');
  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
    mainNav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        mainNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Empresa: abas Missão / Visão / Valores ---------- */
  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const panel = document.getElementById('tab-' + target);
      if (panel) panel.classList.add('active');
    });
  });

  /* ---------- Serviços: modal com detalhes ---------- */
  const serviceModal = document.getElementById('serviceModal');
  const serviceModalIcon = document.getElementById('serviceModalIcon');
  const serviceModalTitle = document.getElementById('serviceModalTitle');
  const serviceModalDesc = document.getElementById('serviceModalDesc');
  const serviceModalBody = document.getElementById('serviceModalBody');
  const serviceModalClose = document.getElementById('serviceModalClose');

  function openServiceModal(card) {
    const detail = document.getElementById(card.dataset.target);
    if (!detail || !serviceModal) return;
    const iconEl = card.querySelector('.s-icon');
    serviceModalIcon.className = 's-icon' + (iconEl ? ' ' + iconEl.className.replace('s-icon', '').trim() : '');
    serviceModalIcon.innerHTML = iconEl ? iconEl.innerHTML : '';
    serviceModalTitle.textContent = card.querySelector('h3') ? card.querySelector('h3').textContent : '';
    serviceModalDesc.textContent = card.querySelector('p') ? card.querySelector('p').textContent : '';
    serviceModalBody.innerHTML = detail.innerHTML;
    serviceModal.classList.add('open');
    serviceModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeServiceModal() {
    if (!serviceModal) return;
    serviceModal.classList.remove('open');
    serviceModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  document.querySelectorAll('.service-card').forEach(card => {
    card.addEventListener('click', () => openServiceModal(card));
  });
  if (serviceModalClose) serviceModalClose.addEventListener('click', closeServiceModal);
  if (serviceModal) {
    serviceModal.addEventListener('click', (e) => { if (e.target === serviceModal) closeServiceModal(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && serviceModal && serviceModal.classList.contains('open')) closeServiceModal();
  });

  /* ---------- Agenda tributária: calendário do mês atual ---------- */
  const MONTH_NAMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  // dia -> { tag, escopo }
  // Exposto em window.TAX_DAYS para que o painel admin (via content-loader.js)
  // possa substituir os prazos sem precisar editar este arquivo.
  window.TAX_DAYS = window.TAX_DAYS || {
    7:  { tag: 'FGTS', escopo: 'Federal' },
    15: { tag: 'EFD Contribuições', escopo: 'Federal' },
    20: { tag: 'Simples Nacional / INSS', escopo: 'Federal' },
    25: { tag: 'ICMS / IPI', escopo: 'Estadual' },
  };
  const TAX_DAYS = window.TAX_DAYS;

  // Feriados nacionais de data fixa (mês-dia). Feriados móveis (Carnaval,
  // Sexta-feira Santa, Corpus Christi) e locais não entram: a nota da agenda
  // já orienta a confirmar com a equipe.
  const FIXED_HOLIDAYS = {
    '1-1': 'Confraternização Universal', '4-21': 'Tiradentes', '5-1': 'Dia do Trabalho',
    '9-7': 'Independência', '10-12': 'Nossa Senhora Aparecida', '11-2': 'Finados',
    '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal',
  };
  const WEEKDAYS = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  const pad2 = (n) => String(n).padStart(2, '0');

  // Por que o dia não é útil (ou null se for dia útil)
  function nonBusinessReason(date) {
    const wd = date.getDay();
    if (wd === 0) return 'no domingo';
    if (wd === 6) return 'no sábado';
    const h = FIXED_HOLIDAYS[(date.getMonth() + 1) + '-' + date.getDate()];
    return h ? 'em feriado (' + h + ')' : null;
  }
  function previousBusinessDay(date) {
    const d = new Date(date);
    do { d.setDate(d.getDate() - 1); } while (nonBusinessReason(d));
    return d;
  }

  function renderCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed
    const today = now.getDate();

    document.getElementById('agendaTitle').textContent = `${MONTH_NAMES[month]} • ${year}`;
    document.getElementById('calendarMonthLabel').textContent = `${MONTH_NAMES[month]} ${year}`;
    document.getElementById('todayPill').textContent = `Hoje: ${today} ${MONTH_NAMES[month].slice(0,3).toLowerCase()}`;

    const firstDay = new Date(year, month, 1);
    // getDay(): 0=Dom..6=Sab -> convertendo para semana começando na Segunda
    let startOffset = firstDay.getDay() - 1;
    if (startOffset < 0) startOffset = 6;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-cell empty';
      grid.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement('div');
      cell.className = 'cal-cell';
      const info = TAX_DAYS[d];
      if (info) cell.classList.add('tagged');
      const reason = info ? nonBusinessReason(new Date(year, month, d)) : null;
      if (reason) {
        const prev = previousBusinessDay(new Date(year, month, d));
        cell.classList.add('due-warn');
        cell.title = 'Vence ' + reason + '. Antecipe para ' + WEEKDAYS[prev.getDay()] + ', ' + pad2(prev.getDate()) + '/' + pad2(prev.getMonth() + 1) + '.';
      }
      if (d === today) cell.classList.add('today');

      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = d;
      cell.appendChild(num);

      if (info) {
        const tag = document.createElement('span');
        tag.className = 'cal-tag';
        tag.textContent = info.tag;
        cell.appendChild(tag);
      }
      if (reason) {
        const warn = document.createElement('span');
        warn.className = 'cal-warn';
        warn.setAttribute('aria-hidden', 'true');
        warn.textContent = '!';
        cell.appendChild(warn);
      }
      grid.appendChild(cell);
    }

    // legenda lateral
    const legend = document.getElementById('agendaLegend');
    legend.innerHTML = '';
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    Object.keys(TAX_DAYS).sort((a,b) => a - b).forEach(day => {
      const info = TAX_DAYS[day];
      const li = document.createElement('li');
      const dayNum = parseInt(day, 10);
      const reason = dayNum <= daysInMonth ? nonBusinessReason(new Date(year, month, dayNum)) : null;
      let warnHtml = '';
      if (reason) {
        const prev = previousBusinessDay(new Date(year, month, dayNum));
        li.classList.add('due-warn');
        warnHtml = `<em class="legend-warn">⚠ Vence ${esc(reason)}. Alguns tributos são prorrogados e outros antecipados: para não correr risco, pague até <b>${WEEKDAYS[prev.getDay()]}, ${pad2(prev.getDate())}/${pad2(prev.getMonth() + 1)}</b>.</em>`;
      }
      li.innerHTML = `
        <div class="legend-left">
          <span class="legend-day">${esc(day)}</span>
          <div><strong>${esc(info.tag)}</strong><span>${esc(info.escopo)}</span>${warnHtml}</div>
        </div>
        ${reason
          ? '<svg class="legend-alert" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3L2 21h20L12 3z"/><path d="M12 10v5M12 18h.01"/></svg>'
          : '<svg class="legend-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>'}
      `;
      legend.appendChild(li);
    });
  }
  renderCalendar();
  window.renderCalendar = renderCalendar;

  /* ---------- Formulário de contato (Netlify Forms via AJAX) ---------- */
  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const body = new URLSearchParams(data).toString();

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      })
        .then(() => {
          form.hidden = true;
          document.getElementById('formSuccess').hidden = false;
        })
        .catch(() => {
          // fallback: envia normalmente se o fetch falhar
          form.submit();
        });
    });
  }

  /* ---------- Ano no rodapé ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Scroll reveal: seções aparecem suavemente ao rolar ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (revealEls.length && 'IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    // Sem suporte a IntersectionObserver (ou "menos movimento" ativado): mostra tudo direto.
    revealEls.forEach((el) => el.classList.add('in-view'));
  }

});

/* ---------- Botão modo claro/escuro ---------- */
(function () {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const root = document.documentElement;
  const sync = () => {
    const dark = root.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Mudar para modo claro' : 'Mudar para modo escuro');
  };
  sync();
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('solutio-theme', next); } catch (e) {}
    sync();
  });
})();
