const fallbackOffers=[
  {id:'sample-skin-cream',name:'Crema hidratante',category:'Skincare',subcategory:'Hidratación',price:16,oldPrice:20,image:'photo-1600612253971-422e7f7faeb6',description:'Una crema de textura ligera para hidratar y acompañar tu rutina diaria de cuidado facial.'},
  {id:'sample-hair-shampoo',name:'Shampoo hidratante',category:'Haircare',subcategory:'Shampoo',price:13,oldPrice:16,image:'photo-1608248543803-ba4f8c70ae0b',description:'Limpieza suave e hidratación para que tu cabello se sienta fresco y cuidado.'},
  {id:'sample-bath-gel',name:'Gel de baño suave',category:'Bath & Body Works',subcategory:'Geles de baño',price:9,oldPrice:12,image:'photo-1608571423902-eed4a5ad8108',description:'Un gel delicado para convertir tu baño diario en un pequeño ritual de bienestar.'},
  {id:'sample-body-exfoliant',name:'Exfoliante de azúcar',category:'Bodycare',subcategory:'Exfoliantes corporales',price:10,oldPrice:13,image:'photo-1601049541289-9b1b7bbbfe19',description:'Exfoliación corporal para dejar la piel suave y renovada.'}
];
const filters=document.querySelector('#offer-filters');
const grid=document.querySelector('#offers-grid');
const siteBase=document.body?.dataset.siteBase||'/';
const sitePath=path=>`${siteBase}${String(path).replace(/^\/+/, '')}`;
const categories=[...filters.querySelectorAll('[data-category]')].map(button=>button.dataset.category);
let activeCategory=filters.dataset.activeCategory||'Todos';
function readJSON(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function getOffers(){
  const products=readJSON('marea-admin-products');
  const savedOffers=readJSON('marea-admin-offers');
  if(!Array.isArray(products)||!Array.isArray(savedOffers))return fallbackOffers;
  return savedOffers.map(offer=>{
    const product=products.find(item=>item.id===offer.productId);
    return product?{...product,id:product.id,oldPrice:Number(product.price),price:Number(offer.salePrice),salePrice:Number(offer.salePrice)}:null;
  }).filter(Boolean);
}
function imageURL(image){return !image?'':/^(https?:|data:)/i.test(image)?image:`https://images.unsplash.com/${image}?auto=format&fit=crop&w=800&q=85`}
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function renderFilters(){filters.innerHTML=categories.map(category=>`<button class="offer-filter${category===activeCategory?' active':''}" data-category="${escapeHTML(category)}" type="button">${escapeHTML(category)}</button>`).join('');filters.dataset.activeCategory=activeCategory}
function renderOffers(){
  const offers=getOffers();
  const visible=offers.filter(item=>activeCategory==='Todos'||item.category===activeCategory);
  document.querySelector('#offers-count').textContent=`${visible.length} ${visible.length===1?'producto en oferta':'productos en oferta'}`;
  grid.innerHTML=visible.map(item=>{
    const discount=Math.round((1-Number(item.price)/Number(item.oldPrice))*100);
    const cup=Math.round(Number(item.price)*(Number(localStorage.getItem('marea-rate'))||320));
    return `<a class="offer-product" href="${sitePath('/producto/')}" data-offer-id="${escapeHTML(item.id)}"><div class="offer-product-image"><span class="discount-badge">−${discount}%</span><img src="${escapeHTML(imageURL(item.image))}" alt="${escapeHTML(item.name)}" loading="lazy"></div><div class="offer-product-info"><p>${escapeHTML(item.category)}</p><h2>${escapeHTML(item.name)}</h2><div class="offer-prices"><strong>$${Number(item.price).toFixed(2)} USD</strong><del>$${Number(item.oldPrice).toFixed(2)} USD</del></div><small>${new Intl.NumberFormat('es-CU').format(cup)} CUP</small></div></a>`;
  }).join('')||'<p class="empty-products">No hay productos rebajados en esta categoría.</p>';
  grid.setAttribute('aria-busy','false');
}
filters.addEventListener('marea:offer-filter',event=>{
  activeCategory=event.detail||'Todos';
  renderFilters();renderOffers();
});
grid.addEventListener('click',event=>{
  const card=event.target.closest('[data-offer-id]');
  if(!card)return;
  const item=getOffers().find(product=>product.id===card.dataset.offerId);
  if(!item)return;
  sessionStorage.setItem('marea-selected-product',JSON.stringify({...item,origin:'ofertas',regularPrice:item.oldPrice}));
});
renderFilters();renderOffers();
