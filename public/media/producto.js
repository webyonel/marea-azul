const fallbackProduct={name:'Producto Marea Azul',category:'Cuidado personal',subcategory:'',price:0,image:'photo-1608248543803-ba4f8c70ae0b'};
const siteBase=document.body?.dataset.siteBase||'/';
const sitePath=path=>`${siteBase}${String(path).replace(/^\/+/, '')}`;
let product=fallbackProduct;
let hasSelectedProduct=false;
try{const selected=JSON.parse(sessionStorage.getItem('marea-selected-product'));if(selected){product=selected;hasSelectedProduct=true}}catch{}
if(!hasSelectedProduct)window.mareaReportAppError?.('Producto','No se encontró el producto seleccionado.','Se muestra una ficha de ejemplo. Vuelve al catálogo y selecciona un producto.');
const productName=document.querySelector('#product-name');
const productPhoto=document.querySelector('#product-photo');
const productPhotoLoading=document.querySelector('#product-photo-loading');
const productPhotoError=document.querySelector('#product-photo-error');
const productPhotoFrame=document.querySelector('#product-photo-frame');
const productInfoLoading=document.querySelector('#product-info-loading');
const productInfoContent=document.querySelector('#product-info-content');
productName.textContent=product.name;
document.title=`${product.name} — Marea Azul`;
document.querySelector('#product-category').textContent=[product.category,product.subcategory].filter(Boolean).join(' · ');
document.querySelector('#product-usd').textContent=`$${Number(product.price).toFixed(2)} USD`;
const rate=Number(localStorage.getItem('marea-rate'))||320;
document.querySelector('#product-cup').textContent=`${new Intl.NumberFormat('es-CU').format(Math.round(Number(product.price)*rate))} CUP`;
document.querySelector('#product-description').textContent=product.description||`${product.name} es parte de nuestra selección de cuidado personal, escogida para acompañarte en tus rituales y momentos de bienestar. Escríbenos para conocer más sobre sus características y disponibilidad.`;
productPhoto.alt=product.name;
const fallbackImage=`https://images.unsplash.com/${fallbackProduct.image}?auto=format&fit=crop&w=1200&q=85`;
const firstImage=product.image?(/^(https?:|data:)/i.test(product.image)?product.image:`https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=1200&q=85`):fallbackImage;
let usingFallback=firstImage===fallbackImage;
function showProductPhoto(){productPhoto.hidden=false;productPhotoLoading.hidden=true;productPhotoFrame.setAttribute('aria-busy','false')}
productPhoto.onload=showProductPhoto;
productPhoto.onerror=()=>{
  if(!usingFallback){
    window.mareaReportAppError?.('Imagen del producto',`No se pudo cargar la foto de «${product.name}».`,'Se intentará mostrar una imagen alternativa.');
    usingFallback=true;productPhoto.src=fallbackImage;return;
  }
  productPhoto.hidden=true;productPhotoLoading.hidden=true;productPhotoError.hidden=false;productPhotoFrame.setAttribute('aria-busy','false');
  window.mareaReportAppError?.('Imagen del producto',`No se pudo cargar la foto de «${product.name}».`,'La información del producto sigue disponible.');
};
productPhoto.src=firstImage;
productInfoLoading.hidden=true;productInfoContent.hidden=false;document.querySelector('.product-detail-info').setAttribute('aria-busy','false');
const back=document.querySelector('.product-back');
const categorySlug=product.category?.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
back.href=product.origin==='ofertas'?sitePath('/ofertas/'):categorySlug?sitePath(`/categoria/${categorySlug}/`):sitePath('/productos/');
if(product.category==='Clothing'){
  const picker=document.querySelector('#size-picker');
  const options=document.querySelector('#size-options');
  const sizes=product.sizes||['S','M','L','XL'];
  picker.hidden=false;
  options.innerHTML=sizes.map((size,index)=>`<button type="button" class="size-option${index===0?' selected':''}" data-size="${size}">${size}</button>`).join('');
  options.addEventListener('click',event=>{const button=event.target.closest('.size-option');if(!button)return;options.querySelectorAll('.size-option').forEach(item=>item.classList.toggle('selected',item===button));});
}
const whatsAppMessage=`Hola, quisiera saber más sobre ${product.name}${product.category==='Clothing'?' (talla '+(product.sizes?.[0]||'')+')':''}.`;
document.querySelector('#whatsapp-link').href=`https://wa.me/5352055333?text=${encodeURIComponent(whatsAppMessage)}`;
if(product.category==='Clothing'){
  document.querySelector('#size-options').addEventListener('click',event=>{const button=event.target.closest('.size-option');if(!button)return;const message=`Hola, quisiera saber más sobre ${product.name} en talla ${button.dataset.size}.`;document.querySelector('#whatsapp-link').href=`https://wa.me/5352055333?text=${encodeURIComponent(message)}`;});
}
