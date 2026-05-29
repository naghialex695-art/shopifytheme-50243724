/* ============================================================
   ECOMUS-INSPIRED SHOPIFY THEME — MAIN JAVASCRIPT
   ============================================================ */

'use strict';

/* ---- Utilities ---- */
const utils = {
  formatMoney(cents) {
    const amount = (cents / 100).toFixed(2);
    return window.moneyFormat ? window.moneyFormat.replace('{{amount}}', amount).replace('{{ amount }}', amount) : `$${amount}`;
  },
  debounce(fn, wait = 200) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  },
  showToast(msg, type = '') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (type ? ` ${type}` : '');
    setTimeout(() => el.className = 'toast', 3000);
  },
  trapFocus(el) {
    const focusable = el.querySelectorAll('a,button,[tabindex]:not([tabindex="-1"]),input,select,textarea');
    const first = focusable[0], last = focusable[focusable.length - 1];
    el.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }
};

/* ---- Header Scroll ---- */
const header = document.querySelector('.site-header');
if (header) {
  const announcementHeight = document.querySelector('.announcement-bar')?.offsetHeight || 0;
  window.addEventListener('scroll', utils.debounce(() => {
    header.classList.toggle('scrolled', window.scrollY > 10);
  }, 50));
}

/* ---- Announcement Bar ---- */
(function() {
  const items = document.querySelectorAll('.announcement-bar__item');
  if (!items.length) return;
  let current = 0;
  if (items.length > 1) {
    setInterval(() => {
      items[current].classList.remove('active');
      current = (current + 1) % items.length;
      items[current].classList.add('active');
    }, 4000);
  }
  document.querySelector('.announcement-close')?.addEventListener('click', () => {
    document.querySelector('.announcement-bar')?.remove();
  });
})();

/* ---- Mobile Menu ---- */
(function() {
  const burger = document.querySelector('.header__burger');
  const menu = document.querySelector('.mobile-menu');
  const close = document.querySelector('.mobile-menu__close');
  const overlay = document.getElementById('cartOverlay');

  function openMenu() {
    menu?.classList.add('open');
    overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    menu?.classList.remove('open');
    if (!document.querySelector('.cart-drawer.open')) {
      overlay?.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  burger?.addEventListener('click', openMenu);
  close?.addEventListener('click', closeMenu);
  overlay?.addEventListener('click', closeMenu);

  // Mobile sub-menus
  document.querySelectorAll('.mobile-nav__link').forEach(link => {
    link.addEventListener('click', () => {
      const item = link.closest('.mobile-nav__item');
      if (!item?.querySelector('.mobile-nav__sub')) return;
      item.classList.toggle('open');
    });
  });
})();

/* ---- Cart Drawer ---- */
const CartDrawer = {
  el: document.querySelector('.cart-drawer'),
  overlay: document.getElementById('cartOverlay'),
  countEls: document.querySelectorAll('.cart-count'),

  open() {
    this.el?.classList.add('open');
    this.overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
    this.refresh();
  },
  close() {
    this.el?.classList.remove('open');
    if (!document.querySelector('.mobile-menu.open')) {
      this.overlay?.classList.remove('open');
      document.body.style.overflow = '';
    }
  },
  updateCount(count) {
    this.countEls.forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? '' : 'none';
    });
  },
  async refresh() {
    try {
      const res = await fetch('/cart.js');
      const cart = await res.json();
      this.render(cart);
      this.updateCount(cart.item_count);
    } catch (e) { console.error('Cart refresh failed', e); }
  },
  render(cart) {
    const itemsEl = this.el?.querySelector('.cart-drawer__items');
    const footerEl = this.el?.querySelector('.cart-drawer__footer');
    if (!itemsEl) return;

    if (!cart.items.length) {
      itemsEl.innerHTML = `
        <div class="cart-drawer__empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 2 3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          <h4>Your cart is empty</h4>
          <p>Looks like you haven't added anything yet.</p>
          <a href="/collections/all" class="btn btn--primary">Shop Now</a>
        </div>`;
      if (footerEl) footerEl.style.display = 'none';
      return;
    }
    if (footerEl) footerEl.style.display = '';

    const freeShippingThreshold = 10000; // $100 in cents
    const remaining = Math.max(0, freeShippingThreshold - cart.total_price);
    const progress = Math.min(100, (cart.total_price / freeShippingThreshold) * 100);

    itemsEl.innerHTML = cart.items.map(item => `
      <div class="cart-item" data-key="${item.key}">
        <a class="cart-item__image" href="${item.url}">
          <img src="${item.featured_image?.url || item.image}" alt="${item.title}" loading="lazy">
        </a>
        <div>
          <a href="${item.url}" class="cart-item__title">${item.product_title}</a>
          ${item.variant_title ? `<p class="cart-item__variant">${item.variant_title}</p>` : ''}
          <div class="cart-item__quantity">
            <button class="qty-btn" data-action="decrease" data-key="${item.key}">−</button>
            <input type="number" class="qty-input" value="${item.quantity}" min="0" data-key="${item.key}">
            <button class="qty-btn" data-action="increase" data-key="${item.key}">+</button>
          </div>
          <button class="cart-item__remove" data-key="${item.key}">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
            Remove
          </button>
        </div>
        <div class="cart-item__price">${utils.formatMoney(item.final_line_price)}</div>
      </div>
    `).join('');

    if (footerEl) {
      footerEl.querySelector('.cart-subtotal .price').textContent = utils.formatMoney(cart.total_price);
      const shippingMsg = footerEl.querySelector('.cart-free-shipping');
      if (shippingMsg) {
        shippingMsg.innerHTML = remaining > 0
          ? `Add <strong>${utils.formatMoney(remaining)}</strong> more for free shipping!`
          : '<strong>🎉 You\'ve unlocked free shipping!</strong>';
        footerEl.querySelector('.shipping-bar__fill').style.width = `${progress}%`;
      }
    }

    // Qty controls
    itemsEl.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const input = itemsEl.querySelector(`.qty-input[data-key="${key}"]`);
        const qty = parseInt(input.value) + (btn.dataset.action === 'increase' ? 1 : -1);
        if (qty < 0) return;
        await this.updateItem(key, qty);
      });
    });
    itemsEl.querySelectorAll('.qty-input').forEach(input => {
      input.addEventListener('change', async () => {
        await this.updateItem(input.dataset.key, parseInt(input.value) || 0);
      });
    });
    itemsEl.querySelectorAll('.cart-item__remove').forEach(btn => {
      btn.addEventListener('click', async () => {
        await this.updateItem(btn.dataset.key, 0);
      });
    });
  },
  async updateItem(key, qty) {
    try {
      const res = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity: qty })
      });
      const cart = await res.json();
      this.render(cart);
      this.updateCount(cart.item_count);
    } catch (e) { utils.showToast('Failed to update cart', 'error'); }
  },
  async addItem(variantId, qty = 1, properties = {}) {
    try {
      const res = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: variantId, quantity: qty, properties })
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.description); }
      await this.refresh();
      this.open();
      utils.showToast('Added to cart!', 'success');
    } catch (e) {
      utils.showToast(e.message || 'Could not add to cart', 'error');
    }
  }
};

// Cart open button
document.querySelector('.js-cart-trigger')?.addEventListener('click', () => CartDrawer.open());
document.querySelector('.cart-drawer__close')?.addEventListener('click', () => CartDrawer.close());
CartDrawer.refresh();

/* ---- Add to Cart Forms ---- */
document.addEventListener('submit', async e => {
  const form = e.target.closest('form[action="/cart/add"]');
  if (!form) return;
  e.preventDefault();
  const btn = form.querySelector('[type="submit"]');
  btn?.classList.add('loading');
  const data = new FormData(form);
  const variantId = data.get('id');
  const qty = parseInt(data.get('quantity')) || 1;
  await CartDrawer.addItem(variantId, qty);
  btn?.classList.remove('loading');
});

/* ---- Add to Cart Buttons (quick add) ---- */
document.addEventListener('click', async e => {
  const btn = e.target.closest('.product-card__add-to-cart');
  if (!btn) return;
  const variantId = btn.dataset.variantId;
  if (!variantId) return;
  btn.classList.add('loading');
  await CartDrawer.addItem(variantId, 1);
  btn.classList.remove('loading');
});

/* ---- Wishlist ---- */
(function() {
  let wishlist = JSON.parse(localStorage.getItem('ecomus-wishlist') || '[]');
  function save() { localStorage.setItem('ecomus-wishlist', JSON.stringify(wishlist)); }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-wishlist]');
    if (!btn) return;
    const id = btn.dataset.wishlist;
    const idx = wishlist.indexOf(id);
    if (idx === -1) {
      wishlist.push(id);
      btn.classList.add('active');
      utils.showToast('Added to wishlist');
    } else {
      wishlist.splice(idx, 1);
      btn.classList.remove('active');
      utils.showToast('Removed from wishlist');
    }
    save();
  });

  // Mark active on load
  wishlist.forEach(id => {
    document.querySelector(`[data-wishlist="${id}"]`)?.classList.add('active');
  });
})();

/* ---- Search Overlay ---- */
(function() {
  const overlay = document.querySelector('.search-overlay');
  const input = overlay?.querySelector('input[type="search"]');
  const close = overlay?.querySelector('.search-close');

  document.querySelector('.js-search-trigger')?.addEventListener('click', () => {
    overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => input?.focus(), 100);
  });
  function closeSearch() {
    overlay?.classList.remove('open');
    document.body.style.overflow = '';
  }
  close?.addEventListener('click', closeSearch);
  overlay?.querySelector('.search-overlay')?.addEventListener('click', e => { if (e.target === overlay) closeSearch(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSearch(); });

  // Search tags
  overlay?.querySelectorAll('.search-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      if (input) input.value = tag.textContent;
      overlay.querySelector('form')?.submit();
    });
  });
})();

/* ---- Hero Slider ---- */
document.querySelectorAll('.hero__slides').forEach(slider => {
  const slides = slider.querySelectorAll('.hero__slide');
  const dots = slider.closest('.hero')?.querySelectorAll('.hero__nav-dot');
  if (slides.length <= 1) return;

  let current = 0, timer;

  function goTo(n) {
    slides[current].classList.remove('active');
    dots?.[current]?.classList.remove('active');
    current = (n + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots?.[current]?.classList.add('active');
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(() => goTo(current + 1), 5500);
  }

  slider.closest('.hero')?.querySelector('.hero__arrow--next')?.addEventListener('click', () => { goTo(current + 1); startAuto(); });
  slider.closest('.hero')?.querySelector('.hero__arrow--prev')?.addEventListener('click', () => { goTo(current - 1); startAuto(); });
  dots?.forEach((dot, i) => dot.addEventListener('click', () => { goTo(i); startAuto(); }));
  startAuto();
});

/* ---- Collection Tabs ---- */
document.querySelectorAll('.collection-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    const section = tab.closest('.featured-collection');
    section?.querySelectorAll('.collection-tab').forEach(t => t.classList.remove('active'));
    section?.querySelectorAll('.collection-tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    section?.querySelector(`[data-panel="${target}"]`)?.classList.add('active');
  });
});

/* ---- Product Gallery ---- */
document.querySelectorAll('.product-gallery__thumb').forEach(thumb => {
  thumb.addEventListener('click', () => {
    const src = thumb.querySelector('img')?.src;
    const main = thumb.closest('.product-gallery')?.querySelector('.product-gallery__main img');
    if (main && src) main.src = src;
    thumb.closest('.product-gallery')?.querySelectorAll('.product-gallery__thumb').forEach(t => t.classList.remove('active'));
    thumb.classList.add('active');
  });
});

/* ---- Variant Selector ---- */
document.querySelectorAll('.js-variant-form').forEach(form => {
  const selects = form.querySelectorAll('[name^="options["]');
  const hiddenInput = form.querySelector('[name="id"]');
  const priceEl = form.closest('.product-info')?.querySelector('.js-product-price');
  const variantData = JSON.parse(form.dataset.variants || '[]');

  function getSelected() {
    return Array.from(selects).map(s => s.value);
  }
  function findVariant(opts) {
    return variantData.find(v => v.options.every((o, i) => o === opts[i]));
  }
  function update() {
    const variant = findVariant(getSelected());
    if (!variant) return;
    if (hiddenInput) hiddenInput.value = variant.id;
    if (priceEl) {
      priceEl.innerHTML = variant.compare_at_price > variant.price
        ? `<span class="price sale-price">${utils.formatMoney(variant.price)}</span><s class="compare-price">${utils.formatMoney(variant.compare_at_price)}</s>`
        : `<span class="price">${utils.formatMoney(variant.price)}</span>`;
    }
    const submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = !variant.available;
      submitBtn.textContent = variant.available ? 'Add to Cart' : 'Sold Out';
    }
    // Update add-to-cart data attr for quick add
    form.closest('.product-card')?.querySelectorAll('.product-card__add-to-cart').forEach(b => b.dataset.variantId = variant.id);
  }

  selects.forEach(s => s.addEventListener('change', update));

  // Size / color option pills
  form.querySelectorAll('.size-option, .color-swatch').forEach(opt => {
    opt.addEventListener('click', () => {
      const group = opt.closest('[data-option-index]');
      group?.querySelectorAll('.size-option, .color-swatch').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      const idx = group?.dataset.optionIndex;
      const sel = form.querySelector(`select[data-option-index="${idx}"]`);
      if (sel) { sel.value = opt.dataset.value; update(); }
    });
  });
});

/* ---- Accordion ---- */
document.querySelectorAll('.accordion-header').forEach(header => {
  header.addEventListener('click', () => {
    const item = header.closest('.accordion-item');
    const wasOpen = item.classList.contains('open');
    item.closest('.product-accordion, .faq-accordion')?.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('open'));
    if (!wasOpen) item.classList.add('open');
  });
});

/* ---- Filter Groups ---- */
document.querySelectorAll('.filter-group__header').forEach(h => {
  h.addEventListener('click', () => h.closest('.filter-group')?.classList.toggle('collapsed'));
});

/* ---- Quick View ---- */
const QuickView = {
  modal: document.querySelector('.quick-view-modal'),
  open(productUrl) {
    if (!this.modal) return;
    this.modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    this.load(productUrl);
  },
  close() {
    this.modal?.classList.remove('open');
    document.body.style.overflow = '';
  },
  async load(url) {
    const content = this.modal?.querySelector('.quick-view-modal__content');
    if (!content) return;
    content.innerHTML = '<div class="flex-center" style="height:200px"><div class="loading-spinner"></div></div>';
    try {
      const res = await fetch(`${url}?view=quick-view`);
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      content.innerHTML = doc.querySelector('.product-info')?.innerHTML || doc.querySelector('main')?.innerHTML || html;
    } catch (e) { content.innerHTML = '<p>Could not load product.</p>'; }
  }
};
document.querySelector('.quick-view-modal__backdrop')?.addEventListener('click', () => QuickView.close());
document.querySelector('.quick-view-modal__close')?.addEventListener('click', () => QuickView.close());
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-quick-view]');
  if (!btn) return;
  QuickView.open(btn.dataset.quickView);
});

/* ---- Collection Sort ---- */
document.querySelector('.js-collection-sort')?.addEventListener('change', e => {
  const url = new URL(window.location);
  url.searchParams.set('sort_by', e.target.value);
  window.location.href = url.toString();
});

/* ---- View Toggle ---- */
document.querySelectorAll('.view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const grid = document.querySelector('.collection-products');
    grid?.classList.toggle('list-view', btn.dataset.view === 'list');
  });
});

/* ---- Newsletter Form ---- */
document.querySelector('.newsletter__form')?.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const email = form.querySelector('input[type="email"]')?.value;
  if (!email) return;
  const btn = form.querySelector('.newsletter__btn');
  btn.textContent = 'Subscribing...';
  btn.disabled = true;
  // Submit to Shopify customer endpoint
  try {
    const res = await fetch('/contact#contact_form', {
      method: 'POST',
      body: new FormData(form)
    });
    utils.showToast('Thanks for subscribing!', 'success');
    form.reset();
  } catch (err) {
    utils.showToast('Subscription failed. Try again.', 'error');
  } finally {
    btn.textContent = 'Subscribe';
    btn.disabled = false;
  }
});

/* ---- Sticky Header Observer ---- */
const observerTarget = document.querySelector('.announcement-bar');
if (observerTarget && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    header?.classList.toggle('stuck', !entry.isIntersecting);
  }).observe(observerTarget);
}

/* ---- Lazy Images ---- */
if ('IntersectionObserver' in window) {
  const lazyImages = document.querySelectorAll('img[loading="lazy"]');
  const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
        imageObserver.unobserve(img);
      }
    });
  }, { rootMargin: '200px' });
  lazyImages.forEach(img => imageObserver.observe(img));
}

/* ---- Scroll Reveal ---- */
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fade-in-up');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  document.querySelectorAll('.product-card, .category-card, .testimonial-card, .feature-item').forEach(el => {
    el.style.opacity = '0';
    revealObserver.observe(el);
  });
}
