const defaultProducts = [
  {id:1,name:'Ritual de hidratación',category:'Skincare',price:18,tag:'Favorito',description:'Una rutina sencilla para devolverle a tu piel su frescura y luminosidad.',image:'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=80'},
  {id:2,name:'Aceite nutritivo',category:'Cabello',price:15,tag:'Nuevo',description:'Nutrición ligera para un cabello suave, brillante y lleno de vida.',image:'https://images.unsplash.com/photo-1600612253971-422e7f7faeb6?auto=format&fit=crop&w=700&q=80'},
  {id:3,name:'Exfoliante de azúcar',category:'Cuerpo',price:12,tag:'Esencial',description:'Un momento de cuidado que deja tu piel suave y renovada.',image:'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=700&q=80'},
  {id:4,name:'Gel limpiador suave',category:'Skincare',price:14,tag:'',description:'Limpieza delicada para empezar y terminar el día sintiéndote bien.',image:'https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=700&q=80'}
];
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
let products = read('marea-products', defaultProducts);
let rate = Number(localStorage.getItem('marea-rate')) || 320;
let cartCount = 0;
const grid = document.querySelector('#product-grid');
const money = n => `$${Number(n).toFixed(2)} USD`;
const cup = n => `${new Intl.NumberFormat('es-CU').format(Math.round(Number(n)*rate))} CUP`;
function renderProducts(filter='Todos') {
  const visible = products.filter(p => filter === 'Todos' || p.category === filter);
  grid.innerHTML = visible.length ? visible.map(p => `<article class="product-card" data-id="${p.id}"><div class="product-image">${p.tag ? `<span class="product-tag">${escapeHTML(p.tag)}</span>`:''}<img src="${escapeHTML(p.image || '')}" alt="${escapeHTML(p.name)}" loading="lazy" onerror="this.style.display='none'"></div><div class="product-info"><p>${escapeHTML(p.category)}</p><h3>${escapeHTML(p.name)}</h3><strong>${money(p.price)}</strong><small>${cup(p.price)}</small></div></article>`).join('') : '<p>No hay productos en esta categoría todavía.</p>';
}
function escapeHTML(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function saveProducts(){localStorage.setItem('marea-products',JSON.stringify(products));}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400);}
function showModal(id){document.getElementById(id).classList.add('open');document.getElementById(id).setAttribute('aria-hidden','false');}
function closeModals(){document.querySelectorAll('.modal-backdrop').forEach(m=>{m.classList.remove('open');m.setAttribute('aria-hidden','true');});}
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(b=>b.classList.remove('active'));button.classList.add('active');renderProducts(button.dataset.filter);}));
document.querySelectorAll('.category-card').forEach(button=>button.addEventListener('click',()=>{const filter=button.dataset.category;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));renderProducts(filter);document.querySelector('#catalogo').scrollIntoView({behavior:'smooth'});}));
document.querySelector('#clear-filter').addEventListener('click',e=>{e.preventDefault();document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter==='Todos'));renderProducts();});
grid.addEventListener('click',e=>{const card=e.target.closest('.product-card');if(!card)return;const p=products.find(item=>item.id==card.dataset.id);if(!p)return;document.querySelector('#detail-name').textContent=p.name;document.querySelector('#detail-category').textContent=p.category;document.querySelector('#detail-description').textContent=p.description;document.querySelector('#detail-price').textContent=`${money(p.price)} · ${cup(p.price)}`;document.querySelector('.detail-image').style.backgroundImage=p.image?`url("${p.image}")`:'';showModal('product-modal');});
document.querySelectorAll('.modal-close').forEach(b=>b.addEventListener('click',closeModals));
document.querySelectorAll('.modal-backdrop').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)closeModals();}));
document.querySelector('.add-to-bag').addEventListener('click',()=>{cartCount++;document.querySelector('.bag-count').textContent=cartCount;closeModals();toast('Añadido a tu bolsa.');});
document.querySelector('#admin-open').addEventListener('click',()=>{document.querySelector('#exchange-rate').value=rate;renderAdmin();showModal('admin-modal');});
function renderAdmin(){document.querySelector('#admin-products').innerHTML=products.map(p=>`<div class="admin-product"><span>${escapeHTML(p.name)} · ${money(p.price)}</span><button data-delete="${p.id}">Eliminar</button></div>`).join('')||'<p>No hay productos.</p>';}
document.querySelector('#admin-products').addEventListener('click',e=>{const id=e.target.dataset.delete;if(!id)return;products=products.filter(p=>p.id!=id);saveProducts();renderAdmin();renderProducts(document.querySelector('.filter.active')?.dataset.filter||'Todos');});
document.querySelector('#product-form').addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget);products.unshift({id:Date.now(),name:data.get('name').trim(),category:data.get('category'),price:Number(data.get('price')),tag:data.get('tag').trim(),description:data.get('description').trim()||'Un esencial pensado para acompañar tu ritual de cuidado.',image:''});saveProducts();renderProducts();renderAdmin();e.currentTarget.reset();toast('Producto agregado.');});
document.querySelector('#save-rate').addEventListener('click',()=>{const next=Number(document.querySelector('#exchange-rate').value);if(!next||next<1){toast('Introduce una tasa válida.');return;}rate=next;localStorage.setItem('marea-rate',String(rate));renderProducts(document.querySelector('.filter.active')?.dataset.filter||'Todos');toast('Tasa de cambio actualizada.');});
document.querySelector('.menu-toggle')?.addEventListener('click',()=>document.querySelector('.main-nav')?.classList.toggle('open'));
document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>document.querySelector('.main-nav').classList.remove('open')));
document.querySelector('.search-toggle')?.addEventListener('click',()=>{const term=prompt('¿Qué producto estás buscando?');if(!term)return;const match=products.find(p=>p.name.toLowerCase().includes(term.toLowerCase()));if(match){document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter==='Todos'));renderProducts();grid.querySelector(`[data-id="${match.id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});}else toast('No encontramos ese producto.');});
document.querySelector('.bag-toggle')?.addEventListener('click',()=>toast(cartCount?`Tienes ${cartCount} producto(s) en tu bolsa.`:'Tu bolsa está vacía por ahora.'));
document.querySelector('#newsletter-form').addEventListener('submit',e=>{e.preventDefault();toast('¡Gracias por acercarte a Marea Azul!');e.currentTarget.reset();});
renderProducts();
