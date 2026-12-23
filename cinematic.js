/* Hiệu ứng điện ảnh: hiện khi cuộn, parallax ảnh nền hero, vệt sáng theo chuột. Xem cinematic.css. */
(() => {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const root = document.documentElement;
  root.classList.add('cine-js');

  // Những khối sẽ trượt lên khi cuộn tới (trừ phần mở đầu đã có hiệu ứng riêng).
  const SELECTOR = [
    '.featured-brands-section', '.hot-deals .section-kicker', '.hot-deals h2', '.deal-disclaimer', '.deal-card', '.deal-more-wrap',
    '.category-section h2', '.category-grid > *',
    '.product-card', '.product-filters', '.story-card', '.category-navigation',
    '.trending-row', '.trending-coupons h2',
    '.coupon-results', '.coupon-card', '.store-panel', '.coupon-info', '.plans-panel',
    '.legal-article h2', '.site-footer-grid > *',
  ].join(',');

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('cine-in');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  const scan = () => {
    const fresh = [...document.querySelectorAll(SELECTOR)].filter((el) => !el.classList.contains('cine-reveal'));
    // Thứ tự trong cùng một hàng để tạo độ trễ lần lượt.
    const groups = new Map();
    fresh.forEach((el) => {
      const key = el.parentElement;
      const i = groups.get(key) || 0;
      groups.set(key, i + 1);
      el.style.setProperty('--cine-i', String(Math.min(i, 8)));
      el.classList.add('cine-reveal');
      // Khối đang nằm sẵn trong màn hình lúc tải thì hiện ngay, không bắt chờ.
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.92 && r.bottom > 0) requestAnimationFrame(() => el.classList.add('cine-in'));
      else io.observe(el);
    });
  };

  const start = () => {
    scan();
    // Nội dung tải từ API (coupon, cửa hàng) được thêm sau: quét lại khi trang thay đổi.
    let pending = 0;
    new MutationObserver(() => {
      if (pending) return;
      pending = requestAnimationFrame(() => { pending = 0; scan(); });
    }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });

    // Parallax ảnh nền hero.
    const hero = document.querySelector('.hero-section');
    if (hero) {
      let ticking = false;
      addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          if (scrollY < innerHeight * 1.5) hero.style.setProperty('--cine-scroll', String(Math.round(scrollY)));
        });
      }, { passive: true });

      // Vệt sáng theo con trỏ (chỉ máy có chuột).
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
        hero.addEventListener('pointermove', (event) => {
          const box = hero.getBoundingClientRect();
          hero.style.setProperty('--spot-x', `${event.clientX - box.left}px`);
          hero.style.setProperty('--spot-y', `${event.clientY - box.top}px`);
          hero.classList.add('cine-spot');
        }, { passive: true });
        hero.addEventListener('pointerleave', () => hero.classList.remove('cine-spot'));
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
