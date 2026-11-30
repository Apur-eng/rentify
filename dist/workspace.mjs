import { categories, cities, isoDay, rupees, stages } from './market.mjs';
import {
  attr,
  availabilityCalendar,
  barChart,
  button,
  empty,
  escape,
  icon,
  imageURL,
  pipelineStageChart,
  short,
  status
} from './components.mjs';

export const workspaceRoles = {
  owner: {
    label: 'Outfit owner',
    eyebrow: 'INDIVIDUAL WARDROBE',
    subtitle: 'Aarav Sharma · Personal pieces & date management',
    badge: 'Owner Desk'
  },
  boutique: {
    label: 'Boutique',
    eyebrow: 'ATELIER OPERATIONS',
    subtitle: 'Handover schedule, dry-cleaning blocks & inspection desk',
    badge: 'Atelier Desk'
  },
  admin: {
    label: 'Administration',
    eyebrow: 'MARKETPLACE OPERATIONS',
    subtitle: 'Averra governance, listing moderation & partner directory',
    badge: 'Administration'
  }
};

export const workspaceTabs = {
  owner: ['Listings', 'Availability', 'Rental activity', 'Earnings'],
  boutique: ['Today', 'Inventory', 'Availability', 'Bookings', 'Earnings'],
  admin: ['Overview', 'Listings', 'People', 'Bookings', 'Support', 'Promotions', 'Settlements']
};

function kpiStrip(items) {
  return '<div class="ws-kpis">' +
    items.map(([label, value, note = '', tone = '']) =>
      '<div class="ws-kpi ' + tone + '">' +
      '<span class="ws-kpi-label">' + escape(label) + '</span>' +
      '<strong class="ws-kpi-val">' + escape(String(value)) + '</strong>' +
      (note ? '<small class="ws-kpi-note">' + escape(note) + '</small>' : '') +
      '</div>'
    ).join('') +
    '</div>';
}

function outfitTable(outfits, role) {
  if (!outfits.length) return empty('No outfits listed', 'Add an outfit listing to start accepting bookings.');
  return '<div class="ws-table-wrap"><table class="ws-table">' +
    '<thead><tr><th>Piece</th><th>Boutique &amp; City</th><th>Specs</th><th>3-Day Rate</th><th>Status</th><th class="col-act">Action</th></tr></thead>' +
    '<tbody>' +
    outfits.map(o => {
      const actionsHtml = role === 'admin'
        ? ['Published', 'Hidden'].filter(s => s !== o.status).map(s =>
            button(s === 'Published' ? 'Publish' : 'Hide', 'moderate', o.id + '|' + s, 'button compact ' + (s === 'Published' ? '' : 'secondary'))
          ).join(' ')
        : button('Edit listing', 'listing', o.id, 'button compact secondary');
      return '<tr>' +
        '<td><div class="td-piece"><img src="' + imageURL(o.image) + '" alt=""><div><strong>' + escape(o.name) + '</strong><small>' + escape(o.category) + ' · ' + escape(o.color) + '</small></div></div></td>' +
        '<td><strong>' + escape(o.boutique) + '</strong><small>' + escape(o.city) + ' · Owner: ' + escape(o.owner) + '</small></td>' +
        '<td><span>Size ' + escape(o.size) + '</span><small>' + (o.bust && o.waist ? 'B ' + o.bust + '" · W ' + o.waist + '"' : 'Standard fit') + '</small></td>' +
        '<td class="num"><strong>' + rupees(o.price) + '</strong></td>' +
        '<td>' + status(o.status) + '</td>' +
        '<td class="col-act"><div class="row-actions">' + actionsHtml + '</div></td>' +
        '</tr>';
    }).join('') +
    '</tbody></table></div>';
}

function bookingTable(list, market, managed) {
  if (!list.length) return empty('No bookings to show', 'Confirmed test bookings will appear here.');
  const outfitBy = id => market.outfits.find(o => o.id === id);
  return '<div class="ws-table-wrap"><table class="ws-table">' +
    '<thead><tr><th>Booking</th><th>Outfit</th><th>Renter</th><th>Rental Dates</th><th>Charge</th><th>Stage</th>' +
    (managed ? '<th class="col-act">Next Step</th>' : '') + '</tr></thead>' +
    '<tbody>' +
    list.map(b => {
      const o = b.piece || outfitBy(b.outfitId);
      const nextBtn = managed && stages.includes(b.status) && b.status !== 'Completed'
        ? button(b.status === 'Inspection' ? 'Complete inspection' : stages[stages.indexOf(b.status) + 1], 'advance', b.id, 'button compact')
        : (managed ? '<span class="muted-text">—</span>' : '');
      return '<tr>' +
        '<td class="num"><strong>' + escape(b.id) + '</strong>' + (b.condition ? '<small>Inspection: ' + escape(b.condition) + '</small>' : '') + '</td>' +
        '<td><div class="td-piece"><img src="' + imageURL(o?.image || '') + '" alt=""><div><strong>' + escape(o?.name || 'Outfit') + '</strong><small>' + escape(o?.boutique || '') + '</small></div></div></td>' +
        '<td><strong>' + escape(b.name) + '</strong><small>' + escape(b.email) + '</small></td>' +
        '<td class="num"><span>' + short(b.start, b.end) + '</span></td>' +
        '<td class="num"><strong>' + rupees(b.price) + '</strong></td>' +
        '<td>' + status(b.status) + '</td>' +
        (managed ? '<td class="col-act">' + nextBtn + '</td>' : '') +
        '</tr>';
    }).join('') +
    '</tbody></table></div>';
}

function activityTimeline(market) {
  const outfitBy = id => market.outfits.find(o => o.id === id);
  const events = [];
  for (const b of market.bookings.slice(0, 6)) {
    events.push({
      tone: b.status === 'Completed' ? 'good' : b.status === 'Cancelled' ? 'muted' : 'plum',
      title: (b.piece?.name || outfitBy(b.outfitId)?.name || 'Outfit') + ' · ' + b.status,
      meta: b.id + ' · ' + b.name + ' · ' + short(b.start, b.end)
    });
  }
  for (const blk of market.blocks.slice(0, 3)) {
    events.push({
      tone: 'warn',
      title: 'Dates blocked · ' + (outfitBy(blk.outfitId)?.name || 'Outfit'),
      meta: short(blk.start, blk.end) + ' · ' + blk.note
    });
  }
  for (const t of market.tickets.slice(0, 3)) {
    events.push({
      tone: t.status === 'Open' ? 'warn' : 'good',
      title: 'Support · ' + t.subject,
      meta: t.status + (t.bookingId ? ' · ' + t.bookingId : '')
    });
  }
  if (!events.length) {
    return '<div class="ws-card"><h3>Recent records</h3><p class="muted-text">Bookings, date blocks, and support activity will stream here as actions occur.</p></div>';
  }
  return '<div class="ws-card"><h3>Recent records</h3><ol class="ws-timeline">' +
    events.slice(0, 8).map(ev =>
      '<li class="tl-' + ev.tone + '"><strong>' + escape(ev.title) + '</strong><small>' + escape(ev.meta) + '</small></li>'
    ).join('') +
    '</ol></div>';
}

function availabilitySection(market, { calOutfitId, calMonth }) {
  const selectedId = market.outfits.some(o => o.id === calOutfitId) ? calOutfitId : (market.outfits[0]?.id || '');
  const outfitBy = id => market.outfits.find(o => o.id === id);
  const blocks = market.blocks;
  return '<div class="ws-split-head"><div><h2>Availability &amp; Calendar</h2><p>Inspect booked dates alongside manual cleaning, fitting, or maintenance blocks.</p></div>' +
    button(icon('plus', 16) + ' Block dates', 'block', '', 'button') + '</div>' +
    '<div class="ws-two-col">' +
    '<div class="ws-card">' +
    '<div class="ws-card-head"><h3>Outfit schedule</h3>' +
    '<label class="inline-select"><span class="sr-only">Select outfit</span><select data-action="cal-outfit">' +
    market.outfits.map(o => '<option value="' + attr(o.id) + '" ' + (o.id === selectedId ? 'selected' : '') + '>' + escape(o.name) + ' (' + escape(o.city) + ')</option>').join('') +
    '</select></label></div>' +
    (selectedId ? availabilityCalendar(market, selectedId, { monthYm: calMonth, mode: 'schedule' }) : '') +
    '</div>' +
    '<div class="ws-card"><h3>Active inventory blocks</h3>' +
    (blocks.length
      ? '<div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Outfit</th><th>Dates</th><th>Reason</th><th class="col-act">Action</th></tr></thead><tbody>' +
        blocks.map(b =>
          '<tr><td><strong>' + escape(b.piece?.name || outfitBy(b.outfitId)?.name || 'Outfit') + '</strong></td>' +
          '<td class="num">' + short(b.start, b.end) + '</td>' +
          '<td>' + escape(b.note) + '</td>' +
          '<td class="col-act">' + button('Remove block', 'unblock', b.id, 'button compact secondary') + '</td></tr>'
        ).join('') + '</tbody></table></div>'
      : empty('No blocked dates', 'Block preparation, fitting, cleaning, or other unavailable dates for an outfit.')) +
    '</div></div>';
}

function earningsSection(market, title = 'Rental earnings') {
  const completed = market.bookings.filter(b => b.status === 'Completed');
  const pending = market.bookings.filter(b => !['Completed', 'Cancelled'].includes(b.status));
  const completedValue = completed.reduce((sum, b) => sum + b.price, 0);
  const pendingValue = pending.reduce((sum, b) => sum + b.price, 0);

  const outfitBy = id => market.outfits.find(o => o.id === id);
  const byCategory = categories.map(cat => {
    const val = market.bookings
      .filter(b => b.status !== 'Cancelled' && (b.piece?.category || outfitBy(b.outfitId)?.category) === cat)
      .reduce((s, b) => s + b.price, 0);
    return { label: cat, value: val };
  });

  return '<div class="ws-split-head"><div><h2>' + escape(title) + '</h2><p>Illustrative test rental values and settlement tracking.</p></div></div>' +
    kpiStrip([
      ['Completed bookings', completed.length, 'Inspected & closed'],
      ['Completed rental value', rupees(completedValue), 'Eligible for settlement', 'plum'],
      ['Pending rental value', rupees(pendingValue), pending.length + ' active reservations']
    ]) +
    '<div class="ws-two-col">' +
    '<div class="ws-card"><h3>Booking value by category</h3>' + barChart(byCategory, { valueFormatter: rupees }) + '</div>' +
    '<div class="ws-card"><h3>Settlement note</h3><p class="muted-text">Figures reflect test rental charges in the local demonstration ledger. Actual payout splits and boutique commission schedules depend on your partner agreement.</p></div>' +
    '</div>' +
    '<div class="ws-card"><h3>Completed rental ledger</h3>' + bookingTable(completed, market, false) + '</div>';
}

export function renderWorkspace(market, role, activeTab, { calOutfitId = '', calMonth = '' } = {}) {
  const meta = workspaceRoles[role] || workspaceRoles.owner;
  const tabs = workspaceTabs[role] || workspaceTabs.owner;
  const tab = tabs.includes(activeTab) ? activeTab : tabs[0];

  const active = market.bookings.filter(b => !['Cancelled', 'Completed'].includes(b.status));
  const queue = active.filter(b => b.start <= isoDay() || ['Returned', 'Inspection'].includes(b.status));
  const inReview = market.outfits.filter(o => o.status === 'In review');
  const openTickets = market.tickets.filter(t => t.status === 'Open');

  let inside = '';

  if (tab === 'Listings' || tab === 'Inventory') {
    const byCat = categories.map(c => ({ label: c, value: market.outfits.filter(o => o.category === c).length }));
    inside = '<div class="ws-split-head"><div><h2>' + escape(tab) + '</h2><p>' +
      (role === 'admin' ? 'Moderate submitted outfits before they appear in the customer storefront.' : 'Manage garment pricing, sizing specs, and listing details.') +
      '</p></div>' + (role === 'admin' ? '' : button(icon('plus', 16) + ' Add listing', 'listing', '', 'button')) + '</div>' +
      kpiStrip([
        ['Total outfits', market.outfits.length, new Set(market.outfits.map(o => o.city)).size + ' cities represented'],
        ['Published', market.outfits.filter(o => o.status === 'Published').length, 'Visible to renters', 'good'],
        ['In review', inReview.length, role === 'admin' ? 'Awaiting moderation' : 'Pending approval', inReview.length ? 'warn' : '']
      ]) +
      (role === 'owner'
        ? '<div class="ws-card"><h3>Category distribution</h3>' + barChart(byCat, { valueFormatter: v => v + (v === 1 ? ' piece' : ' pieces') }) + '</div>'
        : '') +
      outfitTable(market.outfits, role);
  }

  if (tab === 'Availability') {
    inside = availabilitySection(market, { calOutfitId, calMonth });
  }

  if (tab === 'Rental activity' || tab === 'Bookings') {
    inside = '<div class="ws-split-head"><div><h2>' + escape(tab) + '</h2><p>' +
      (role === 'owner' ? 'Track upcoming and completed rentals across your garments.' : 'Advance bookings through preparation, pickup, handover, return, and condition inspection.') +
      '</p></div></div>' +
      '<div class="ws-two-col">' +
      '<div class="ws-card"><h3>Fulfillment pipeline</h3>' + pipelineStageChart(market.bookings) + '</div>' +
      activityTimeline(market) +
      '</div>' +
      bookingTable(market.bookings, market, role !== 'owner');
  }

  if (tab === 'Today') {
    const readyCount = active.filter(b => b.status === 'Ready for pickup').length;
    const renterCount = active.filter(b => b.status === 'With renter').length;
    const inspectCount = active.filter(b => ['Returned', 'Inspection'].includes(b.status)).length;
    inside = '<div class="ws-split-head"><div><h2>Today’s boutique queue</h2><p>Priority pickups, garments currently out with renters, and pending inspections.</p></div></div>' +
      kpiStrip([
        ['Ready for pickup', readyCount, 'Prepared for handover', 'plum'],
        ['With renter', renterCount, 'Currently out'],
        ['Returns to inspect', inspectCount, 'Needs condition sign-off', inspectCount ? 'warn' : '']
      ]) +
      '<div class="ws-two-col">' +
      '<div class="ws-card"><h3>Atelier stage pipeline</h3>' + pipelineStageChart(market.bookings) + '</div>' +
      activityTimeline(market) +
      '</div>' +
      '<div class="ws-card"><h3>Priority handover &amp; inspection queue</h3>' + bookingTable(queue, market, true) + '</div>';
  }

  if (tab === 'Overview') {
    const gmv = market.bookings.filter(b => b.status !== 'Cancelled').reduce((s, b) => s + b.price, 0);
    const byCity = cities.map(c => ({ label: c, value: market.outfits.filter(o => o.city === c).length }));
    inside = '<div class="ws-split-head"><div><h2>Marketplace overview</h2><p>Catalogue, reservations and pending reviews across all cities.</p></div></div>' +
      kpiStrip([
        ['Active bookings', active.length, 'In live pipeline', 'plum'],
        ['Listings in review', inReview.length, 'Moderation queue', inReview.length ? 'warn' : ''],
        ['Open support requests', openTickets.length, 'Renter tickets', openTickets.length ? 'warn' : ''],
        ['Total booking value', rupees(gmv), 'Non-cancelled reservations']
      ]) +
      '<div class="ws-two-col">' +
      '<div class="ws-card"><h3>Catalogue by city</h3>' + barChart(byCity, { valueFormatter: v => v + (v === 1 ? ' outfit' : ' outfits') }) + '</div>' +
      '<div class="ws-card"><h3>Fulfillment pipeline</h3>' + pipelineStageChart(market.bookings) + '</div>' +
      '</div>' +
      (inReview.length
        ? '<div class="ws-card"><h3>Awaiting moderation</h3>' + outfitTable(inReview, 'admin') + '</div>'
        : '') +
      '<div class="ws-two-col">' +
      '<div class="ws-card"><h3>Active reservations</h3>' + bookingTable(active, market, true) + '</div>' +
      activityTimeline(market) +
      '</div>';
  }

  if (tab === 'People') {
    const rentersMap = new Map();
    for (const b of market.bookings) {
      const prev = rentersMap.get(b.email) || { name: b.name, email: b.email, count: 0, spend: 0 };
      prev.count += 1;
      if (b.status !== 'Cancelled') prev.spend += b.price;
      rentersMap.set(b.email, prev);
    }
    const owners = [...new Set(market.outfits.map(o => o.owner))];
    const partners = [...new Set(market.outfits.map(o => o.boutique))];
    inside = '<div class="ws-split-head"><div><h2>People &amp; partners</h2><p>Active renters, individual outfit owners, and partner boutiques across the network.</p></div></div>' +
      '<div class="ws-card"><h3>Renters</h3>' +
      (rentersMap.size
        ? '<div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Name</th><th>Email</th><th>Bookings</th><th class="col-act">Total Value</th></tr></thead><tbody>' +
          Array.from(rentersMap.values()).map(r =>
            '<tr><td><strong>' + escape(r.name) + '</strong></td><td>' + escape(r.email) + '</td><td class="num">' + r.count + '</td><td class="col-act num"><strong>' + rupees(r.spend) + '</strong></td></tr>'
          ).join('') + '</tbody></table></div>'
        : '<p class="muted-text">Renter records appear after a test booking is submitted.</p>') +
      '</div>' +
      '<div class="ws-two-col">' +
      '<div class="ws-card"><h3>Boutique ateliers</h3><div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Boutique</th><th>City</th><th class="col-act">Outfits</th></tr></thead><tbody>' +
      partners.map(p => {
        const items = market.outfits.filter(o => o.boutique === p);
        const cityList = [...new Set(items.map(o => o.city))].join(', ');
        return '<tr><td><strong>' + escape(p) + '</strong></td><td>' + escape(cityList) + '</td><td class="col-act num">' + items.length + '</td></tr>';
      }).join('') +
      '</tbody></table></div></div>' +
      '<div class="ws-card"><h3>Outfit owners</h3><div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Owner</th><th class="col-act">Listed Outfits</th></tr></thead><tbody>' +
      owners.map(ownerName =>
        '<tr><td><strong>' + escape(ownerName) + '</strong></td><td class="col-act num">' + market.outfits.filter(o => o.owner === ownerName).length + '</td></tr>'
      ).join('') +
      '</tbody></table></div></div>' +
      '</div>';
  }

  if (tab === 'Earnings' || tab === 'Settlements') {
    inside = earningsSection(market, tab === 'Settlements' ? 'Marketplace settlements' : 'Rental earnings');
  }

  if (tab === 'Support') {
    inside = '<div class="ws-split-head"><div><h2>Support requests</h2><p>Renter inquiries related to fittings, pickups, returns, and bookings.</p></div></div>' +
      (market.tickets.length
        ? '<div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Subject &amp; Message</th><th>Booking</th><th>Status</th><th class="col-act">Action</th></tr></thead><tbody>' +
          market.tickets.map(t =>
            '<tr><td><strong>' + escape(t.subject) + '</strong><small>' + escape(t.message) + '</small></td>' +
            '<td class="num">' + (t.bookingId ? escape(t.bookingId) : '<span class="muted-text">General</span>') + '</td>' +
            '<td>' + status(t.status) + '</td>' +
            '<td class="col-act">' + (t.status === 'Open' ? button('Resolve request', 'resolve', t.id, 'button compact') : '<span class="muted-text">Closed</span>') + '</td></tr>'
          ).join('') +
          '</tbody></table></div>'
        : empty('No support requests', 'Requests submitted by renters will appear here.'));
  }

  if (tab === 'Promotions') {
    inside = '<div class="ws-split-head"><div><h2>Promotions</h2><p>Publish a storefront announcement bar across the customer marketplace.</p></div>' +
      button(icon('plus', 16) + ' Add announcement', 'promotion', '', 'button') + '</div>' +
      (market.promotions.length
        ? '<div class="ws-card"><h3>Active storefront announcements</h3><div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Announcement copy</th><th class="col-act">Action</th></tr></thead><tbody>' +
          market.promotions.map(p =>
            '<tr><td><strong>' + escape(p.title) + '</strong></td><td class="col-act">' + button('Remove', 'removePromotion', p.id, 'button compact secondary') + '</td></tr>'
          ).join('') + '</tbody></table></div></div>'
        : empty('No active announcements', 'Create a message to display above the storefront.'));
  }

  return '<section class="ws-shell ws-role-' + role + '">' +
    '<div class="ws-header">' +
    '<div><p class="eyebrow"><span></span>' + meta.eyebrow + '</p><h1>' + escape(meta.label) + ' workspace</h1><p class="ws-sub">' + escape(meta.subtitle) + '</p></div>' +
    '</div>' +
    '<div class="workspace-body">' +
    '<aside class="ws-sidebar" aria-label="Workspace sections">' +
    '<div class="ws-role-badge">' + escape(meta.badge) + '</div>' +
    '<div class="workspace-nav">' +
    tabs.map(t =>
      '<button type="button" data-action="tab" data-id="' + attr(t) + '" aria-pressed="' + (t === tab) + '" ' + (t === tab ? 'class="tab-active"' : '') + '>' + escape(t) + '</button>'
    ).join('') +
    '</div>' +
    '<div class="ws-sidebar-stats">' +
    '<div><span>Live listings</span><strong>' + market.outfits.filter(o => o.status === 'Published').length + ' / ' + market.outfits.length + '</strong></div>' +
    '<div><span>Active rentals</span><strong>' + active.length + '</strong></div>' +
    '</div>' +
    '</aside>' +
    '<div class="workspace-content">' + inside + '</div>' +
    '</div></section>';
}
