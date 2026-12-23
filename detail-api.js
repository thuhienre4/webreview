document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get('id');
  const requestedBrand = params.get('brand') || '';
  const offers = await fetch('/api/offers', { signal: AbortSignal.timeout(8000) }).then((response) => response.ok ? response.json() : []).catch(() => []);
  const primary = offers.find((item) => item.id === requestedId)
    || offers.find((item) => requestedBrand && item.brand.toLowerCase() === requestedBrand.toLowerCase());
  const brand = primary?.brand || requestedBrand || 'This brand';
  const domain = primary?.domain || params.get('domain') || '';
  const brandOffers = offers.filter((item) => item.brand.toLowerCase() === brand.toLowerCase());
  const codeOffers = brandOffers.filter((item) => item.hasCode);
  const hasCodes = codeOffers.length > 0;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  // Ngày kiểm tra thật với hãng (admin nhập). Không có ngày thì không ghi "Verified".
  const parseDay = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value || '') ? new Date(`${value}T00:00:00`) : null);
  const formatDay = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const verifiedDates = brandOffers.map((item) => parseDay(item.verifiedAt)).filter(Boolean).sort((a, b) => b - a);
  const lastChecked = verifiedDates[0] || null;

  document.querySelectorAll('[data-brand]').forEach((node) => { node.textContent = brand; });

  const logo = document.querySelector('[data-logo-image]');
  if (primary?.logo || domain) {
    logo.src = primary?.logo || `https://www.google.com/s2/favicons?sz=256&domain=${encodeURIComponent(domain)}`;
    logo.alt = `${brand} logo`;
  } else {
    logo.closest('.store-logo')?.setAttribute('hidden', '');
  }

  const brandHref = primary?.id ? `/go/${encodeURIComponent(primary.id)}` : (domain ? `https://${domain}` : 'products.html');
  const storeLogoLink = logo.closest('.store-logo');
  if (storeLogoLink) {
    storeLogoLink.href = brandHref;
    storeLogoLink.setAttribute('aria-label', `Visit the official ${brand} website`);
  }
  document.querySelectorAll('.shop-now').forEach((shopNow) => {
    shopNow.href = brandHref;
    if (!hasCodes) shopNow.textContent = `Visit ${brand}`;
  });

  // Tiêu đề: có mã thì "Coupons & Promo Codes", không có mã thì "Plans, Pricing & Features".
  const title = document.querySelector('[data-page-title]');
  const monthLabel = lastChecked ? ` – ${lastChecked.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` : '';
  if (hasCodes) {
    title.innerHTML = `<span data-brand>${escapeHtml(brand)}</span> Coupons &amp; Promo Codes${escapeHtml(monthLabel)}`;
    document.title = `${brand} Coupons & Promo Codes | Review Hubs`;
    document.querySelector('[data-saving-line]')?.removeAttribute('hidden');
  } else {
    title.innerHTML = `<span data-brand>${escapeHtml(brand)}</span> Plans, Pricing &amp; Features`;
    document.title = `${brand} Plans, Pricing & Features | Review Hubs`;
    document.querySelectorAll('[data-code-only]').forEach((node) => { node.hidden = true; });
    const eyebrow = document.querySelector('[data-eyebrow]');
    if (eyebrow) eyebrow.textContent = 'PLANS & PRICING';
  }

  const codeCount = document.querySelector('[data-code-count]');
  if (codeCount) codeCount.textContent = String(codeOffers.length);

  const lastCheckedNode = document.querySelector('[data-last-checked]');
  if (lastCheckedNode && lastChecked) {
    lastCheckedNode.textContent = `Last checked with ${brand}: ${formatDay(lastChecked)}`;
    lastCheckedNode.hidden = false;
  }

  // Danh sách: chỉ ưu đãi thật từ admin. Không có mã thì ẩn thẻ coupon.
  const results = document.querySelector('.coupon-results');
  const list = document.querySelector('.coupon-list');
  const shown = hasCodes ? brandOffers : [];
  if (!shown.length) {
    results.hidden = true;
    document.querySelector('[data-plans-panel]')?.removeAttribute('hidden');
  } else {
    document.querySelector('[data-results-title]').innerHTML = `Current <span data-brand>${escapeHtml(brand)}</span> offers`;
    list.innerHTML = shown.map((item) => {
      const value = (item.discount || 'DEAL').replace(/\s*off/i, '');
      const verified = parseDay(item.verifiedAt);
      const badges = item.featured ? '<span>★ FEATURED</span>' : '';
      const meta = [
        item.expiry ? `Expires ${escapeHtml(item.expiry)}` : '',
        verified ? `<span class="verified">✓ Verified with ${escapeHtml(brand)} on ${formatDay(verified)}</span>` : '<span class="unverified">Not yet verified by us</span>',
      ].filter(Boolean).join(' &nbsp;·&nbsp; ');
      const actionLabel = item.hasCode ? 'Get Code' : 'Get Deal';
      return `<article class="coupon-card" data-kind="${escapeHtml(item.type)}">
        <div class="coupon-value"><small>${item.type === 'code' ? 'UP TO' : 'OFFER'}</small><strong>${escapeHtml(value)}</strong><span>${/off/i.test(item.discount) ? 'OFF' : 'DEAL'}</span></div>
        <div class="coupon-copy"><h3>${escapeHtml(item.title)}</h3>${badges ? `<div class="coupon-badges">${badges}</div>` : ''}${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}<p class="coupon-meta">${meta}</p></div>
        <button class="get-code" type="button" data-offer-id="${escapeHtml(item.id)}" data-has-code="${item.hasCode ? 'true' : 'false'}">${actionLabel}</button>
      </article>`;
    }).join('');
  }

  // Chỉ giữ các nút lọc có ưu đãi tương ứng.
  const kinds = new Set(shown.map((item) => item.type));
  const filters = document.querySelectorAll('[data-filter]');
  filters.forEach((filter) => {
    if (filter.dataset.filter !== 'all' && !kinds.has(filter.dataset.filter)) filter.hidden = true;
  });
  if (kinds.size < 2) document.querySelector('.coupon-filters')?.setAttribute('hidden', '');
  filters.forEach((filter) => filter.addEventListener('click', () => {
    filters.forEach((button) => button.classList.remove('active'));
    filter.classList.add('active');
    document.querySelectorAll('.coupon-card').forEach((card) => {
      card.hidden = filter.dataset.filter !== 'all' && card.dataset.kind !== filter.dataset.filter;
    });
  }));

  const modal = document.querySelector('.code-modal');
  const codeOutput = document.querySelector('.revealed-code');
  const copyButton = document.querySelector('.copy-code');
  let activeOfferId = '';
  const close = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  };

  list.addEventListener('click', async (event) => {
    const button = event.target.closest('.get-code');
    if (!button) return;
    const id = button.dataset.offerId;
    if (!id) return;
    if (button.dataset.hasCode !== 'true') {
      window.location.href = `/go/${encodeURIComponent(id)}`;
      return;
    }

    button.disabled = true;
    try {
      const response = await fetch(`/api/offers/${encodeURIComponent(id)}/code`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Code unavailable');
      activeOfferId = id;
      codeOutput.textContent = result.code;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector('.modal-close').addEventListener('click', close);
  modal.addEventListener('click', (event) => { if (event.target === modal) close(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeOutput.textContent);
      copyButton.textContent = 'Copied! Open Store';
      if (activeOfferId) window.open(`/go/${encodeURIComponent(activeOfferId)}`, '_blank', 'noopener');
      setTimeout(() => { copyButton.textContent = 'Copy Code'; }, 1800);
    } catch {
      copyButton.textContent = 'Select and copy the code above';
    }
  });
});
