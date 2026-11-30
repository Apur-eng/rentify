import { available, dayLabel, isoDay, rangePrice, rupees, stages } from './market.mjs';

export const icons = {
  logo: '<path d="M4 8h16l1 13H3L4 8Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2m-4 4v5m-2.5-2.5h5"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  heart: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z"/>',
  bag: '<path d="M5 7h14l1 14H4L5 7Zm4 0V5a3 3 0 0 1 6 0v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>',
  arrow: '<path d="m9 18 6-6-6-6"/>',
  arrowLeft: '<path d="m15 18-6-6 6-6"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  sparkle: '<path d="M11 2c.6 5.6 2.4 7.4 8 8-5.6.6-7.4 2.4-8 8-.6-5.6-2.4-7.4-8-8 5.6-.6 7.4-2.4 8-8Zm8 13v6m-3-3h6"/>',
  return: '<path d="M9 10 4 15l5 5m-5-5h12a4 4 0 0 0 0-8h-2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  star: '<path d="m12 2 3 6.2 7 .9-5 4.8 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-4.8 7-.9L12 2Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  store: '<path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6"/>',
  sliders: '<path d="M4 7h16M4 17h16M9 4v6M15 14v6"/>'
};

export const icon = (name, size = 18) =>
  '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || '') + '</svg>';

export const escape = (value = '') =>
  String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const attr = escape;

export const imageURL = (src) =>
  /^\/assets\/[a-z0-9-]+\.webp$|^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src) ? src : '/assets/gulabi.webp';

export const short = (a, b) => dayLabel(a) + ' – ' + dayLabel(b);

export const field = (label, name, type = 'text', value = '', extra = '') =>
  '<label>' + label + '<input type="' + type + '" name="' + name + '" value="' + attr(value) + '" ' + extra + '></label>';

export const select = (label, name, values, selected, blank) =>
  '<label>' + label + '<select name="' + name + '">' + (blank ? '<option value="">' + blank + '</option>' : '') +
  values.map(v => '<option ' + (v === selected ? 'selected' : '') + '>' + escape(v) + '</option>').join('') + '</select></label>';

export const button = (label, action, id = '', classes = 'button secondary') =>
  '<button type="button" class="' + classes + '" data-action="' + action + '" data-id="' + attr(id) + '">' + label + '</button>';

export const a = (label, href, classes = 'button') =>
  '<a class="' + classes + '" href="' + href + '">' + label + '</a>';

export const status = (value) => {
  const cls = value === 'Cancelled' || value === 'Hidden'
    ? 'muted'
    : value === 'Completed' || value === 'Published' || value === 'Resolved'
      ? 'good'
      : value === 'In review' || value === 'Inspection' || value === 'Open'
        ? 'warn'
        : '';
  return '<span class="status ' + cls + '"><span class="status-dot" aria-hidden="true"></span>' + escape(value) + '</span>';
};

export const empty = (title, detail, action = '') =>
  '<div class="empty"><h3>' + title + '</h3><p>' + detail + '</p>' + action + '</div>';

export const alert = () => '<p class="form-error" role="alert" hidden></p>';

export function priceBreakdown(outfit, start, end) {
  if (!start || !end || end < start) {
    return { days: 3, extraDays: 0, extraUnit: Math.round(outfit.price / 3), base: outfit.price, total: outfit.price, custom: false };
  }
  const span = Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
  const extraDays = Math.max(0, span - 2);
  const extraUnit = Math.round(outfit.price / 3);
  return {
    days: span + 1,
    extraDays,
    extraUnit,
    base: outfit.price,
    total: rangePrice(outfit, start, end),
    custom: true
  };
}

export function colorSwatch(colorName = '') {
  const lower = colorName.toLowerCase();
  if (lower.includes('pink') || lower.includes('rani')) return '#b8255f';
  if (lower.includes('marigold') || lower.includes('yellow')) return '#d4901a';
  if (lower.includes('plum')) return '#5f1434';
  if (lower.includes('ivory') || lower.includes('cream')) return '#ede3d6';
  if (lower.includes('gold')) return '#b89448';
  if (lower.includes('emerald') || lower.includes('green')) return '#245843';
  return '#861943';
}

export function addMonths(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function availabilityCalendar(market, outfitId, { monthYm, start = '', end = '', mode = 'picker' } = {}) {
  const today = isoDay();
  const activeYm = monthYm || (start ? start.slice(0, 7) : today.slice(0, 7));
  const [y, m] = activeYm.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const offset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(y, m, 0).getDate();

  const activeBookings = market.bookings.filter(b => b.outfitId === outfitId && !['Cancelled', 'Completed'].includes(b.status));
  const blocks = market.blocks.filter(b => b.outfitId === outfitId);

  const prevYm = addMonths(activeYm, -1);
  const nextYm = addMonths(activeYm, 1);
  const minYm = today.slice(0, 7);

  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<span class="cal-pad" aria-hidden="true"></span>';

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = activeYm + '-' + String(d).padStart(2, '0');
    const isPast = dayStr < today;
    const bookedBy = activeBookings.find(b => b.start <= dayStr && dayStr <= b.end);
    const blockedBy = blocks.find(b => b.start <= dayStr && dayStr <= b.end);
    const isFree = !isPast && !bookedBy && !blockedBy;
    const isStart = start && dayStr === start;
    const isEnd = end && dayStr === end;
    const inRange = start && end && dayStr > start && dayStr < end;

    const classes = ['cal-day'];
    if (isPast) classes.push('is-past');
    if (bookedBy) classes.push('is-booked');
    if (blockedBy) classes.push('is-blocked');
    if (isStart || isEnd) classes.push('is-edge');
    if (inRange) classes.push('is-range');
    if (dayStr === today) classes.push('is-today');

    const title = bookedBy
      ? 'Booked (' + bookedBy.id + ')'
      : blockedBy
        ? 'Blocked: ' + blockedBy.note
        : isPast
          ? 'Past date'
          : 'Available · ' + dayLabel(dayStr);

    if (mode === 'picker') {
      const disabled = !isFree;
      cells += '<button type="button" class="' + classes.join(' ') + '" data-action="pick-day" data-id="' + attr(outfitId + '|' + dayStr) + '" ' +
        (disabled ? 'disabled aria-disabled="true"' : '') + ' title="' + attr(title) + '" aria-label="' + attr(title) + '">' + d + '</button>';
    } else {
      cells += '<span class="' + classes.join(' ') + '" title="' + attr(title) + '">' + d + '</span>';
    }
  }

  const prevDisabled = mode === 'picker' && activeYm <= minYm;
  return '<div class="cal" data-cal-month="' + attr(activeYm) + '">' +
    '<div class="cal-head">' +
    '<button type="button" class="cal-nav" data-action="cal-month" data-id="' + attr(mode + '|' + outfitId + '|' + prevYm) + '" ' + (prevDisabled ? 'disabled' : '') + ' aria-label="Previous month">' + icon('arrowLeft', 15) + '</button>' +
    '<strong>' + monthLabel(activeYm) + '</strong>' +
    '<button type="button" class="cal-nav" data-action="cal-month" data-id="' + attr(mode + '|' + outfitId + '|' + nextYm) + '" aria-label="Next month">' + icon('arrow', 15) + '</button>' +
    '</div>' +
    '<div class="cal-weekdays" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>' +
    '<div class="cal-grid">' + cells + '</div>' +
    '<div class="cal-legend">' +
    (mode === 'picker'
      ? '<span><i class="leg-edge"></i>Selected</span><span><i class="leg-unavail"></i>Unavailable</span>'
      : '<span><i class="leg-edge"></i>Booked</span><span><i class="leg-block"></i>Blocked</span><span><i class="leg-free"></i>Open</span>') +
    '</div></div>';
}

export function barChart(rows, { valueFormatter = v => String(v) } = {}) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return '<div class="chart-list">' + rows.map(r => {
    const pct = Math.round((r.value / max) * 100);
    return '<div class="chart-row">' +
      '<div class="chart-row-meta"><span>' + escape(r.label) + '</span><strong>' + escape(valueFormatter(r.value)) + '</strong></div>' +
      '<div class="chart-track" role="img" aria-label="' + attr(r.label + ': ' + valueFormatter(r.value)) + '">' +
      '<div class="chart-fill ' + (r.tone || '') + '" style="width:' + pct + '%"></div>' +
      '</div></div>';
  }).join('') + '</div>';
}

export function pipelineStageChart(bookings) {
  const active = bookings.filter(b => b.status !== 'Cancelled');
  if (!active.length) return '<p class="muted-text">The first confirmed rental will appear here.</p>';
  const total = active.length;
  return '<div class="pipeline-viz">' +
    '<div class="pipeline-bars">' +
    stages.map(s => {
      const count = active.filter(b => b.status === s).length;
      const pct = count ? Math.round((count / total) * 100) : 0;
      return '<div class="pipeline-col">' +
        '<div class="pipeline-bar-wrap">' +
        '<span class="pipeline-val ' + (count ? 'is-nonzero' : '') + '">' + count + '</span>' +
        '<div class="pipeline-bar ' + (count ? 'is-nonzero' : '') + '" style="height:' + pct + '%"></div>' +
        '</div>' +
        '<small>' + escape(s.replace('Preparing outfit', 'Prep').replace('Ready for pickup', 'Pickup').replace('With renter', 'Active').replace('Inspection', 'Inspect').replace('Completed', 'Done')) + '</small>' +
        '</div>';
    }).join('') +
    '</div></div>';
}
