// HI

const catalogs = {
  'Haircare': {
    subcategories: [
      {name:'Shampoo', image:'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=500&q=80'},
      {name:'Acondicionador', image:'https://images.unsplash.com/photo-1600612253971-422e7f7faeb6?auto=format&fit=crop&w=500&q=80'},
      {name:'Productos para rizos', image:'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?auto=format&fit=crop&w=500&q=80'}
    ],
    products: [
      {name:'Shampoo hidratante', subcategory:'Shampoo', price:16, image:'photo-1608248543803-ba4f8c70ae0b'},
      {name:'Shampoo fortalecedor', subcategory:'Shampoo', price:18, image:'photo-1600612253971-422e7f7faeb6'},
      {name:'Acondicionador nutritivo', subcategory:'Acondicionador', price:17, image:'photo-1608248543803-ba4f8c70ae0b'},
      {name:'Acondicionador reparador', subcategory:'Acondicionador', price:19, image:'photo-1600612253971-422e7f7faeb6'},
      {name:'Crema definidora de rizos', subcategory:'Productos para rizos', price:15, image:'photo-1527799820374-dcf8d9d4a388'},
      {name:'Activador de rizos', subcategory:'Productos para rizos', price:14, image:'photo-1608248543803-ba4f8c70ae0b'}
    ]
  },
  'Skincare': {
    subcategories:[{name:'Limpieza facial',image:'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=500&q=80'},{name:'Hidratación',image:'https://images.unsplash.com/photo-1600612253971-422e7f7faeb6?auto=format&fit=crop&w=500&q=80'},{name:'Mascarillas',image:'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=500&q=80'}],
    products:[{name:'Gel limpiador suave',subcategory:'Limpieza facial',price:14,image:'photo-1608248543803-ba4f8c70ae0b'},{name:'Crema hidratante',subcategory:'Hidratación',price:20,image:'photo-1600612253971-422e7f7faeb6'},{name:'Mascarilla revitalizante',subcategory:'Mascarillas',price:12,image:'photo-1601049541289-9b1b7bbbfe19'}]
  },
  'Geles': {subcategories:[{name:'Geles de baño',image:'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=500&q=80'},{name:'Geles hidratantes',image:'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=500&q=80'}],products:[{name:'Gel de baño suave',subcategory:'Geles de baño',price:11,image:'photo-1608571423902-eed4a5ad8108'},{name:'Gel hidratante',subcategory:'Geles hidratantes',price:13,image:'photo-1608248543803-ba4f8c70ae0b'}]},
  'Exfoliantes': {subcategories:[{name:'Exfoliantes corporales',image:'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=500&q=80'},{name:'Exfoliantes faciales',image:'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=500&q=80'}],products:[{name:'Exfoliante de azúcar',subcategory:'Exfoliantes corporales',price:12,image:'photo-1608571423902-eed4a5ad8108'},{name:'Exfoliante facial suave',subcategory:'Exfoliantes faciales',price:13,image:'photo-1601049541289-9b1b7bbbfe19'}]},
  'Clothing': {subcategories:[{name:'Brasieres',image:'https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&w=500&q=80'},{name:'Panties',image:'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=500&q=80'},{name:'Conjuntos',image:'https://images.unsplash.com/photo-1596783074918-c84cb06531ca?auto=format&fit=crop&w=500&q=80'}],products:[{name:'Brasier esencial',subcategory:'Brasieres',price:22,image:'photo-1596783074918-c84cb06531ca'},{name:'Panty suave',subcategory:'Panties',price:10,image:'photo-1584917865442-de89df76afd3'},{name:'Conjunto clásico',subcategory:'Conjuntos',price:29,image:'photo-1596783074918-c84cb06531ca'}]}
};
catalogs.Bodycare={subcategories:[...catalogs.Geles.subcategories,...catalogs.Exfoliantes.subcategories],products:[...catalogs.Geles.products,...catalogs.Exfoliantes.products]};
const params=new URLSearchParams(location.search);
const categoryTitle=document.querySelector('#category-title');
const requested=categoryTitle?.dataset.category?.trim()||categoryTitle?.textContent?.trim()||params.get('categoria')||'Haircare';
const siteBase=document.body?.dataset.siteBase||'/';
const sitePath=path=>`${siteBase}${String(path).replace(/^\/+/, '')}`;
const catalog=catalogs[requested]||{subcategories:[],products:[]};
const title=requested;
const storedProducts=(()=>{try{return JSON.parse(localStorage.getItem('marea-admin-products'))}catch{return null}})();
if(Array.isArray(storedProducts)){
  catalog.products=storedProducts.filter(product=>product.category===title);
  const subcategoryNames=[...new Set(catalog.products.map(product=>product.subcategory).filter(Boolean))];
  if(subcategoryNames.length)catalog.subcategories=subcategoryNames.map(name=>{const product=catalog.products.find(item=>item.subcategory===name);return{name,image:product.image||''}});
}
const databaseSubcategories=(()=>{try{return JSON.parse(localStorage.getItem('marea-category-subcategories'))}catch{return null}})();
if(Array.isArray(databaseSubcategories))catalog.subcategories=databaseSubcategories;
const productImage=image=>!image?'':/^(https?:|data:)/i.test(image)?image:`https://images.unsplash.com/${image}?auto=format&fit=crop&w=700&q=80`;
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const subcategoryList=document.querySelector('#subcategory-list');
const productsGrid=document.querySelector('#category-product-grid');
const displayTitle=categoryTitle.dataset.displayTitle||title;
categoryTitle.textContent=displayTitle;
document.title=`${displayTitle} — Marea Azul`;
let currentFilter='Todos';
function renderSubcategories(){
  subcategoryList.innerHTML=catalog.subcategories.length?catalog.subcategories.map(item=>`<button class="subcategory-card" data-subcategory="${escapeHTML(item.name)}"><span class="subcategory-photo" style="background-image:url('${escapeHTML(productImage(item.image))}')"></span><strong>${escapeHTML(item.name)}</strong></button>`).join(''):'<p class="empty-products">Aún no hay subcategorías para esta categoría.</p>';
}
function renderProducts(){
  const visible=currentFilter==='Todos'?catalog.products:catalog.products.filter(p=>p.subcategory===currentFilter);
  document.querySelector('#subcategory-title').textContent=currentFilter==='Todos'?'Todos los productos':currentFilter;
  document.querySelector('#result-count').textContent=`${visible.length} ${visible.length===1?'producto':'productos'}`;
  productsGrid.innerHTML=visible.length?visible.map(p=>`<a class="category-product" href="${sitePath('/producto/')}" data-product-index="${catalog.products.indexOf(p)}" aria-label="Ver ${escapeHTML(p.name)}"><div class="category-product-image"><img src="${escapeHTML(productImage(p.image))}" alt="${escapeHTML(p.name)}" loading="lazy"></div><p>${escapeHTML(p.subcategory||title)}</p><h3>${escapeHTML(p.name)}</h3><strong>$${Number(p.price).toFixed(2)} USD</strong></a>`).join(''):'<p class="empty-products">Pronto tendremos productos en esta subcategoría.</p>';
}
subcategoryList.addEventListener('click',event=>{const card=event.target.closest('.subcategory-card');if(!card)return;currentFilter=card.dataset.subcategory;subcategoryList.querySelectorAll('.subcategory-card').forEach(item=>item.classList.toggle('selected',item===card));renderProducts();});
productsGrid.addEventListener('click',event=>{const card=event.target.closest('[data-product-index]');if(!card)return;const product=catalog.products[Number(card.dataset.productIndex)];sessionStorage.setItem('marea-selected-product',JSON.stringify({...product,category:title}));});
renderSubcategories();renderProducts();
document.querySelector('.subcategory-section')?.setAttribute('aria-busy','false');
document.querySelector('.category-products')?.setAttribute('aria-busy','false');
