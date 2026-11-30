import { cities, categories, sizes, stages, rupees, isoDay, dayLabel, rangePrice, available, applyChange, freshMarket, workspaceMarket } from './market.mjs';
import {
  a,
  alert,
  attr,
  availabilityCalendar,
  button,
  colorSwatch,
  empty,
  escape,
  field,
  icon,
  imageURL,
  priceBreakdown,
  select,
  short,
  status
} from './components.mjs';
import { renderWorkspace, workspaceRoles } from './workspace.mjs';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#notice');

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('rentify.' + key)) ?? fallback; }
  catch { return fallback; }
};
function write(key, value) {
  try {
    localStorage.setItem('rentify.' + key, JSON.stringify(value));
  } catch (error) {
    if (error.name === 'QuotaExceededError') throw Error('Browser storage is full. Try a smaller outfit photo or reset the demo.');
    throw error;
  }
}

let market = read('market', freshMarket());
const freshCustomer = () => ({ city: 'Mumbai', saved: [], cart: null, profile: null, bookingIds: [] });
let customer = read('customer', freshCustomer());
let boutique = sessionStorage.getItem('rentify.boutique') || 'House of Tara';
let filter = { category: '', size: '', query: '', sort: 'featured', start: '', end: '' };
let calState = { pickerMonth: {}, scheduleOutfitId: '', scheduleMonth: '' };
let activeOccasion = 'wedding';
let toastTimer;
let detailDates = {};

const route = () => location.hash.slice(1).split('/').filter(Boolean);
const outfitBy = id => market.outfits.find(o => o.id === id);
const myBookings = () => market.bookings.filter(b => b.customerId === 'demo-renter' || customer.bookingIds.includes(b.id));

function say(message) {
  notice.textContent = message;
  notice.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => notice.classList.remove('visible'), 3100);
}
function remember() { write('customer', customer); }
function change(action, payload) {
  function commit() {
    const output = applyChange(read('market', freshMarket()), action, payload);
    write('market', output.state);
    market = output.state;
    return output.result;
  }
  return navigator.locks ? navigator.locks.request('rentify.market', commit) : commit();
}

function demoBar(role) {
  return '<div class="demo-bar"><div class="wrap"><label>Demo role <select data-action="role">' +
    Object.entries({customer:{label:'Customer'}, ...workspaceRoles}).map(([key, info]) =>
      '<option value="' + key + '" ' + (role === key ? 'selected' : '') + '>' + info.label + '</option>').join('') +
    '</select></label>' + (role === 'boutique' ? '<label>Atelier <select data-action="atelier">' +
      [...new Set([...market.outfits.map(o => o.boutique), ...market.bookings.map(b => b.piece?.boutique).filter(Boolean)])].map(name =>
        '<option ' + (name === boutique ? 'selected' : '') + '>' + escape(name) + '</option>').join('') + '</select></label>' : '') +
    button('Reset demo', 'reset-demo', '', 'demo-reset') + '</div></div>';
}

function showDialog(title, content) {
  dialog.innerHTML = '<div class="dialog-head"><h2 id="dialog-title">' + title + '</h2>' +
    button(icon('close', 18), 'close', '', 'icon-button close-button') + '</div>' + content;
  dialog.querySelector('.close-button').setAttribute('aria-label', 'Close dialog');
  if (!dialog.open) dialog.showModal();
}

function logo() {
  return '<a href="#home" class="brand" aria-label="Rentify home"><span class="brand-icon">' + icon('logo', 19) + '</span>rentify<span>.</span></a>';
}

function header() {
  const [page = 'home', param = ''] = route();
  if (page === 'workspace') {
    return '<header class="header"><div class="top wrap">' + logo() +
      '<a class="workspace-exit text-link" href="#shop">View storefront ' + icon('arrowRight', 15) + '</a></div></header>';
  }
  const items = [
    ['Discover', '#home'],
    ['All outfits', '#shop'],
    ['Lehengas', '#shop/Lehengas'],
    ['Sarees', '#shop/Sarees'],
    ['Anarkalis', '#shop/Anarkalis'],
    ['Bridal', '#shop/Bridal'],
    ['Boutiques', '#boutiques']
  ];
  const savedCount = customer.saved.filter(id => outfitBy(id)?.status === 'Published').length;
  return '<header class="header">' +
    '<div class="top wrap">' +
    logo() +
    button(icon('pin', 16) + '<span><small>Renting in</small><strong>' + escape(customer.city) + '</strong></span>' + icon('chevron', 14), 'city', '', 'city') +
    '<form class="top-search" data-form="search"><label class="sr-only" for="site-search">Search outfits</label>' +
    icon('search', 16) + '<input id="site-search" name="query" placeholder="Search lehengas, sarees, or boutiques" value="' + attr(page === 'shop' ? filter.query : '') + '"></form>' +
    '<div class="top-icons">' +
    '<a class="icon-button mobile-search" href="#shop" aria-label="Search">' + icon('search', 19) + '</a>' +
    '<a class="icon-button counter" href="#saved" aria-label="Saved outfits">' + icon('heart', 19) + (savedCount ? '<span>' + savedCount + '</span>' : '') + '</a>' +
    '<a class="icon-button counter" href="#cart" aria-label="Rental bag">' + icon('bag', 19) + (customer.cart ? '<span>1</span>' : '') + '</a>' +
    '<a class="icon-button" href="#account" aria-label="Account">' + icon('user', 19) + '</a>' +
    '</div></div>' +
    '<nav class="nav wrap" aria-label="Main navigation">' +
    items.map(([label, href]) => {
      const current = href === '#' + (page || 'home') + (param ? '/' + param : '');
      return '<a href="' + href + '" ' + (current ? 'aria-current="page"' : '') + '>' + label + '</a>';
    }).join('') +
    '<a class="rentals-link" href="#rentals" ' + (page === 'rentals' ? 'aria-current="page"' : '') + '>My rentals</a>' +
    '</nav></header>';
}

function footer() {
  return '<footer class="footer"><div class="wrap footer-grid">' +
    '<div class="footer-brand">' + logo() +
    '<p>Curated Indian occasionwear from verified local ateliers — reserved for your celebration dates, dry-cleaned, and delivered to fit.</p></div>' +
    '<div class="footer-col"><h3>Marketplace</h3><nav aria-label="Marketplace">' +
    '<a href="#shop">Explore collection</a><a href="#boutiques">Local boutiques</a><a href="#rentals">My rentals</a><a href="#saved">Saved outfits</a></nav></div>' +
    '<div class="footer-col"><h3>Cities</h3><nav aria-label="Cities">' +
    cities.map(c => '<button type="button" class="footer-city-btn" data-action="quick-city" data-id="' + attr(c) + '">' + escape(c) + (customer.city === c ? ' · Active' : '') + '</button>').join('') +
    '</nav></div>' +
    '<div class="footer-col"><h3>Care &amp; Partners</h3><nav aria-label="Partners and Support">' +
    '<a href="#policies">Rental guide</a><a href="#support">Contact &amp; support</a><a href="#workspace/owner">Outfit owner portal</a><a href="#workspace/boutique">Boutique portal</a><a href="#workspace/admin">Admin console</a></nav></div>' +
    '</div><div class="wrap footnote"><span>© ' + new Date().getFullYear() + ' Rentify · Averra Demonstration</span><span>Illustrative catalogue &amp; test bookings only</span></div></footer>';
}

function card(outfit) {
  const saved = customer.saved.includes(outfit.id);
  const dt = filter.start && filter.end ? filter : null;
  const displayPrice = dt ? rangePrice(outfit, dt.start, dt.end) : outfit.price;
  return '<article class="product-card">' +
    '<div class="product-image">' +
    '<a href="#outfit/' + outfit.id + '" aria-label="View ' + attr(outfit.name) + '"><img src="' + imageURL(outfit.image) + '" alt="' + attr(outfit.color + ' ' + outfit.category.toLowerCase() + ' by ' + outfit.boutique) + '" loading="lazy"></a>' +
    (outfit.tag ? '<span class="tag">' + escape(outfit.tag) + '</span>' : '') +
    '<button type="button" class="save ' + (saved ? 'saved' : '') + '" data-action="save" data-id="' + outfit.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Remove from' : 'Add to') + ' saved outfits">' + icon('heart', 17) + '</button>' +
    '</div>' +
    '<div class="product-info">' +
    '<div class="product-meta"><span>' + escape(outfit.boutique) + '</span><span>Size ' + escape(outfit.size) + '</span></div>' +
    '<a href="#outfit/' + outfit.id + '"><h3>' + escape(outfit.name) + '</h3></a>' +
    '<div class="product-bottom">' +
    '<p class="product-price"><strong>' + rupees(displayPrice) + '</strong><span> / ' + (dt ? 'selected dates' : '3 days') + '</span></p>' +
    '<span class="swatch-label"><i class="swatch-dot" style="background:' + colorSwatch(outfit.color) + '"></i>' + escape(outfit.color) + '</span>' +
    '</div></div></article>';
}

function catalog({ saved = false } = {}) {
  const [, category] = route();
  let list = market.outfits.filter(o => o.status === 'Published' && (saved ? customer.saved.includes(o.id) : o.city === customer.city));
  if (saved) {
    return list.length
      ? '<div class="product-grid three-up">' + list.map(card).join('') + '</div>'
      : empty('Your wishlist is empty', 'Tap the heart on any piece to build your shortlist for upcoming celebrations.', a('Explore outfits', '#shop'));
  }
  const categoryValue = category || filter.category;
  list = list.filter(o =>
    (!categoryValue || o.category === categoryValue) &&
    (!filter.size || o.size === filter.size) &&
    (!filter.query || [o.name, o.boutique, o.category, o.color, o.description].join(' ').toLowerCase().includes(filter.query.toLowerCase())) &&
    (!filter.start || !filter.end || available(market, o.id, filter.start, filter.end))
  );
  if (filter.sort === 'price-low') list.sort((x, y) => x.price - y.price);
  if (filter.sort === 'price-high') list.sort((x, y) => y.price - x.price);

  const catTabs = '<div class="cat-strip" role="navigation" aria-label="Category filter">' +
    '<a href="#shop" class="' + (!categoryValue ? 'is-active' : '') + '">All silhouettes</a>' +
    categories.map(c => '<a href="#shop/' + c + '" class="' + (categoryValue === c ? 'is-active' : '') + '">' + escape(c) + '</a>').join('') +
    '</div>';

  return catTabs +
    '<form class="shop-filters" data-form="filters">' +
    field('Search', 'query', 'search', filter.query, 'placeholder="Outfit, craft, or boutique"') +
    select('Category', 'category', categories, categoryValue, 'All categories') +
    select('Size', 'size', sizes, filter.size, 'All sizes') +
    field('Pickup', 'start', 'date', filter.start, 'min="' + isoDay() + '"') +
    field('Return', 'end', 'date', filter.end, 'min="' + (filter.start || isoDay()) + '"') +
    '<label>Sort by<select name="sort">' +
    '<option value="featured">Featured</option>' +
    '<option value="price-low" ' + (filter.sort === 'price-low' ? 'selected' : '') + '>Price: Low to high</option>' +
    '<option value="price-high" ' + (filter.sort === 'price-high' ? 'selected' : '') + '>Price: High to low</option>' +
    '</select></label>' +
    '<button class="button">Apply</button>' + alert() + '</form>' +
    '<div class="result-count">' +
    '<span><strong>' + list.length + '</strong> ' + (list.length === 1 ? 'outfit' : 'outfits') + ' available in <strong>' + escape(customer.city) + '</strong>' +
    (filter.start && filter.end ? ' · ' + short(filter.start, filter.end) : '') + '</span>' +
    ((filter.query || categoryValue || filter.size || filter.start || filter.sort !== 'featured') ? button('Reset all filters', 'reset', '', 'text-link') : '') +
    '</div>' +
    (list.length
      ? '<div class="product-grid three-up">' + list.map(card).join('') + '</div>'
      : empty('No matching outfits in ' + escape(customer.city), 'Try adjusting your dates, size, or switch to another city.', button('Clear filters', 'reset')));
}

const occasionEdits = [
  {
    id: 'wedding',
    label: 'Wedding & Bridal',
    eyebrow: 'CEREMONIES & PHERAS',
    title: 'Heirloom bridal couture for the main ceremony',
    copy: 'Hand-worked zari, organza veils, and balanced skirts designed to move gracefully from varmala to reception.',
    image: '/assets/meher.webp',
    category: 'Bridal',
    outfitId: 'meher'
  },
  {
    id: 'sangeet',
    label: 'Sangeet & Mehendi',
    eyebrow: 'EVENING CELEBRATIONS',
    title: 'Jewel-toned lehengas made for music and light',
    copy: 'Rich rani pinks and deep plums with lightweight dupattas and intricate gota or resham detailing.',
    image: '/assets/sangeet-edit.webp',
    category: 'Lehengas',
    outfitId: 'gulabi'
  },
  {
    id: 'haldi',
    label: 'Haldi & Daytime',
    eyebrow: 'MORNING RITUALS',
    title: 'Sunlit marigold silhouettes with breathable movement',
    copy: 'Flared anarkalis and comfortable embroidered ensembles suited for courtyard mornings and sunlit brunches.',
    image: '/assets/haldi.webp',
    category: 'Anarkalis',
    outfitId: 'haldi'
  },
  {
    id: 'cocktail',
    label: 'Cocktail & Reception',
    eyebrow: 'EVENING DRAPES',
    title: 'Sculpted silk sarees with subtle antique borders',
    copy: 'Fluid drapes in deep plum and jewel tones paired with tailored embroidered blouses for black-tie receptions.',
    image: '/assets/noor.webp',
    category: 'Sarees',
    outfitId: 'noor'
  }
];

function home() {
  const cityOutfits = market.outfits.filter(o => o.status === 'Published' && o.city === customer.city);
  const lead = cityOutfits[0];
  const secondaryLooks = cityOutfits.slice(1, 4);

  // Asymmetric Editorial Edit section
  const editSection = '<section class="home-band wrap edit-band">' +
    '<div class="section-head"><div><p class="eyebrow"><span></span>THE RENTIFY EDIT · ' + escape(customer.city.toUpperCase()) + '</p><h2>Curated silhouettes for this season</h2></div>' +
    a('Explore all in ' + escape(customer.city) + ' ' + icon('arrowRight', 15), '#shop', 'text-link') + '</div>' +
    (lead
      ? '<div class="edit-mosaic ' + (secondaryLooks.length ? '' : 'single-city') + '">' +
        '<article class="edit-lead">' +
        '<a href="#outfit/' + lead.id + '" class="edit-lead-media"><img src="' + imageURL(lead.image) + '" alt="' + attr(lead.name) + '"></a>' +
        '<div class="edit-lead-body">' +
        '<div class="edit-lead-top"><span class="eyebrow">' + escape(lead.boutique) + ' · ' + escape(lead.city) + '</span>' +
        '<button type="button" class="save-inline ' + (customer.saved.includes(lead.id) ? 'saved' : '') + '" data-action="save" data-id="' + lead.id + '" aria-label="Save outfit">' + icon('heart', 17) + '</button></div>' +
        '<h3><a href="#outfit/' + lead.id + '">' + escape(lead.name) + '</a></h3>' +
        '<p>' + escape(lead.description) + '</p>' +
        '<div class="edit-lead-foot"><div><strong>' + rupees(lead.price) + '</strong><span> / 3 days · Size ' + escape(lead.size) + '</span></div>' +
        a('View &amp; book', '#outfit/' + lead.id, 'button') + '</div>' +
        '</div></article>' +
        (secondaryLooks.length
          ? '<div class="edit-stack">' + secondaryLooks.map(o => {
              const saved = customer.saved.includes(o.id);
              return '<article class="edit-row">' +
                '<a href="#outfit/' + o.id + '" class="edit-row-img"><img src="' + imageURL(o.image) + '" alt="' + attr(o.name) + '" loading="lazy"></a>' +
                '<div class="edit-row-copy">' +
                '<span class="edit-row-meta">' + escape(o.boutique) + ' · Size ' + escape(o.size) + '</span>' +
                '<h3><a href="#outfit/' + o.id + '">' + escape(o.name) + '</a></h3>' +
                '<p class="edit-row-desc">' + escape(o.pieces) + '</p>' +
                '<div class="edit-row-foot"><strong>' + rupees(o.price) + ' <span>/ 3 days</span></strong>' +
                '<button type="button" class="save-inline ' + (saved ? 'saved' : '') + '" data-action="save" data-id="' + o.id + '" aria-label="Save ' + attr(o.name) + '">' + icon('heart', 16) + '</button></div>' +
                '</div></article>';
            }).join('') + '</div>'
          : '<div class="edit-city-note"><h3>Expanding atelier curation in ' + escape(customer.city) + '</h3><p>Showing the lead ' + escape(customer.city) + ' silhouette. Switch cities anytime to browse Mumbai’s flagship archive or Delhi &amp; Bengaluru ateliers.</p><div class="row-actions">' +
            cities.filter(c => c !== customer.city).map(c => button('Browse ' + c, 'quick-city', c, 'button secondary')).join('') +
            '</div></div>') +
        '</div>'
      : '') +
    '</section>';

  // Interactive Occasion-Based Collections
  const occ = occasionEdits.find(x => x.id === activeOccasion) || occasionEdits[0];
  const occasionSection = '<section class="occasion-band"><div class="wrap">' +
    '<div class="section-head"><div><p class="eyebrow"><span></span>OCCASION-BASED COLLECTIONS</p><h2>Dress for every chapter of the celebration</h2></div></div>' +
    '<div class="occasion-tabs" role="group" aria-label="Occasion collections">' +
    occasionEdits.map(x =>
      '<button type="button" aria-pressed="' + (x.id === occ.id) + '" class="' + (x.id === occ.id ? 'is-active' : '') + '" data-action="occasion" data-id="' + x.id + '">' + escape(x.label) + '</button>'
    ).join('') +
    '</div>' +
    '<div class="occasion-stage">' +
    '<div class="occasion-media"><img src="' + occ.image + '" alt="' + attr(occ.title) + '"></div>' +
    '<div class="occasion-copy">' +
    '<p class="eyebrow">' + occ.eyebrow + '</p>' +
    '<h3>' + escape(occ.title) + '</h3>' +
    '<p>' + escape(occ.copy) + '</p>' +
    '<div class="occasion-actions">' +
    a('Shop ' + escape(occ.category), '#shop/' + occ.category, 'button') +
    (outfitBy(occ.outfitId)?.status === 'Published' ? a('Inspect featured look', '#outfit/' + occ.outfitId, 'button secondary') : '') +
    '</div></div></div></div></section>';

  // Asymmetric Category Bento
  const catStats = cat => {
    const matching = cityOutfits.filter(o => o.category === cat);
    const minPrice = matching.length ? Math.min(...matching.map(o => o.price)) : 0;
    return { count: matching.length, from: minPrice ? 'From ' + rupees(minPrice) : 'Currently unavailable' };
  };
  const bridalS = catStats('Bridal');
  const lehengaS = catStats('Lehengas');
  const sareeS = catStats('Sarees');
  const anarkaliS = catStats('Anarkalis');

  const wardrobeSection = '<section class="home-band wrap">' +
    '<div class="section-head"><div><p class="eyebrow"><span></span>THE OCCASION WARDROBE</p><h2>Browse by silhouette</h2></div>' +
    a('View full catalogue ' + icon('arrowRight', 15), '#shop', 'text-link') + '</div>' +
    '<div class="wardrobe-bento">' +
    '<a href="#shop/Bridal" class="bento-tall"><img src="/assets/meher.webp" alt="Bridal couture lehenga"><div class="bento-cap"><small>' + bridalS.from + '</small><h3>Bridal</h3><span>' + bridalS.count + ' curated look</span></div></a>' +
    '<div class="bento-right">' +
    '<a href="#shop/Lehengas" class="bento-wide"><img src="/assets/sangeet-edit.webp" alt="Embroidered sangeet lehenga"><div class="bento-cap"><small>' + lehengaS.from + '</small><h3>Lehengas</h3><span>' + lehengaS.count + ' silhouettes</span></div></a>' +
    '<div class="bento-pair">' +
    '<a href="#shop/Sarees" class="bento-tile"><img src="/assets/noor.webp" alt="Deep plum silk saree"><div class="bento-cap"><small>' + sareeS.from + '</small><h3>Sarees</h3><span>' + sareeS.count + ' drape</span></div></a>' +
    '<a href="#shop/Anarkalis" class="bento-tile"><img src="/assets/haldi.webp" alt="Marigold embroidered anarkali"><div class="bento-cap"><small>' + anarkaliS.from + '</small><h3>Anarkalis</h3><span>' + anarkaliS.count + ' silhouettes</span></div></a>' +
    '</div></div></div></section>';

  // Bridal & Craftsmanship Spotlight
  const meher = outfitBy('meher');
  const bridalSpotlight = '<section class="craft-band"><div class="wrap craft-grid">' +
    '<div class="craft-media"><img src="/assets/craft-zari.webp" alt="Antique gold zari and floral resham embroidery detail" loading="lazy"></div>' +
    '<div class="craft-copy">' +
    '<p class="eyebrow"><span></span>TRENDING &amp; BRIDAL ATELIER</p>' +
    '<h2>Heirloom zari, reserved for one unforgettable weekend.</h2>' +
    '<p>Each bridal and couture garment is inspected by our partner ateliers before dispatch, steamed to silhouette, and held exclusively for your booked dates.</p>' +
    (meher && meher.status === 'Published'
      ? '<div class="craft-feature"><div><span>Featured Bridal Set</span><strong>' + escape(meher.name) + '</strong><small>' + escape(meher.boutique) + ' · ' + rupees(meher.price) + ' / 3 days</small></div>' +
        a('View bridal set', '#outfit/meher', 'button') + '</div>'
      : '') +
    '</div></div></section>';

  // Featured Local Boutiques
  const groups = new Map();
  for (const o of cityOutfits) {
    const items = groups.get(o.boutique) || [];
    items.push(o);
    groups.set(o.boutique, items);
  }
  const boutiquesSection = '<section class="home-band wrap">' +
    '<div class="section-head"><div><p class="eyebrow"><span></span>FEATURED LOCAL BOUTIQUES</p><h2>Ateliers hosting in ' + escape(customer.city) + '</h2></div>' +
    a('All partner boutiques ' + icon('arrowRight', 15), '#boutiques', 'text-link') + '</div>' +
    '<div class="atelier-showcase">' +
    '<div class="atelier-photo"><img src="/assets/atelier.webp" alt="Sunlit Indian fashion boutique interior with sandstone arches and brass garment rails" loading="lazy"></div>' +
    '<div class="atelier-list">' +
    Array.from(groups).map(([name, items], idx) =>
      '<div class="atelier-item">' +
      '<div class="atelier-num">0' + (idx + 1) + '</div>' +
      '<div class="atelier-info"><h3>' + escape(name) + '</h3>' +
      '<p>' + escape(customer.city) + ' · ' + items.length + ' ' + (items.length === 1 ? 'curated piece' : 'curated pieces') + ' · ' + [...new Set(items.map(i => i.category))].join(', ') + '</p></div>' +
      button('View looks', 'boutique', name, 'button secondary compact') +
      '</div>'
    ).join('') +
    '</div></div></section>';

  // Rental Guide
  const guideSection = '<section class="guide-band wrap">' +
    '<div class="guide-head"><p class="eyebrow"><span></span>THE RENTAL GUIDE</p><h2>From curation to return, effortlessly.</h2></div>' +
    '<ol class="guide-steps">' +
    '<li><span class="step-num">01</span><h3>Find your silhouette</h3><p>Browse verified pieces by occasion, city, and exact garment measurements.</p></li>' +
    '<li><span class="step-num">02</span><h3>Lock your event dates</h3><p>Use the live availability calendar to see transparent multi-day pricing before you book.</p></li>' +
    '<li><span class="step-num">03</span><h3>Wear &amp; return locally</h3><p>Collect fresh from the boutique, celebrate freely, and return on your scheduled date.</p></li>' +
    '</ol></section>';

  return '<section class="hero-stage"><div class="wrap hero">' +
    '<div class="hero-copy">' +
    '<p class="eyebrow"><span></span>THE OCCASIONWEAR EDIT · ' + escape(customer.city.toUpperCase()) + '</p>' +
    '<h1>Big occasions.<br><em>Beautiful rentals.</em></h1>' +
    '<p class="hero-description">Designer lehengas, heritage sarees, and artisanal bridalwear from Mumbai, Delhi, and Bengaluru’s finest boutiques.</p>' +
    '<form class="hero-reserve" data-form="dates">' +
    '<div class="hero-reserve-field"><label>Pickup<input type="date" name="start" value="' + attr(filter.start) + '" min="' + isoDay() + '" required></label></div>' +
    '<div class="hero-reserve-field"><label>Return<input type="date" name="end" value="' + attr(filter.end) + '" min="' + (filter.start || isoDay()) + '" required></label></div>' +
    '<button class="button">Find available looks</button>' + alert() +
    '</form>' +
    '<div class="hero-links">' + a('Explore full collection ' + icon('arrowRight', 15), '#shop', 'text-link') + '</div>' +
    '</div>' +
    '<div class="hero-image">' +
    '<img src="/assets/hero.webp" alt="Model in a rani-pink embroidered lehenga in a sandstone courtyard" fetchpriority="high">' +
    (outfitBy('gulabi')?.status === 'Published' ? '<a href="#outfit/gulabi" class="hero-caption"><span>Featured look &middot; ' + escape(outfitBy('gulabi').boutique) + '</span><strong>' + escape(outfitBy('gulabi').name) + ' &middot; ' + rupees(outfitBy('gulabi').price) + ' / 3 days</strong></a>' : '') +
    '</div></div></section>' +
    editSection +
    occasionSection +
    wardrobeSection +
    bridalSpotlight +
    boutiquesSection +
    guideSection;
}

function pageTitle(title, desc = '', eyebrow = '') {
  return '<div class="page-title">' + (eyebrow ? '<p class="eyebrow"><span></span>' + eyebrow + '</p>' : '') +
    '<h1>' + title + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div>';
}

function dateInputs(start = '', end = '') {
  return '<div class="form-grid">' +
    field('Pickup date', 'start', 'date', start, 'required min="' + isoDay() + '"') +
    field('Return date', 'end', 'date', end, 'required min="' + (start || isoDay()) + '"') +
    '</div>';
}

function renderPricingRows(o, dates) {
  const valid = dates.start && dates.end && !dateError(dates);
  const pb = priceBreakdown(o, valid ? dates.start : '', valid ? dates.end : '');
  return '<div class="price-breakdown">' +
    '<div><span>Base rental (3 days)</span><strong>' + rupees(pb.base) + '</strong></div>' +
    (pb.extraDays > 0 ? '<div><span>' + pb.extraDays + ' extra ' + (pb.extraDays === 1 ? 'day' : 'days') + ' (' + rupees(pb.extraUnit) + '/day)</span><strong>' + rupees(pb.total - pb.base) + '</strong></div>' : '') +
    '<div><span>Atelier dry-cleaning &amp; fit check</span><strong>Included</strong></div>' +
    '<div class="price-total"><span>Total (' + pb.days + ' days)</span><strong>' + rupees(pb.total) + '</strong></div>' +
    '</div>';
}

function detail(id) {
  const o = outfitBy(id);
  if (!o || o.status !== 'Published') {
    return empty('Outfit unavailable', 'Explore the current collection for more options.', a('Browse outfits', '#shop'));
  }
  const dates = detailDates[id] || { start: filter.start, end: filter.end };
  const good = dates.start && dates.end && dates.start >= isoDay() && dates.end >= dates.start;
  const free = good && available(market, id, dates.start, dates.end);
  const saved = customer.saved.includes(id);
  const reviews = market.reviews.filter(r => r.outfitId === o.id);
  const activeMonth = calState.pickerMonth[id] || (dates.start ? dates.start.slice(0, 7) : isoDay().slice(0, 7));

  return '<div class="breadcrumbs"><a href="#shop">All outfits</a>' + icon('arrow', 14) +
    '<a href="#shop/' + o.category + '">' + escape(o.category) + '</a>' + icon('arrow', 14) +
    '<span>' + escape(o.name) + '</span></div>' +
    '<div class="detail-grid">' +
    '<div class="detail-media-col">' +
    '<div class="detail-image">' +
    '<img src="' + imageURL(o.image) + '" alt="' + attr(o.name + ' in ' + o.color) + '">' +
    (o.tag ? '<span class="tag">' + escape(o.tag) + '</span>' : '') +
    '</div></div>' +
    '<div class="detail-copy">' +
    '<p class="eyebrow"><span></span>' + escape(o.boutique) + ' · ' + escape(o.city) + '</p>' +
    '<h1>' + escape(o.name) + '</h1>' +
    '<div class="detail-meta"><span>Size ' + escape(o.size) + '</span>' +
    (o.rating ? '<span>·</span><span class="rating-inline">' + icon('star', 15) + ' ' + escape(o.rating) + ' (' + o.reviews + ' reviews)</span>' : '') +
    '</div>' +
    '<p class="detail-desc">' + escape(o.description) + '</p>' +
    '<dl class="specs">' +
    '<div><dt>Colour</dt><dd><i class="swatch-dot" style="background:' + colorSwatch(o.color) + '"></i> ' + escape(o.color) + '</dd></div>' +
    '<div><dt>Included pieces</dt><dd>' + escape(o.pieces) + '</dd></div>' +
    '<div><dt>Measurements</dt><dd>' + (o.bust && o.waist ? 'Bust ' + o.bust + ' in · Waist ' + o.waist + ' in' : 'Ask boutique for fit specs') + '</dd></div>' +
    '<div><dt>Handover</dt><dd>Pickup &amp; return in ' + escape(o.city) + '</dd></div>' +
    '</dl>' +
    '<form class="booking-panel" data-form="detail" data-id="' + id + '">' +
    '<div class="booking-price"><strong>' + rupees(good ? rangePrice(o, dates.start, dates.end) : o.price) + '</strong><span> / ' + (good ? 'selected dates' : '3 days') + '</span></div>' +
    '<div class="cal-box">' + availabilityCalendar(market, id, { monthYm: activeMonth, start: dates.start, end: dates.end, mode: 'picker' }) + '</div>' +
    dateInputs(dates.start, dates.end) +
    '<p class="availability ' + (good ? (free ? 'good' : 'warning') : '') + '">' +
    (good
      ? (free ? icon('check', 16) + ' Available for ' + short(dates.start, dates.end) : 'These dates overlap an existing booking or inventory block.')
      : 'Select pickup &amp; return dates on the calendar or inputs above.') +
    '</p>' +
    renderPricingRows(o, dates) +
    '<div class="booking-actions">' +
    '<button class="button" ' + (good && !free ? 'disabled' : '') + '>Add to rental bag</button>' +
    button(icon('heart', 17) + (saved ? ' Saved' : ' Save'), 'save', id, 'button secondary ' + (saved ? 'saved' : '')) +
    '</div>' + alert() + '</form></div></div>' +
    '<section class="reviews"><h2>Renter reviews</h2>' +
    (reviews.length
      ? '<div class="review-list">' + reviews.map(r =>
          '<article class="panel review-card"><div class="review-head"><strong>' + escape(r.name) + '</strong><span>' + icon('star', 14) + ' ' + r.rating + '/5</span></div><p>' + escape(r.message) + '</p></article>'
        ).join('') + '</div>'
      : '<p class="muted-text">Verified renter reviews will appear here after completed bookings.</p>') +
    '</section>';
}

function stepBar(step) {
  const steps = ['1. Rental bag', '2. Details & handover', '3. Confirmed'];
  return '<ol class="checkout-steps">' +
    steps.map((label, i) => '<li class="' + (i + 1 === step ? 'is-current' : i + 1 < step ? 'is-done' : '') + '">' + label + '</li>').join('') +
    '</ol>';
}

function cart() {
  const b = customer.cart;
  const o = b && outfitBy(b.outfitId);
  if (!o) return pageTitle('Your rental bag') + empty('Your bag is empty', 'Choose an outfit and lock your event dates to start a reservation.', a('Browse outfits', '#shop'));
  const free = o.status === 'Published' && b.start >= isoDay() && available(market, o.id, b.start, b.end);
  const pb = priceBreakdown(o, b.start, b.end);
  return pageTitle('Your rental bag', 'Review your silhouette, reserved dates, and rental breakdown.') +
    stepBar(1) +
    '<div class="two-col">' +
    '<div class="panel cart-item"><img src="' + imageURL(o.image) + '" alt="' + attr(o.name) + '"><div>' +
    '<span class="eyebrow">' + escape(o.boutique) + ' · ' + escape(o.city) + '</span>' +
    '<a href="#outfit/' + o.id + '"><h2>' + escape(o.name) + '</h2></a>' +
    '<p>Size ' + escape(o.size) + ' · ' + escape(o.pieces) + '</p>' +
    '<p class="cart-dates">' + icon('calendar', 15) + ' ' + short(b.start, b.end) + ' (' + pb.days + ' days)</p>' +
    button('Remove from bag', 'remove-cart', '', 'text-link') + '</div></div>' +
    '<aside class="panel order-summary"><h2>Rental summary</h2>' +
    renderPricingRows(o, b) +
    (free
      ? a('Continue to checkout', '#checkout', 'button full-width')
      : '<p class="warning">This outfit is no longer available for the selected dates.</p>' + a('Change your dates', '#outfit/' + o.id, 'button secondary full-width')) +
    '</aside></div>';
}

function checkout() {
  const b = customer.cart;
  const o = b && outfitBy(b.outfitId);
  if (!o) return cart();
  return pageTitle('Checkout', 'Confirm your contact details and boutique handover schedule.') +
    stepBar(2) +
    '<div class="two-col"><form class="panel stack" data-form="checkout">' +
    '<h2>Renter contact details</h2>' +
    field('Full name', 'name', 'text', customer.profile?.name, 'required autocomplete="name"') +
    field('Email address', 'email', 'email', customer.profile?.email, 'required autocomplete="email"') +
    '<h2>Boutique pickup &amp; return</h2>' +
    '<div class="handover-box"><strong>' + escape(o.boutique) + ' · ' + escape(o.city) + '</strong>' +
    '<span>Pickup: ' + dayLabel(b.start) + ' · Return: ' + dayLabel(b.end) + '</span></div>' +
    '<p class="demo-note">This is a test checkout for demonstration purposes. Payment is simulated and no money will be charged.</p>' +
    '<label class="checkline"><input type="checkbox" name="terms" required> I have reviewed the <a href="#policies" target="_blank" rel="noopener">rental guide</a>.</label>' +
    alert() + '<button class="button">Simulate payment and book</button></form>' +
    '<aside class="panel order-summary"><h2>' + escape(o.name) + '</h2>' +
    '<p class="muted-text">' + escape(o.boutique) + ' · Size ' + escape(o.size) + '</p>' +
    renderPricingRows(o, b) +
    '</aside></div>';
}

function renterTimeline(b) {
  const stage = stages.indexOf(b.status);
  return '<ol class="timeline">' +
    stages.map((s, i) => '<li class="' + (i < stage ? 'done' : i === stage ? 'done current' : '') + '" ' + (i === stage ? 'aria-current="step"' : '') + '>' + escape(s) + '</li>').join('') +
    '</ol>';
}

function rentals(id) {
  const all = myBookings();
  const b = all.find(row => row.id === id);
  if (!b) {
    return pageTitle('My rentals', 'Track reservation status, boutique handover dates, and receipts.') +
      (all.length
        ? '<div class="record-list">' + all.map(row => {
            const o = row.piece || outfitBy(row.outfitId);
            return '<a class="panel rental-row" href="#rentals/' + row.id + '">' +
              '<div class="rental-row-left"><img src="' + imageURL(o?.image || '') + '" alt=""><div><strong>' + escape(o?.name || 'Outfit') + '</strong>' +
              '<small>' + row.id + ' · ' + short(row.start, row.end) + ' · ' + rupees(row.price) + '</small></div></div>' +
              status(row.status) + '</a>';
          }).join('') + '</div>'
        : empty('No rentals yet', 'Your confirmed bookings and rental timelines will appear here.', a('Explore outfits', '#shop')));
  }
  const o = b.piece || outfitBy(b.outfitId);
  return '<div class="breadcrumbs"><a href="#rentals">My rentals</a>' + icon('arrow', 14) + '<span>' + b.id + '</span></div>' +
    pageTitle(escape(o?.name || 'Rental'), b.id + ' · ' + escape(o?.boutique || ''), 'RESERVATION RECORD') +
    '<div class="two-col">' +
    '<section class="panel stack"><h2>Booking lifecycle</h2>' + status(b.status) +
    (b.status === 'Cancelled' ? '<p class="muted-text">This test booking has been cancelled.</p>' : renterTimeline(b)) +
    '</section>' +
    '<section class="panel stack"><h2>Handover &amp; receipt</h2>' +
    '<dl class="specs">' +
    '<div><dt>Boutique</dt><dd>' + escape(o?.boutique) + ' · ' + escape(o?.city) + '</dd></div>' +
    '<div><dt>Pickup</dt><dd>' + dayLabel(b.start) + '</dd></div>' +
    '<div><dt>Return</dt><dd>' + dayLabel(b.end) + '</dd></div>' +
    '<div><dt>Demo payment</dt><dd>' + escape(b.payment?.status || (b.status === 'Cancelled' ? 'Voided' : 'Paid')) + ' ? simulated</dd></div>' +
    '<div><dt>Simulated total</dt><dd>' + rupees(b.price) + '</dd></div>' +
    '</dl>' +
    (b.condition ? '<p class="demo-note"><strong>Inspection note:</strong> ' + escape(b.condition) + '</p>' : '') +
    '<div class="row-actions">' +
    button('Get booking help', 'support', b.id) +
    button('Download receipt', 'receipt', b.id) +
    (['Confirmed', 'Preparing outfit'].includes(b.status) ? button('Cancel test booking', 'cancel', b.id, 'button secondary') : '') +
    (b.status === 'Completed' && !market.reviews.some(r => r.bookingId === b.id) ? button('Write a review', 'review', b.id, 'button') : '') +
    '</div></section></div>';
}

function boutiques() {
  const groups = new Map();
  for (const outfit of market.outfits.filter(o => o.city === customer.city && o.status === 'Published')) {
    const items = groups.get(outfit.boutique) || [];
    items.push(outfit);
    groups.set(outfit.boutique, items);
  }
  return pageTitle('Local partner boutiques', 'Verified ateliers curating occasionwear in ' + escape(customer.city) + '.', 'ATELIER DIRECTORY') +
    (groups.size
      ? '<div class="boutique-grid">' + Array.from(groups).map(([name, items]) =>
          '<article class="panel boutique-card">' +
          '<div class="boutique-img"><img src="' + imageURL(items[0].image) + '" alt="' + attr(name) + '"></div>' +
          '<div class="boutique-body"><span class="eyebrow">' + escape(customer.city) + '</span><h2>' + escape(name) + '</h2>' +
          '<p>' + items.length + ' ' + (items.length === 1 ? 'outfit' : 'outfits') + ' · ' + [...new Set(items.map(i => i.category))].join(', ') + '</p>' +
          '<p class="muted-text">Starting from ' + rupees(Math.min(...items.map(i => i.price))) + ' / 3 days</p>' +
          button('View boutique outfits', 'boutique', name, 'button secondary') + '</div></article>'
        ).join('') + '</div>'
      : empty('No boutiques active', 'Try selecting another city to explore partner ateliers.'));
}

function account() {
  return pageTitle('Your account', 'Manage your renter profile, saved pieces, and partner portals.', 'RENTER PROFILE') +
    '<div class="two-col"><form class="panel stack" data-form="profile"><h2>Renter profile</h2>' +
    field('Full name', 'name', 'text', customer.profile?.name, 'required autocomplete="name"') +
    field('Email address', 'email', 'email', customer.profile?.email, 'required autocomplete="email"') +
    '<p class="demo-note">Your demonstration profile is stored locally in this browser.</p>' +
    '<button class="button">Save profile</button>' + alert() + '</form>' +
    '<div class="panel stack"><h2>Shortcuts &amp; workspaces</h2>' +
    a('My rentals (' + myBookings().length + ')', '#rentals', 'button secondary') +
    a('Saved outfits (' + customer.saved.length + ')', '#saved', 'button secondary') +
    a('Outfit owner dashboard', '#workspace/owner', 'button secondary') +
    a('Boutique operations desk', '#workspace/boutique', 'button secondary') +
    a('Super admin console', '#workspace/admin', 'button secondary') +
    '</div></div>';
}

function supportForm(id = '') {
  return '<form class="stack" data-form="ticket" data-id="' + attr(id) + '">' +
    field('Subject', 'subject', 'text', '', 'required maxlength="120"') +
    '<label>How can we help?<textarea name="message" required maxlength="800" rows="5"></textarea></label>' +
    alert() + '<button class="button">Send support request</button></form>';
}

function support() {
  return pageTitle('Rentify support', 'Tell us about your booking, sizing fit, pickup, or return.', 'CONCIERGE') +
    '<div class="panel form-width">' + supportForm() + '</div>';
}

function policies() {
  return pageTitle('Rental guide', 'How dates, fit checks, returns, and test bookings work on Rentify.', 'POLICIES & CARE') +
    '<div class="panel stack form-width">' +
    '<h2>Dates and pickup</h2><p>The dates on your reservation represent your pickup and return dates. Collect and return your outfit directly at the boutique listed on your booking.</p>' +
    '<h2>Fit and garment care</h2><p>Review listed garment measurements (bust and waist in inches) before booking. Every outfit is dry-cleaned and steamed by the boutique prior to handover.</p>' +
    '<h2>Changes and cancellations</h2><p>Test bookings can be cancelled online before they reach Ready for pickup. After return, the boutique records a condition inspection before completing the booking.</p>' +
    '<h2>Illustrative payments</h2><p>All pricing, checkout totals, and partner earnings are illustrative for this demo. No real charges, security deposits, or payouts occur.</p>' +
    '</div>';
}

function listingForm(o) {
  return '<form class="stack" data-form="listing" data-id="' + attr(o?.id || '') + '">' +
    field('Outfit name', 'name', 'text', o?.name, 'required') +
    '<div class="form-grid">' +
    select('Category', 'category', categories, o?.category) +
    select('Size', 'size', sizes, o?.size) +
    select('City', 'city', cities, o?.city || customer.city) +
    field('Rental price for 3 days (₹)', 'price', 'number', o?.price, 'required min="1" max="500000"') +
    field('Boutique association', 'boutique', 'text', o?.boutique || (route()[1] === 'boutique' ? boutique : 'House of Tara'), route()[1] === 'boutique' ? 'readonly' : 'required') +
    field('Colour', 'color', 'text', o?.color) +
    field('Bust (inches)', 'bust', 'number', o?.bust || '', 'min="1" max="100"') +
    field('Waist (inches)', 'waist', 'number', o?.waist || '', 'min="1" max="100"') +
    '</div>' +
    field('Included pieces', 'pieces', 'text', o?.pieces) +
    '<label>Description<textarea name="description" required maxlength="600" rows="3">' + escape(o?.description) + '</textarea></label>' +
    '<label>Outfit image (JPG, PNG or WebP up to 1 MB)<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>' +
    '<p class="demo-note">New and edited listings enter review before appearing in the customer storefront.</p>' +
    alert() + '<button class="button">Submit for review</button></form>';
}

function render() {
  const [page = '', param = ''] = route();
  const title = {
    shop: () => pageTitle(param && categories.includes(param) ? escape(param) : 'Explore outfits', 'Curated designer occasionwear available in ' + escape(customer.city) + '.', 'THE RENTIFY COLLECTION') + catalog(),
    outfit: () => detail(param),
    saved: () => pageTitle('Saved outfits', 'Your shortlist for upcoming celebrations.', 'WISHLIST') + catalog({ saved: true }),
    cart,
    checkout,
    rentals: () => rentals(param),
    account,
    boutiques,
    support,
    policies,
    workspace: () => {
      const role = Object.hasOwn(workspaceRoles, param) ? param : 'owner';
      const html = renderWorkspace(workspaceMarket(market, role, boutique), role, route()[2]?.replaceAll('%20', ' ') || '', {
        calOutfitId: calState.scheduleOutfitId,
        calMonth: calState.scheduleMonth
      });
      return html;
    }
  };
  const body = Object.hasOwn(title, page)
    ? '<div class="wrap inner">' + title[page]() + '</div>'
    : (!page || page === 'home' ? home() : '<div class="wrap inner">' + empty('Page unavailable', 'Return to the collection to continue browsing.', a('Explore outfits', '#shop')) + '</div>');
  const promo = market.promotions[0];
  app.innerHTML = (promo ? '<div class="announcement">' + escape(promo.title) + '</div>' : '') +
    demoBar(page === 'workspace' ? (Object.hasOwn(workspaceRoles, param) ? param : 'owner') : 'customer') + header() + '<main id="content" tabindex="-1">' + body + '</main>' + footer();
  document.title = (app.querySelector('main h1')?.textContent || 'Occasionwear rentals') + ' | Rentify';
}

function go(to) {
  if (location.hash === to) render();
  else location.hash = to;
}
function dateError(data) {
  return ((data.start && !data.end) || (!data.start && data.end) || (data.start && data.end && (data.start < isoDay() || data.end < data.start)))
    ? 'Select pickup and return dates in order.' : '';
}
function fileData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
function displayError(form, error) {
  const message = form.querySelector('.form-error');
  if (message) { message.hidden = false; message.textContent = error.message; }
  else say(error.message);
}

const handlers = {
  search: async (_, data) => { filter = { category: '', size: '', query: data.query.trim(), sort: 'featured', start: '', end: '' }; go('#shop'); },
  filters: async (_, data) => { const error = dateError(data); if (error) throw Error(error); filter = data; go('#shop'); },
  dates: async (_, data) => { const error = dateError(data); if (error) throw Error(error); filter = { ...filter, category: '', ...data }; if (dialog.open) dialog.close(); go('#shop'); },
  city: async (_, data) => { customer.city = data.city; remember(); dialog.close(); render(); say('Showing outfits in ' + data.city); },
  detail: async (form, data) => {
    const id = form.dataset.id;
    const error = dateError(data);
    if (error) throw Error(error);
    if (!available(market, id, data.start, data.end)) throw Error('These dates are unavailable.');
    customer.cart = { outfitId: id, ...data };
    detailDates[id] = data;
    remember();
    go('#cart');
  },
  profile: async (_, data) => { customer.profile = data; remember(); say('Profile saved.'); },
  checkout: async (_, data) => {
    if (!customer.cart) throw Error('Your rental bag is empty.');
    const b = await change('book', { ...customer.cart, ...data });
    boutique = b.piece.boutique;
    sessionStorage.setItem('rentify.boutique', boutique);
    customer.profile = { name: data.name, email: data.email };
    customer.cart = null;
    remember();
    go('#rentals/' + b.id);
    say('Test booking confirmed.');
  },
  ticket: async (form, data) => { await change('ticket', { ...data, bookingId: form.dataset.id }); if (dialog.open) dialog.close(); render(); say('Support request received.'); },
  review: async (form, data) => { await change('review', { ...data, id: form.dataset.id }); dialog.close(); render(); say('Review published.'); },
  listing: async (form, data) => {
    if (data.photo?.size) {
      if (data.photo.size > 1024 * 1024) throw Error('Choose an image under 1 MB.');
      data.image = await fileData(data.photo);
    }
    delete data.photo;
    await change('listing', { ...data, outfitId: form.dataset.id });
    dialog.close();
    render();
    say('Listing submitted for review.');
  },
  block: async (_, data) => { await change('block', data); dialog.close(); render(); say('Unavailable dates added.'); },
  inspect: async (form, data) => { await change('advance', { ...data, id: form.dataset.id }); dialog.close(); render(); say('Inspection completed.'); },
  promotion: async (_, data) => { await change('promotion', data); dialog.close(); render(); say('Storefront announcement added.'); }
};

document.addEventListener('submit', async e => {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  const submit = form.querySelector('button[type="submit"],button:not([type])');
  if (submit?.disabled) return;
  if (submit) submit.disabled = true;
  try { await handlers[form.dataset.form]?.(form, Object.fromEntries(new FormData(form))); }
  catch (error) { displayError(form, error); }
  finally { if (submit) submit.disabled = false; }
});

function syncDetailPanel(form, dates) {
  const id = form.dataset.id;
  const o = outfitBy(id);
  const valid = dates.start && dates.end && !dateError(dates);
  const free = valid && available(market, o.id, dates.start, dates.end);
  form.querySelector('.booking-price').innerHTML = '<strong>' + rupees(valid ? rangePrice(o, dates.start, dates.end) : o.price) + '</strong><span> / ' + (valid ? 'selected dates' : '3 days') + '</span>';
  const info = form.querySelector('.availability');
  info.className = 'availability ' + (valid ? (free ? 'good' : 'warning') : '');
  info.innerHTML = valid
    ? (free ? icon('check', 16) + ' Available for ' + short(dates.start, dates.end) : 'These dates overlap an existing booking or inventory block.')
    : 'Select pickup &amp; return dates on the calendar or inputs above.';
  const pbEl = form.querySelector('.price-breakdown');
  if (pbEl) pbEl.outerHTML = renderPricingRows(o, dates);
  const calEl = form.querySelector('.cal-box');
  if (calEl) {
    const activeMonth = calState.pickerMonth[id] || (dates.start ? dates.start.slice(0, 7) : isoDay().slice(0, 7));
    calEl.innerHTML = availabilityCalendar(market, id, { monthYm: activeMonth, start: dates.start, end: dates.end, mode: 'picker' });
  }
  form.querySelector('.booking-actions .button').disabled = valid && !free;
}

document.addEventListener('change', e => {
  if (e.target.dataset.action === 'role') {
    go(e.target.value === 'customer' ? '#home' : '#workspace/' + e.target.value);
    return;
  }
  if (e.target.dataset.action === 'atelier') {
    boutique = e.target.value;
    sessionStorage.setItem('rentify.boutique', boutique);
    render();
    app.querySelector('[data-action="atelier"]').focus();
    return;
  }
  const sel = e.target.closest('[data-action="cal-outfit"]');
  if (sel) {
    calState.scheduleOutfitId = sel.value;
    render();
    return;
  }
  const input = e.target;
  const form = input.closest('[data-form]');
  if (!form || !['start', 'end'].includes(input.name)) return;
  const start = form.elements.start, end = form.elements.end;
  if (start && end) {
    end.min = start.value || isoDay();
    if (end.value && end.value < end.min) end.value = '';
  }
  if (form.dataset.form !== 'detail') return;
  const dates = { start: start.value, end: end.value };
  detailDates[form.dataset.id] = dates;
  if (dates.start) calState.pickerMonth[form.dataset.id] = dates.start.slice(0, 7);
  syncDetailPanel(form, dates);
});

const actions = {
  'reset-demo': () => showDialog('Reset this demonstration?', '<p>Restore the original catalogue and clear Rentify bookings, profile, saved outfits and partner activity in this browser.</p><div class="row-actions">' + button('Keep demo data', 'close') + button('Reset demo data', 'confirm-reset', '', 'button') + '</div>'),
  'confirm-reset': () => {
    for (const key of ['market', 'customer']) localStorage.removeItem('rentify.' + key);
    sessionStorage.removeItem('rentify.boutique');
    location.hash = 'home';
    location.reload();
  },
  close: () => dialog.close(),
  city: () => showDialog('Where are you renting?', '<form class="stack" data-form="city">' + select('City', 'city', cities, customer.city) + '<button class="button">Confirm location</button></form>'),
  'quick-city': city => { customer.city = city; remember(); render(); say('Showing outfits in ' + city); },
  dates: () => showDialog('Pick your rental dates', '<form class="stack" data-form="dates">' + dateInputs(filter.start, filter.end) + alert() + '<button class="button">Find available outfits</button></form>'),
  reset: () => { filter = { category: '', size: '', query: '', sort: 'featured', start: '', end: '' }; go('#shop'); },
  save: id => {
    const was = customer.saved.includes(id);
    customer.saved = was ? customer.saved.filter(o => o !== id) : [...customer.saved, id];
    remember();
    render();
    const target = Array.from(app.querySelectorAll('[data-action="save"]')).find(el => el.dataset.id === id);
    target?.focus({ preventScroll: true });
    say(was ? 'Removed from saved outfits.' : 'Outfit saved.');
  },
  'remove-cart': () => { customer.cart = null; remember(); render(); },
  boutique: id => { filter = { category: '', size: '', query: id, sort: 'featured', start: '', end: '' }; go('#shop'); },
  occasion: id => { activeOccasion = id; render(); app.querySelector('[data-action="occasion"][aria-pressed="true"]').focus({preventScroll:true}); },
  'cal-month': payload => {
    const [mode, id, ym] = payload.split('|');
    if (mode === 'picker') {
      calState.pickerMonth[id] = ym;
      const form = app.querySelector('form[data-form="detail"][data-id="' + id + '"]');
      if (form) {
        const dates = detailDates[id] || { start: form.elements.start?.value || '', end: form.elements.end?.value || '' };
        syncDetailPanel(form, dates);
        return;
      }
    } else {
      calState.scheduleMonth = ym;
    }
    render();
  },
  'pick-day': payload => {
    const [id, day] = payload.split('|');
    const cur = detailDates[id] || { start: '', end: '' };
    let next;
    if (!cur.start || (cur.start && cur.end) || day < cur.start) {
      next = { start: day, end: '' };
    } else {
      // Verify full range is free; if blocked inside range, start fresh on clicked day
      next = available(market, id, cur.start, day) ? { start: cur.start, end: day } : { start: day, end: '' };
    }
    detailDates[id] = next;
    const form = app.querySelector('form[data-form="detail"][data-id="' + id + '"]');
    if (form) {
      form.elements.start.value = next.start;
      form.elements.end.value = next.end;
      form.elements.end.min = next.start || isoDay();
      syncDetailPanel(form, next);
    } else {
      render();
    }
  },
  support: id => showDialog('Get booking help', supportForm(id)),
  receipt: id => {
    const b = myBookings().find(x => x.id === id);
    if (!b) return;
    const blob = new Blob([
      'Rentify test booking receipt\n' + b.id + '\n' + (b.piece?.name || outfitBy(b.outfitId)?.name) + '\n' + short(b.start, b.end) + '\nSimulated payment ' + rupees(b.price) + '\nPayment status: ' + (b.payment?.status || (b.status === 'Cancelled' ? 'Voided' : 'Paid')) + '\nNo money charged.'
    ], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = b.id + '-receipt.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  cancel: async id => { await change('cancel', { id }); render(); say('Test booking cancelled.'); },
  review: id => showDialog('Review your rental', '<form class="stack" data-form="review" data-id="' + id + '">' + select('Rating', 'rating', ['5', '4', '3', '2', '1'], '5') + '<label>Review<textarea name="message" maxlength="400" required rows="4"></textarea></label>' + alert() + '<button class="button">Publish review</button></form>'),
  tab: id => {
    history.replaceState(null, '', '#workspace/' + route()[1] + '/' + encodeURIComponent(id));
    render();
    Array.from(app.querySelectorAll('[data-action="tab"]')).find(el => el.dataset.id === id)?.focus({ preventScroll: true });
  },
  listing: id => showDialog(id ? 'Edit listing' : 'Add a listing', listingForm(outfitBy(id))),
  block: () => showDialog('Block availability', '<form class="stack" data-form="block"><label>Outfit<select name="outfitId">' + workspaceMarket(market, route()[1], boutique).outfits.map(o => '<option value="' + o.id + '">' + escape(o.name) + '</option>').join('') + '</select></label>' + dateInputs() + field('Reason', 'note', 'text', '', 'placeholder="Cleaning, fitting or maintenance"') + alert() + '<button class="button">Block dates</button></form>'),
  unblock: async id => { await change('unblock', { id }); render(); say('Availability block removed.'); },
  advance: async id => {
    const booking = market.bookings.find(b => b.id === id);
    if (booking?.status === 'Inspection') {
      showDialog('Complete condition inspection', '<form class="stack" data-form="inspect" data-id="' + id + '"><label>Inspection outcome<textarea name="condition" required rows="4" maxlength="400"></textarea></label>' + alert() + '<button class="button">Complete booking</button></form>');
      return;
    }
    await change('advance', { id, from: booking.status });
    render();
    say('Booking status updated.');
  },
  moderate: async id => { const [outfitId, statusVal] = id.split('|'); await change('moderate', { outfitId, status: statusVal }); render(); say('Listing status updated.'); },
  resolve: async id => { await change('resolve', { id }); render(); say('Support request resolved.'); },
  promotion: () => showDialog('Add a storefront announcement', '<form class="stack" data-form="promotion">' + field('Announcement', 'title', 'text', '', 'required maxlength="120"') + alert() + '<button class="button">Publish announcement</button></form>'),
  removePromotion: async id => { await change('removePromotion', { id }); render(); say('Announcement removed.'); }
};

document.addEventListener('click', async e => {
  const nav = e.target.closest('a[href^="#"]');
  if (nav?.classList.contains('skip')) { e.preventDefault(); document.querySelector('main').focus(); return; }
  if (nav?.closest('.cat-strip')) {
    filter.category = '';
    if (nav.hash === location.hash) render();
  }
  if (nav?.closest('.nav') && nav.getAttribute('href').startsWith('#shop')) {
    filter = { category: '', size: '', query: '', sort: 'featured', start: '', end: '' };
    if (nav.getAttribute('href') === location.hash) render();
  }
  const b = e.target.closest('[data-action]');
  if (!b || b.tagName === 'SELECT') return;
  try { await actions[b.dataset.action]?.(b.dataset.id); }
  catch (error) { say(error.message); }
});

window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  render();
  document.getElementById('content').focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: 'instant' });
});

window.addEventListener('storage', e => {
  if (e.key === 'rentify.market' || e.key === 'rentify.customer' || e.key === null) {
    market = read('market', freshMarket());
    customer = read('customer', freshCustomer());
    if (!market.outfits.some(o => o.boutique === boutique) && !market.bookings.some(b => b.piece?.boutique === boutique)) boutique = 'House of Tara';
    render();
  }
});

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
