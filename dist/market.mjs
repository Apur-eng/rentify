export const cities = ['Mumbai', 'Delhi', 'Bengaluru'];
export const categories = ['Lehengas', 'Sarees', 'Anarkalis', 'Bridal'];
export const sizes = ['XS', 'S', 'M', 'L', 'XL'];
export const outfits = [
  {id:'gulabi',name:'The Gulabi Lehenga',category:'Lehengas',boutique:'House of Tara',city:'Mumbai',size:'M',price:3499,tag:'Bestseller',image:'/assets/gulabi.webp',color:'Rani pink',rating:'4.9',reviews:18,bust:36,waist:30,description:'An embroidered rani-pink lehenga with a fitted blouse and a light dupatta. Gold threadwork picks up beautifully in evening light.', pieces:'Lehenga, blouse and dupatta'},
  {id:'haldi',name:'The Haldi Anarkali',category:'Anarkalis',boutique:'The Drapery Room',city:'Mumbai',size:'S',price:2199,tag:'',image:'/assets/haldi.webp',color:'Marigold',rating:'4.8',reviews:12,bust:34,waist:28,description:'A marigold anarkali with delicate embroidery, a flowing skirt and an easy fit for daytime celebrations.',pieces:'Anarkali, trousers and dupatta'},
  {id:'noor',name:'The Noor Saree',category:'Sarees',boutique:'House of Tara',city:'Mumbai',size:'M',price:2799,tag:'',image:'/assets/noor.webp',color:'Deep plum',rating:'4.9',reviews:9,bust:36,waist:30,description:'A deep plum saree with a subtle gold border and a coordinated blouse. The drape has a soft sheen and fluid movement.',pieces:'Saree and blouse'},
  {id:'meher',name:'The Meher Bridal Set',category:'Bridal',boutique:'Studio Zari',city:'Mumbai',size:'L',price:5299,tag:'New arrival',image:'/assets/meher.webp',color:'Ivory floral',rating:'',reviews:0,bust:38,waist:32,description:'An ivory bridal lehenga with fine floral embroidery and a sheer dupatta, designed for wedding ceremonies and receptions.',pieces:'Lehenga, blouse and dupatta'},
  {id:'rooh',name:'The Rooh Lehenga',category:'Lehengas',boutique:'Studio Zari',city:'Delhi',size:'L',price:3899,tag:'',image:'/assets/gulabi.webp',color:'Rani pink',rating:'',reviews:0,bust:38,waist:32,description:'A pink occasion lehenga with intricate threadwork and a matching dupatta.',pieces:'Lehenga, blouse and dupatta'},
  {id:'amaltas',name:'The Amaltas Anarkali',category:'Anarkalis',boutique:'The Drapery Room',city:'Bengaluru',size:'M',price:2399,tag:'',image:'/assets/haldi.webp',color:'Marigold',rating:'',reviews:0,bust:36,waist:30,description:'A sunny embroidered anarkali with a flowing dupatta for festive afternoons.',pieces:'Anarkali, trousers and dupatta'}
].map(o => ({...o, status:'Published', owner:'Aarav Sharma'}));
export const stages = ['Confirmed', 'Preparing outfit', 'Ready for pickup', 'With renter', 'Returned', 'Inspection', 'Completed'];
export const rupees = value => '₹' + new Intl.NumberFormat('en-IN').format(value);
export const isoDay = (offset = 0) => {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return [day.getFullYear(), String(day.getMonth()+1).padStart(2,'0'), String(day.getDate()).padStart(2,'0')].join('-');
};
export const validDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
export const dayLabel = date => new Date(date+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
export const rangePrice = (outfit, start, end) => outfit.price + Math.max(0, Math.round((Date.parse(end)-Date.parse(start))/86400000)-2)*Math.round(outfit.price/3);
const overlaps = (a,b,c,d) => a<=d && c<=b;
export function freshMarket() {
  return { outfits, bookings:[], blocks:[], tickets:[], reviews:[], promotions:[] };
}
export function workspaceMarket(state, role, boutique) {
  if (role === 'admin') return state;
  const matches = item => role === 'owner' ? item.owner === 'Aarav Sharma' : item.boutique === boutique;
  const outfits = state.outfits.filter(matches);
  const ids = new Set(outfits.map(o => o.id));
  const bookings = state.bookings.filter(b => b.piece ? matches(b.piece) : ids.has(b.outfitId));
  const bookingIds = new Set(bookings.map(b => b.id));
  return { ...state, outfits, bookings, blocks:state.blocks.filter(b => ids.has(b.outfitId)),
    tickets:state.tickets.filter(t => bookingIds.has(t.bookingId)) };
}
export function available(state,id,start,end) {
  return ![...state.bookings.filter(b=>!['Cancelled','Completed'].includes(b.status)),...state.blocks].some(b=>b.outfitId===id&&overlaps(start,end,b.start,b.end));
}
export function applyChange(state, action, payload = {}) {
  const next = structuredClone(state);
  const outfit = next.outfits.find(o=>o.id===payload.outfitId);
  const booking = next.bookings.find(b=>b.id===payload.id);
  function check(condition, message) { if (!condition) throw new Error(message); }
  const text = (value,limit=120) => String(value??'').trim().slice(0,limit);
  if(action === 'book') {
    const {start,end} = payload;
    check(outfit?.status==='Published','This outfit is no longer listed.');
    check(validDay(start)&&validDay(end)&& start>=isoDay()&&end>=start,'Choose valid pickup and return dates.');
    check(available(next,outfit.id,start,end),'Those dates are no longer available. Please choose a different range.');
    const name=text(payload.name), email=text(payload.email);
    check(name&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a name and valid email address.');
    const result={id:'RT-'+crypto.randomUUID().slice(0,8).toUpperCase(),outfitId:outfit.id,start,end,name,email,price:rangePrice(outfit,start,end),status:'Confirmed'};
    result.customerId = 'demo-renter';
    result.piece = {name:outfit.name, boutique:outfit.boutique, owner:outfit.owner, city:outfit.city, image:outfit.image, category:outfit.category};
    result.payment = {mode:'Simulated', status:'Paid', amount:result.price};
    next.bookings.unshift(result);
    return {state:next,result};
  }
  if(action === 'advance') {
    check(booking&&stages.includes(booking.status)&&booking.status!=='Completed','This booking cannot be updated.');
    check(!payload.from || payload.from === booking.status, 'This booking has changed. Review its current stage.');
    if(booking.status==='Inspection') {
      check(text(payload.condition),'Record the inspection outcome to complete the booking.');
      booking.condition=text(payload.condition,400);
    }
    booking.status=stages[stages.indexOf(booking.status)+1];
  }
  if(action === 'cancel') {
    check(booking&&['Confirmed','Preparing outfit'].includes(booking.status),'This booking can no longer be cancelled online.');
    booking.status='Cancelled';
    if (booking.payment) booking.payment.status = 'Voided';
  }
  if(action === 'block') {
    check(outfit&&validDay(payload.start)&&validDay(payload.end)&&payload.start>=isoDay()&&payload.end>=payload.start,'Choose an outfit and valid availability dates.');
    check(available(next,outfit.id,payload.start,payload.end),'These dates overlap an existing booking or block.');
    next.blocks.push({id:crypto.randomUUID(),outfitId:outfit.id,start:payload.start,end:payload.end,note:text(payload.note)||'Unavailable'});
  }
  if(action === 'unblock') next.blocks=next.blocks.filter(b=>b.id!==payload.id);
  if(action === 'listing') {
    const name=text(payload.name), description=text(payload.description,600), price=Number(payload.price);
    check(name&&description&&Number.isInteger(price)&&price>0&&price<=500000&&categories.includes(payload.category)&&sizes.includes(payload.size)&&cities.includes(payload.city),'Complete the listing details and enter a valid rental price.');
    const fields={name,description,price,category:payload.category,size:payload.size,city:payload.city,boutique:text(payload.boutique)||'Independent owner',color:text(payload.color)||'See photos',pieces:text(payload.pieces)||'See description',bust:Number(payload.bust)||0,waist:Number(payload.waist)||0};
    if(payload.image) {
      check(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(payload.image)&&payload.image.length<1_450_000,'Choose a JPG, PNG or WebP image under 1 MB.');
      fields.image=payload.image;
    }
    if(outfit) Object.assign(outfit,fields,{status:'In review'});
    else next.outfits.push({...fields,id:crypto.randomUUID(),status:'In review',image:fields.image||'/assets/'+({Lehengas:'gulabi',Anarkalis:'haldi',Sarees:'noor',Bridal:'meher'}[fields.category])+'.webp',owner:'Aarav Sharma',tag:'',rating:'',reviews:0});
  }
  if(action === 'moderate') {
    check(outfit&&['Published','In review','Hidden'].includes(payload.status),'Select a valid listing status.');
    outfit.status=payload.status;
  }
  if(action === 'ticket') {
    const subject=text(payload.subject), message=text(payload.message,800);
    check(subject&&message,'Enter a subject and describe the issue.');
    next.tickets.unshift({id:crypto.randomUUID(),bookingId:text(payload.bookingId),subject,message,status:'Open'});
  }
  if(action === 'resolve') {
    const ticket=next.tickets.find(t=>t.id===payload.id);
    check(ticket,'Support request not found.');
    ticket.status='Resolved';
  }
  if(action === 'review') {
    const rating=Number(payload.rating), message=text(payload.message,400);
    check(booking?.status==='Completed'&&Number.isInteger(rating)&&rating>=1&&rating<=5&&message,'Add a rating and review for a completed rental.');
    check(!next.reviews.some(r=>r.bookingId===booking.id),'You already reviewed this rental.');
    next.reviews.push({bookingId:booking.id,outfitId:booking.outfitId,rating,message,name:booking.name.split(' ')[0]});
  }
  if(action === 'promotion') {
    const title=text(payload.title);
    check(title,'Enter a promotion title.');
    next.promotions.unshift({id:crypto.randomUUID(),title});
  }
  if(action === 'removePromotion') next.promotions=next.promotions.filter(p=>p.id!==payload.id);
  return {state:next,result:null};
}
export const changeTypes = ['book','advance','cancel','block','unblock','listing','moderate','ticket','resolve','review','promotion','removePromotion'];
