import test from 'node:test';
import assert from 'node:assert/strict';
import { applyChange, available, freshMarket, isoDay, rangePrice, stages, workspaceMarket } from './dist/market.mjs';

const dates = { start:isoDay(5), end:isoDay(7) };
const renter = { name:'Test Renter', email:'renter@example.com' };
test('booking checks prices and rejects an overlapping rental', () => {
  const market = freshMarket();
  const outfit = market.outfits[0];
  const booking = { outfitId:outfit.id,...dates,...renter };
  const { state, result } = applyChange(market,'book',booking);
  assert.equal(result.price, rangePrice(outfit, dates.start, dates.end));
  assert.equal(market.bookings.length, 0);
  assert.throws(() => applyChange(state,'book',booking), /no longer available/);
  assert.equal(available(state,outfit.id,isoDay(8),isoDay(9)),true);
});
test('boutique transitions require a condition inspection for completion', () => {
  let { state, result } = applyChange(freshMarket(),'book',{ outfitId:'gulabi',...dates,...renter });
  assert.equal(result.status,'Confirmed');
  for (const expected of stages.slice(1,-1)) {
    state = applyChange(state,'advance',{id:result.id}).state;
    assert.equal(state.bookings[0].status,expected);
  }
  assert.throws(() => applyChange(state,'advance',{id:result.id}),/inspection outcome/);
  state = applyChange(state,'advance',{id:result.id,condition:'Returned in good condition'}).state;
  assert.equal(state.bookings[0].status,'Completed');
  const reviewed = applyChange(state,'review',{id:result.id,rating:5,message:'A good fit.'});
  assert.equal(reviewed.state.reviews.length,1);
});
test('inventory blocks and listing moderation affect bookings', () => {
  let state = applyChange(freshMarket(),'block',{outfitId:'gulabi',...dates}).state;
  assert.equal(available(state,'gulabi',dates.start,dates.end),false);
  state = applyChange(state,'unblock',{id:state.blocks[0].id}).state;
  assert.equal(available(state,'gulabi',dates.start,dates.end),true);
  state = applyChange(state,'moderate',{outfitId:'gulabi',status:'Hidden'}).state;
  assert.throws(() => applyChange(state,'book',{outfitId:'gulabi',...dates,...renter}),/no longer listed/);
});

test('partner ledgers retain booking terms after reassignment and support older reservations', () => {
  const { state, result } = applyChange(freshMarket(), 'book', { outfitId:'gulabi', ...dates, ...renter });
  const piece = state.outfits.find(o => o.id === 'gulabi');
  piece.boutique = 'Studio Zari';
  assert.deepEqual(result.payment, { mode:'Simulated', status:'Paid', amount:result.price });
  assert.equal(workspaceMarket(state, 'boutique', 'House of Tara').bookings[0].id, result.id);
  assert.equal(workspaceMarket(state, 'boutique', 'Studio Zari').bookings.length, 0);
  assert.equal(workspaceMarket(state, 'owner').bookings.length, 1);
  assert.equal(workspaceMarket(state, 'admin').bookings.length, 1);
  const cancelled = applyChange(state, 'cancel', { id:result.id }).state;
  assert.equal(cancelled.bookings[0].payment.status, 'Voided');
  delete state.bookings[0].piece;
  assert.equal(workspaceMarket(state, 'boutique', 'Studio Zari').bookings.length, 1);
});

test('stale handover actions cannot advance a booking twice', () => {
  const { state, result } = applyChange(freshMarket(), 'book', { outfitId:'gulabi', ...dates, ...renter });
  const action = { id:result.id, from:'Confirmed' };
  const progressed = applyChange(state, 'advance', action).state;
  assert.throws(() => applyChange(progressed, 'advance', action), /booking has changed/);
});
