const SETTINGS_KEY='marea-site-settings';
const supabase=window.mareaSupabase;
const siteBase=document.body?.dataset.siteBase||'/';
const siteAsset=source=>/^(https?:|data:)/i.test(String(source))?source:String(source).startsWith('/')?`${siteBase}${String(source).replace(/^\/+/, '')}`:source;
const defaultIntroImages=[
  'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=85',
  'https://images.unsplash.com/photo-1600612253971-422e7f7faeb6?auto=format&fit=crop&w=700&q=85'
];
const HOME_TEXT_DEFAULTS={heroSubtitle:'El cuidado que florece cuando te eliges.',introHeadingLine1:'Nacimos para celebrar',introHeadingLine2:'el arte de cuidarte.'};
function parseHomeTexts(value){
  const fallback={...HOME_TEXT_DEFAULTS,introText:typeof value==='string'?value:''};
  if(typeof value!=='string'||!value.trim().startsWith('{'))return fallback;
  try{
    const parsed=JSON.parse(value);
    return {
      introText:typeof parsed.introText==='string'?parsed.introText:'',
      heroSubtitle:typeof parsed.heroSubtitle==='string'?parsed.heroSubtitle:HOME_TEXT_DEFAULTS.heroSubtitle,
      introHeadingLine1:typeof parsed.introHeadingLine1==='string'?parsed.introHeadingLine1:HOME_TEXT_DEFAULTS.introHeadingLine1,
      introHeadingLine2:typeof parsed.introHeadingLine2==='string'?parsed.introHeadingLine2:HOME_TEXT_DEFAULTS.introHeadingLine2
    };
  }catch{return fallback}
}
let categories=['Skincare','Bodycare','Haircare','Makeup','VS PINK',"Victoria's Secret",'Bath & Body Works','Clothing','Bags & Shoes','Accessories','Home','Change'];
let categoryRows=[];
let subcategories=[];
let subcategoryLoadError='';
function readJSON(key,fallback){try{const value=localStorage.getItem(key);return value===null?fallback:JSON.parse(value)}catch{return fallback}}
let products=[];
let productsLoadState='loading';
let offerProducts=[];
let offers=[];
let offerLoadState='loading';
let settings=readJSON(SETTINGS_KEY,{});
if(localStorage.getItem(SETTINGS_KEY)===null)localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));
const $=(selector,root=document)=>root.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function showFetchError(context,error,fallback){if(window.mareaReportAppError)window.mareaReportAppError(context,error,fallback);else console.error(context,error)}
function clearFetchError(context){window.mareaClearAppError?.(context)}
function notify(message){const toast=$('#admin-toast');toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2400)}
function imageURL(image){return image||''}
function normalizeProduct(product){return{...product,price:Number(product.price),sale_price:product.sale_price===null?null:Number(product.sale_price),subcategory:product.subcategory||'',sizes:Array.isArray(product.sizes)?product.sizes:[]}}
async function loadProducts(){
  try{
    if(!supabase)throw new Error('No hay conexión con Supabase.');
    const {data,error}=await supabase.from('products').select('id,name,category,subcategory,description,price,sale_price,image,tag,sizes,is_active,created_at').eq('is_active',true).order('created_at',{ascending:false});
    if(error)throw error;
    products=(data||[]).map(normalizeProduct);productsLoadState='ready';clearFetchError('Productos del panel');renderGroups();
  }catch(error){
    products=[];productsLoadState='error';showFetchError('Productos del panel',error,'No se pudo cargar el catálogo de Supabase.');renderGroups();
  }
}
function renderGroups(){
  if(productsLoadState==='loading'){$('#product-groups').textContent='Cargando productos desde Supabase…';return}
  if(productsLoadState==='error'){$('#product-groups').textContent='No se pudieron cargar los productos. Revisa el aviso de error.';return}
  if(!categories.length){$('#product-groups').textContent='No hay categorías activas disponibles.';return}
  $('#product-groups').innerHTML=categories.map(category=>{
    const items=products.filter(product=>product.category===category);
    return `<section class="product-group"><button class="product-group-toggle" type="button" aria-expanded="false"><span class="product-group-title">${esc(category)}</span><span class="product-group-count">${items.length} ${items.length===1?'producto':'productos'}</span><span class="product-group-caret" aria-hidden="true"></span></button><button class="product-group-add" type="button" data-add-category="${esc(category)}" aria-label="Agregar producto a ${esc(category)}" title="Agregar producto a ${esc(category)}">＋</button><div class="product-group-content" inert><div class="product-group-inner">${items.length?items.map(product=>`<article class="admin-product-row"><img src="${esc(imageURL(product.image))}" alt="" onerror="this.style.visibility='hidden'"><div><strong>${esc(product.name)}</strong><small>${esc(product.subcategory||'Sin subcategoría')} · $${Number(product.price).toFixed(2)} USD</small></div><div class="row-actions"><button type="button" data-edit-product="${esc(product.id)}">Editar</button><button type="button" class="delete-action" data-delete-product="${esc(product.id)}">Eliminar</button></div></article>`).join(''):'<p class="admin-empty">Aún no hay productos en esta categoría.</p>'}</div></div></section>`;
  }).join('');
}
function renderProductCategories(selected=''){
  const select=$('#product-form select[name="category"]');
  select.innerHTML=categories.map(category=>`<option value="${esc(category)}">${esc(category)}</option>`).join('');
  const category=selected||categories[0]||'';
  if(category)select.value=category;
  renderProductSubcategories(category);
}
function renderProductSubcategories(categoryName,selected=''){
  const select=$('#product-form select[name="subcategory"]');
  const category=categoryRows.find(item=>item.name===categoryName);
  const options=category?subcategories.filter(item=>item.category_id===category.id):[];
  const hasSelected=options.some(item=>item.name===selected);
  select.innerHTML='<option value="">Sin subcategoría</option>'+
    (selected&&!hasSelected?`<option value="${esc(selected)}">${esc(selected)} (actual)</option>`:'')+
    options.map(item=>`<option value="${esc(item.name)}">${esc(item.name)}</option>`).join('');
  select.value=selected||'';
  $('#product-subcategory-hint').textContent=options.length
    ?'Selecciona una subcategoría de esta categoría.'
    :category?'Esta categoría aún no tiene subcategorías. Puedes dejarlo sin subcategoría o crear una en la sección Subcategorías.'
      :'Las subcategorías disponibles aparecerán al conectar con Supabase.';
}
function renderOfferChoices(selected=''){
  if(offerLoadState==='loading'){$('#offer-product').innerHTML='<option value="">Cargando productos…</option>';return}
  if(offerLoadState==='error'){$('#offer-product').innerHTML='<option value="">No se pudieron cargar los productos</option>';return}
  $('#offer-product').innerHTML='<option value="">Selecciona un producto</option>'+offerProducts.map(product=>`<option value="${esc(product.id)}" ${product.id===selected?'selected':''}>${esc(product.name)} · ${esc(product.category)} · $${Number(product.price).toFixed(2)}${product.sale_price!==null?' · En oferta':''}</option>`).join('');
  updateDiscountPreview();
}
function renderOffers(){
  if(offerLoadState==='loading'){$('#admin-offers-list').textContent='Cargando ofertas guardadas…';return}
  if(offerLoadState==='error'){$('#admin-offers-list').textContent='No se pudieron cargar las ofertas. Revisa el aviso de error.';return}
  const active=offers.map(offer=>({...offer,product:offerProducts.find(product=>product.id===offer.productId)})).filter(offer=>offer.product);
  $('#admin-offers-list').innerHTML=active.length?active.map(offer=>{const percent=Math.round((1-Number(offer.salePrice)/Number(offer.product.price))*100);return `<article class="admin-offer-row"><img src="${esc(offer.product.image||'')}" alt="" onerror="this.style.visibility='hidden'"><div><strong>${esc(offer.product.name)}</strong><small>${esc(offer.product.category)} · $${Number(offer.product.price).toFixed(2)} → $${Number(offer.salePrice).toFixed(2)} USD · −${percent}%</small></div><span class="admin-sale-percent">−${percent}%</span><button type="button" class="delete-action" data-delete-offer="${esc(offer.productId)}">Quitar</button></article>`}).join(''):'<p class="admin-empty">Todavía no hay ofertas publicadas.</p>';
}
function updateDiscountPreview(){
  const product=offerProducts.find(item=>item.id===$('#offer-product').value);
  const price=Number($('#sale-price').value);
  if(!product||!price){$('#discount-preview').textContent='El descuento aparecerá aquí';return}
  if(price>=Number(product.price)){$('#discount-preview').textContent='El precio de oferta debe ser menor al precio normal.';return}
  $('#discount-preview').textContent=`Descuento: ${Math.round((1-price/Number(product.price))*100)}%`;
}

async function loadOfferProducts(){
  try{
    if(!supabase)throw new Error('No hay conexión con Supabase.');
    const {data,error}=await supabase.from('products').select('id,name,category,price,sale_price,image,is_active').eq('is_active',true).order('category').order('name');
    if(error)throw error;
    offerProducts=(data||[]).map(product=>({...product,price:Number(product.price),sale_price:product.sale_price===null?null:Number(product.sale_price)}));
    offers=offerProducts.filter(product=>product.sale_price!==null).map(product=>({productId:product.id,salePrice:product.sale_price}));
    offerLoadState='ready';clearFetchError('Ofertas del panel');renderOfferChoices();renderOffers();
  }catch(error){
    offerProducts=[];offers=[];offerLoadState='error';
    showFetchError('Ofertas del panel',error,'No se pudo cargar el catálogo de Supabase.');
    renderOfferChoices();renderOffers();
  }
}
function closeProductModal(){const modal=$('#product-modal');modal.hidden=true;document.body.classList.remove('modal-open')}
function resetProductForm(){const form=$('#product-form');form.reset();form.elements.id.value='';$('#product-form-title').textContent='Nuevo producto';renderProductCategories(categories[0]||'');closeProductModal()}
function openProductForm(product=null,selectedCategory=categories[0]){
  const form=$('#product-form');form.reset();renderProductCategories(product?.category||selectedCategory);form.elements.id.value=product?.id||'';
  form.elements.name.value=product?.name||'';form.elements.price.value=product?.price??'';form.elements.description.value=product?.description||'';
  if(product)form.elements.category.value=product.category;
  renderProductSubcategories(form.elements.category.value,product?.subcategory||'');
  $('#product-form-title').textContent=product?'Editar producto':'Nuevo producto';
  $('#product-modal').hidden=false;document.body.classList.add('modal-open');form.elements.name.focus();
}
function optimizeImage(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file?.type))return Promise.reject(new Error('Usa una imagen JPG, PNG o WebP.'));
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(reader.error||new Error('No se pudo leer el archivo de imagen.'));
    reader.onload=()=>{
      const originalDataURL=String(reader.result||'');
      const image=new Image();
      image.onerror=()=>reject(new Error('El archivo no es una imagen compatible.'));
      image.onload=async()=>{
        try{
          const maxSide=1440;const maxBytes=450*1024;const scale=Math.min(1,maxSide/Math.max(image.width,image.height));
          let width=Math.max(1,Math.round(image.width*scale));let height=Math.max(1,Math.round(image.height*scale));
          const canvas=document.createElement('canvas');const context=canvas.getContext('2d');
          if(!context)throw new Error('El navegador no pudo procesar la imagen.');
          let blob=null;
          for(let resizePass=0;resizePass<4;resizePass++){
            canvas.width=width;canvas.height=height;context.clearRect(0,0,width,height);context.drawImage(image,0,0,width,height);
            for(const quality of [.82,.72,.62,.52]){
              blob=await new Promise((resolveBlob,rejectBlob)=>canvas.toBlob(result=>result?resolveBlob(result):rejectBlob(new Error('No se pudo comprimir la imagen.')),'image/jpeg',quality));
              if(blob.size<=maxBytes||quality===.52)break;
            }
            if(blob.size<=maxBytes||resizePass===3)break;
            width=Math.max(1,Math.round(width*.82));height=Math.max(1,Math.round(height*.82));
          }
          if(file.size<=maxBytes&&blob.size>=file.size){resolve({dataURL:originalDataURL,originalSize:file.size,compressedSize:file.size});return}
          const compressedReader=new FileReader();
          compressedReader.onerror=()=>reject(compressedReader.error||new Error('No se pudo preparar la imagen comprimida.'));
          compressedReader.onload=()=>resolve({dataURL:String(compressedReader.result||''),originalSize:file.size,compressedSize:blob.size});
          compressedReader.readAsDataURL(blob);
        }catch(error){reject(error)}
      };
      image.src=originalDataURL;
    };
    reader.readAsDataURL(file);
  });
}
function formatBytes(bytes){return bytes<1024?`${bytes} B`:`${(bytes/1024).toFixed(0)} KB`}
function compressionSummary(images){const compressed=images.filter(image=>image&&image.compressedSize<image.originalSize);return compressed.length?` · Imagen${compressed.length>1?'es':''} comprimida${compressed.length>1?'s':''}: ${compressed.map(image=>`${formatBytes(image.originalSize)} → ${formatBytes(image.compressedSize)}`).join(', ')}`:''}
function setTab(panelID){
  document.querySelectorAll('.admin-nav-item').forEach(button=>button.classList.toggle('active',button.dataset.panel===panelID));
  document.querySelectorAll('.admin-panel-section').forEach(panel=>panel.classList.toggle('active',panel.id===panelID));
  $('#panel-heading').textContent=panelID==='products-panel'?'Productos':panelID==='offers-panel'?'Ofertas':panelID==='subcategories-panel'?'Subcategorías':'Apariencia';
}
function setImagePreview(elementID,source,fallback){$(elementID).src=siteAsset(source||fallback)}
function refreshAppearance(){
  const form=$('#appearance-form');
  form.elements.heroPrefix.value=settings.heroPrefix??'El placer de';
  form.elements.heroHighlight.value=settings.heroHighlight??'elegirte';
  form.elements.heroSuffix.value=settings.heroSuffix??'todos los días.';
  form.elements.heroSubtitle.value=settings.heroSubtitle??HOME_TEXT_DEFAULTS.heroSubtitle;
  form.elements.introHeadingLine1.value=settings.introHeadingLine1??HOME_TEXT_DEFAULTS.introHeadingLine1;
  form.elements.introHeadingLine2.value=settings.introHeadingLine2??HOME_TEXT_DEFAULTS.introHeadingLine2;
  form.elements.introText.value=settings.introText??'';
  form.elements.exchangeRate.value=Number(settings.exchangeRate)||320;
  const heroImages=Array.isArray(settings.heroImages)?settings.heroImages.filter(Boolean):settings.heroImage?[settings.heroImage]:[];
  for(let index=0;index<3;index++){
    const preview=$(`#hero-preview-${index+1}`);const empty=$(`#hero-empty-${index+1}`);
    const image=heroImages[index]||(index===0?'/media/modelo.PNG':'');
    preview.src=image?siteAsset(image):'';preview.hidden=!image;empty.hidden=Boolean(image);
    form.elements[`removeHeroImage${index+1}`].checked=false;
    form.elements[`heroImage${index+1}`].value='';
  }
  setImagePreview('#hero-preview',heroImages[0]||'/media/modelo.PNG');
  const introImages=Array.isArray(settings.introImages)?settings.introImages:defaultIntroImages;
  for(let index=0;index<2;index++){
    const preview=$(`#intro-preview-${index+1}`);const empty=$(`#intro-empty-${index+1}`);
    const image=introImages[index]||'';
    preview.src=image?siteAsset(image):'';preview.hidden=!image;empty.hidden=Boolean(image);
    form.elements[`removeIntroImage${index+1}`].checked=false;
    form.elements[`introImage${index+1}`].value='';
  }
  setImagePreview('#category-preview',settings.categoryImage,'/media/img/categorias_fondo.avif');
}

async function loadAppearance(){
  try{
    if(!supabase)throw new Error('No hay conexión con Supabase.');
    const {data,error}=await supabase.from('site_settings').select('hero_prefix,hero_highlight,hero_suffix,intro_text,exchange_rate,hero_image_urls,hero_image_url,intro_image_urls,category_image_url').eq('id',1).maybeSingle();
    if(error)throw error;
    if(!data)throw new Error('No se encontró la configuración guardada.');
    const heroImages=(data.hero_image_urls||[]).filter(Boolean);if(!heroImages.length&&data.hero_image_url)heroImages.push(data.hero_image_url);
    const homeTexts=parseHomeTexts(data.intro_text);
    settings={heroPrefix:data.hero_prefix,heroHighlight:data.hero_highlight,heroSuffix:data.hero_suffix,heroSubtitle:homeTexts.heroSubtitle,introHeadingLine1:homeTexts.introHeadingLine1,introHeadingLine2:homeTexts.introHeadingLine2,introText:homeTexts.introText,exchangeRate:Number(data.exchange_rate),heroImages,heroImage:heroImages[0]||'',introImages:(data.intro_image_urls||[]).filter(Boolean),categoryImage:data.category_image_url||''};
    localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));
    localStorage.setItem('marea-rate',String(settings.exchangeRate));
    refreshAppearance();clearFetchError('Apariencia del panel');
  }catch(error){showFetchError('Apariencia del panel',error,'Se muestran los últimos datos locales o los valores predeterminados.')}
}

async function uploadAppearanceImage(dataURL,slot){
  const blob=await fetch(dataURL).then(response=>response.blob());
  const extension=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg';
  const path=`appearance/${slot}-${crypto.randomUUID()}.${extension}`;
  const {data,error}=await supabase.storage.from('site-appearance').upload(path,blob,{contentType:blob.type||'image/jpeg',cacheControl:'31536000'});
  if(error)throw error;
  return supabase.storage.from('site-appearance').getPublicUrl(data.path).data.publicUrl;
}

function renderSubcategoryCategoryOptions(selectedId=''){
  $('#subcategory-category').innerHTML=categoryRows.map(category=>`<option value="${esc(category.id)}" ${category.id===selectedId?'selected':''}>${esc(category.name)}</option>`).join('');
}

function renderSubcategoryList(){
  const list=$('#subcategory-admin-list');
  if(subcategoryLoadError){list.textContent='No se pudieron cargar las subcategorías. Revisa el aviso de error e inténtalo de nuevo.';return}
  if(!categoryRows.length){list.textContent='No hay categorías disponibles para administrar subcategorías.';return}
  const categoryId=$('#subcategory-category').value;
  const items=subcategories.filter(item=>item.category_id===categoryId);
  list.innerHTML=items.length?items.map(item=>`<article class="subcategory-admin-card"><img src="${esc(item.image_url)}" alt=""><div><strong>${esc(item.name)}</strong><small>${esc(categoryRows.find(category=>category.id===item.category_id)?.name||'')}</small></div><div class="subcategory-admin-actions"><button type="button" data-edit-subcategory="${esc(item.id)}">Editar</button><button type="button" class="delete-action" data-delete-subcategory="${esc(item.id)}">Eliminar</button></div></article>`).join(''):'<p class="admin-empty">Todavía no hay subcategorías en esta categoría.</p>';
}

function openSubcategoryForm(item=null){
  const form=$('#subcategory-form');
  const categoryId=item?.category_id||$('#subcategory-category').value;
  $('#subcategory-category').value=categoryId;
  form.elements.id.value=item?.id||'';
  form.elements.categoryId.value=categoryId;
  form.elements.name.value=item?.name||'';
  form.elements.image.required=!item;
  form.elements.image.value='';
  $('#subcategory-form-title').textContent=item?'Editar subcategoría':'Nueva subcategoría';
  const preview=$('#subcategory-image-preview');
  preview.hidden=!item?.image_url;
  if(item?.image_url)preview.src=item.image_url;
  form.hidden=false;
  form.elements.name.focus();
}

function closeSubcategoryForm(){
  const form=$('#subcategory-form');form.reset();form.elements.id.value='';form.elements.categoryId.value='';form.elements.image.required=true;form.hidden=true;
  const preview=$('#subcategory-image-preview');preview.hidden=true;preview.removeAttribute('src');
}

async function uploadSubcategoryImage(dataURL){
  const blob=await fetch(dataURL).then(response=>response.blob());
  const extension=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg';
  const path=`subcategories/${crypto.randomUUID()}.${extension}`;
  const {data,error}=await supabase.storage.from('site-appearance').upload(path,blob,{contentType:blob.type||'image/jpeg',cacheControl:'31536000'});
  if(error)throw error;
  return supabase.storage.from('site-appearance').getPublicUrl(data.path).data.publicUrl;
}

async function uploadProductImage(dataURL){
  const blob=await fetch(dataURL).then(response=>response.blob());
  const extension=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg';
  const path=`products/${crypto.randomUUID()}.${extension}`;
  const {data,error}=await supabase.storage.from('site-appearance').upload(path,blob,{contentType:blob.type||'image/jpeg',cacheControl:'31536000'});
  if(error)throw error;
  return supabase.storage.from('site-appearance').getPublicUrl(data.path).data.publicUrl;
}

async function loadCategoriesAndSubcategories(){
  if(!supabase){
    subcategoryLoadError='No hay conexión con Supabase.';
    showFetchError('Categorías del panel','No hay conexión con Supabase.','Se muestran las categorías locales, pero no se pueden administrar subcategorías.');
    renderProductCategories();renderGroups();renderOfferChoices();renderOffers();renderSubcategoryList();
    $('#subcategory-category').disabled=true;$('#new-subcategory-button').disabled=true;return;
  }

  const {data:loadedCategories,error:categoryError}=await supabase.from('categories').select('id,name,sort_order').eq('is_active',true).order('sort_order');
  if(categoryError){
    subcategoryLoadError='No se pudieron cargar las categorías.';
    showFetchError('Categorías del panel',categoryError,'Se muestran las categorías locales.');
    renderProductCategories();renderGroups();renderOfferChoices();renderOffers();renderSubcategoryCategoryOptions();renderSubcategoryList();
    $('#subcategory-category').disabled=true;$('#new-subcategory-button').disabled=true;return;
  }
  clearFetchError('Categorías del panel');
  categoryRows=loadedCategories||[];categories=categoryRows.map(category=>category.name);
  renderProductCategories();renderSubcategoryCategoryOptions(categoryRows[0]?.id||'');
  $('#subcategory-category').disabled=categoryRows.length===0;$('#new-subcategory-button').disabled=categoryRows.length===0;
  if(!categoryRows.length){
    subcategoryLoadError='No hay categorías activas en Supabase.';
    showFetchError('Categorías del panel','No hay categorías activas en Supabase.');
    renderGroups();renderOfferChoices();renderOffers();renderSubcategoryList();return;
  }
  renderGroups();renderOfferChoices();renderOffers();

  const {data:loadedSubcategories,error:subcategoryError}=await supabase.from('subcategories').select('id,category_id,name,image_url,created_at').order('created_at').order('name');
  if(subcategoryError){
    subcategoryLoadError='No se pudieron cargar las subcategorías.';subcategories=[];
    showFetchError('Subcategorías del panel',subcategoryError,'No se pudo mostrar la lista guardada.');
    renderProductCategories();renderSubcategoryList();return;
  }
  clearFetchError('Subcategorías del panel');subcategoryLoadError='';
  subcategories=loadedSubcategories||[];renderProductCategories();renderSubcategoryList();
}

document.querySelectorAll('.admin-nav-item').forEach(button=>button.addEventListener('click',()=>setTab(button.dataset.panel)));
$('#new-product-button').addEventListener('click',()=>openProductForm());
$('#product-form select[name="category"]').addEventListener('change',event=>renderProductSubcategories(event.currentTarget.value));
$('#cancel-product').addEventListener('click',resetProductForm);
$('#product-modal').addEventListener('click',event=>{if(event.target.id==='product-modal')resetProductForm()});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('#product-modal').hidden)resetProductForm()});
$('#product-groups').addEventListener('click',async event=>{
  const add=event.target.closest('[data-add-category]');
  if(add){openProductForm(null,add.dataset.addCategory);return}
  const toggle=event.target.closest('.product-group-toggle');
  if(toggle){
    const group=toggle.closest('.product-group');const content=group.querySelector('.product-group-content');const open=group.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded',String(open));content.inert=!open;return;
  }
  const edit=event.target.closest('[data-edit-product]');const remove=event.target.closest('[data-delete-product]');
  if(edit){openProductForm(products.find(product=>product.id===edit.dataset.editProduct));return}
  if(remove){
    const product=products.find(item=>item.id===remove.dataset.deleteProduct);if(!product)return;
    remove.disabled=true;
    try{
      const {error}=await supabase.from('products').delete().eq('id',product.id);
      if(error)throw error;
      products=products.filter(item=>item.id!==product.id);renderGroups();
      clearFetchError('Guardar producto');clearFetchError('Eliminar producto');
      notify('Producto eliminado de Supabase.');void loadOfferProducts();
    }catch(error){
      showFetchError('Eliminar producto',error,'No se eliminó el producto. Revisa la conexión y los permisos.');
      notify('No se pudo eliminar el producto.');remove.disabled=false;
    }
  }
});
$('#product-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const id=data.get('id');const existing=products.find(product=>product.id===id);const file=form.elements.image.files[0];
  const submit=form.querySelector('button[type="submit"]');const submitLabel=submit.textContent;
  submit.disabled=true;submit.textContent='GUARDANDO…';
  try{
    if(!supabase)throw new Error('No hay conexión con Supabase.');
    const optimizedImage=file?await optimizeImage(file):null;
    const image=optimizedImage?await uploadProductImage(optimizedImage.dataURL):existing?.image||'';
    const sizesField=form.elements.namedItem('sizes');
    const sizes=sizesField?String(data.get('sizes')||'').split(',').map(size=>size.trim()).filter(Boolean):existing?.sizes||[];
    const values={name:String(data.get('name')).trim(),category:String(data.get('category')),subcategory:String(data.get('subcategory')||'')||null,price:Number(data.get('price')),description:String(data.get('description')||'').trim(),image,tag:existing?.tag||'',sizes,is_active:true};
    const response=existing
      ?await supabase.from('products').update({...values,updated_at:new Date().toISOString()}).eq('id',existing.id).select('id,name,category,subcategory,description,price,sale_price,image,tag,sizes,is_active,created_at').single()
      :await supabase.from('products').insert(values).select('id,name,category,subcategory,description,price,sale_price,image,tag,sizes,is_active,created_at').single();
    if(response.error)throw response.error;
    const saved=normalizeProduct(response.data);
    if(existing)products=products.map(item=>item.id===saved.id?saved:item);else products.unshift(saved);
    productsLoadState='ready';renderGroups();resetProductForm();
    clearFetchError('Guardar producto');clearFetchError('Productos del panel');
    notify((existing?'Producto actualizado en Supabase.':'Producto creado en Supabase.')+compressionSummary([optimizedImage]));
    void loadOfferProducts();
  }catch(error){
    showFetchError('Guardar producto',error,'No se guardaron los cambios. Revisa la conexión, los permisos y la imagen.');
    notify(error.code==='23505'?'Ya existe un producto con esos datos.':'No se pudo guardar el producto.');
  }finally{submit.disabled=false;submit.textContent=submitLabel}
});
$('#offer-product').addEventListener('change',updateDiscountPreview);$('#sale-price').addEventListener('input',updateDiscountPreview);
$('#offer-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;const product=offerProducts.find(item=>item.id===$('#offer-product').value);const salePrice=Number($('#sale-price').value);
  if(!product||salePrice<=0||salePrice>=Number(product.price)){notify('El precio rebajado debe ser mayor que cero y menor al precio normal.');return}
  const submit=form.querySelector('button[type="submit"]');const submitLabel=submit.textContent;
  submit.disabled=true;submit.textContent='PUBLICANDO…';
  try{
    const {data,error}=await supabase.from('products').update({sale_price:salePrice}).eq('id',product.id).select('id,name,category,price,sale_price,image,is_active').single();
    if(error)throw error;
    const saved={...data,price:Number(data.price),sale_price:Number(data.sale_price)};
    offerProducts=offerProducts.map(item=>item.id===saved.id?saved:item);
    offers=offerProducts.filter(item=>item.sale_price!==null).map(item=>({productId:item.id,salePrice:item.sale_price}));
    renderOfferChoices(saved.id);renderOffers();form.reset();updateDiscountPreview();clearFetchError('Guardar oferta');notify('Oferta publicada en Supabase.');
  }catch(error){
    showFetchError('Guardar oferta',error,'No se publicó la oferta. Comprueba los permisos y que el precio sea menor al original.');
    notify('No se pudo publicar la oferta.');
  }finally{submit.disabled=false;submit.textContent=submitLabel}
});
$('#admin-offers-list').addEventListener('click',async event=>{
  const button=event.target.closest('[data-delete-offer]');if(!button)return;
  const product=offerProducts.find(item=>item.id===button.dataset.deleteOffer);if(!product)return;
  button.disabled=true;
  try{
    const {data,error}=await supabase.from('products').update({sale_price:null}).eq('id',product.id).select('id,name,category,price,sale_price,image,is_active').single();
    if(error)throw error;
    const saved={...data,price:Number(data.price),sale_price:null};
    offerProducts=offerProducts.map(item=>item.id===saved.id?saved:item);
    offers=offers.filter(offer=>offer.productId!==saved.id);
    renderOfferChoices();renderOffers();clearFetchError('Quitar oferta');notify('Oferta eliminada de Supabase.');
  }catch(error){showFetchError('Quitar oferta',error,'No se pudo quitar la oferta guardada.');notify('No se pudo quitar la oferta.');button.disabled=false}
});
$('#appearance-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;
  const submit=form.querySelector('button[type="submit"]');const submitLabel=submit.textContent;
  submit.disabled=true;submit.textContent='GUARDANDO…';
  try{
    const exchangeRate=Number(form.elements.exchangeRate.value);
    if(!exchangeRate||exchangeRate<=0){notify('Introduce una tasa de cambio válida.');return}
    const savedHeroImages=Array.isArray(settings.heroImages)?settings.heroImages:(settings.heroImage?[settings.heroImage]:[]);
    const savedIntroImages=Array.isArray(settings.introImages)?settings.introImages:defaultIntroImages;
    const heroImages=[];const introImages=[];let categoryImage=settings.categoryImage||'';
    const compressedImages=[];
    for(let index=0;index<3;index++){
      const file=form.elements[`heroImage${index+1}`].files[0];
      if(form.elements[`removeHeroImage${index+1}`].checked)continue;
      let image=savedHeroImages[index]||'';
      if(file){const optimized=await optimizeImage(file);compressedImages.push(optimized);image=await uploadAppearanceImage(optimized.dataURL,`hero-${index+1}`)}
      if(image)heroImages.push(image);
    }
    for(let index=0;index<2;index++){
      const file=form.elements[`introImage${index+1}`].files[0];
      if(form.elements[`removeIntroImage${index+1}`].checked)continue;
      let image=savedIntroImages[index]||'';
      if(file){const optimized=await optimizeImage(file);compressedImages.push(optimized);image=await uploadAppearanceImage(optimized.dataURL,`intro-${index+1}`)}
      if(image)introImages.push(image);
    }
    if(form.elements.categoryImage.files[0]){const optimized=await optimizeImage(form.elements.categoryImage.files[0]);compressedImages.push(optimized);categoryImage=await uploadAppearanceImage(optimized.dataURL,'categories')}
    const introTextValue=form.elements.introText.value.trim();
    const introTextPayload=JSON.stringify({introText:introTextValue,heroSubtitle:form.elements.heroSubtitle.value.trim(),introHeadingLine1:form.elements.introHeadingLine1.value.trim(),introHeadingLine2:form.elements.introHeadingLine2.value.trim()});
    const values={hero_prefix:form.elements.heroPrefix.value.trim(),hero_highlight:form.elements.heroHighlight.value.trim(),hero_suffix:form.elements.heroSuffix.value.trim(),intro_text:introTextPayload,exchange_rate:exchangeRate,hero_image_urls:heroImages,hero_image_url:heroImages[0]||null,intro_image_urls:introImages,category_image_url:categoryImage||null,updated_at:new Date().toISOString()};
    const {data,error}=await supabase.from('site_settings').update(values).eq('id',1).select().single();
    if(error)throw error;
    const savedImages=(data.hero_image_urls||[]).filter(Boolean);if(!savedImages.length&&data.hero_image_url)savedImages.push(data.hero_image_url);
    const savedHomeTexts=parseHomeTexts(data.intro_text);
    settings={heroPrefix:data.hero_prefix,heroHighlight:data.hero_highlight,heroSuffix:data.hero_suffix,heroSubtitle:savedHomeTexts.heroSubtitle,introHeadingLine1:savedHomeTexts.introHeadingLine1,introHeadingLine2:savedHomeTexts.introHeadingLine2,introText:savedHomeTexts.introText,exchangeRate:Number(data.exchange_rate),heroImages:savedImages,heroImage:savedImages[0]||'',introImages:(data.intro_image_urls||[]).filter(Boolean),categoryImage:data.category_image_url||''};
    localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));localStorage.setItem('marea-rate',String(settings.exchangeRate));
    refreshAppearance();form.elements.categoryImage.value='';clearFetchError('Apariencia del panel');clearFetchError('Guardar apariencia');notify('Apariencia guardada en Supabase.'+compressionSummary(compressedImages));
  }catch(error){showFetchError('Guardar apariencia',error,'No se guardaron los cambios. Revisa la conexión y los permisos de Supabase.');notify('No se pudo guardar la apariencia.')}
  finally{submit.disabled=false;submit.textContent=submitLabel}
});

for(let slot=1;slot<=3;slot++){
  $('#appearance-form').elements[`heroImage${slot}`].addEventListener('change',event=>{
    const file=event.currentTarget.files[0];if(!file)return;
    const preview=$(`#hero-preview-${slot}`);const empty=$(`#hero-empty-${slot}`);
    preview.src=URL.createObjectURL(file);preview.hidden=false;empty.hidden=true;
    $('#appearance-form').elements[`removeHeroImage${slot}`].checked=false;
  });
  $('#appearance-form').elements[`removeHeroImage${slot}`].addEventListener('change',event=>{
    if(!event.currentTarget.checked)return;
    const preview=$(`#hero-preview-${slot}`);const empty=$(`#hero-empty-${slot}`);
    preview.hidden=true;empty.hidden=false;
  });
}
for(let slot=1;slot<=2;slot++){
  $('#appearance-form').elements[`introImage${slot}`].addEventListener('change',event=>{
    const file=event.currentTarget.files[0];if(!file)return;
    const preview=$(`#intro-preview-${slot}`);const empty=$(`#intro-empty-${slot}`);
    preview.src=URL.createObjectURL(file);preview.hidden=false;empty.hidden=true;
    $('#appearance-form').elements[`removeIntroImage${slot}`].checked=false;
  });
  $('#appearance-form').elements[`removeIntroImage${slot}`].addEventListener('change',event=>{
    if(!event.currentTarget.checked)return;
    const preview=$(`#intro-preview-${slot}`);const empty=$(`#intro-empty-${slot}`);
    preview.hidden=true;empty.hidden=false;
  });
}

$('#subcategory-category').addEventListener('change',renderSubcategoryList);
$('#new-subcategory-button').addEventListener('click',()=>openSubcategoryForm());
$('#cancel-subcategory').addEventListener('click',closeSubcategoryForm);
$('#subcategory-form').elements.image.addEventListener('change',event=>{
  const file=event.currentTarget.files[0];if(!file)return;
  const preview=$('#subcategory-image-preview');preview.src=URL.createObjectURL(file);preview.hidden=false;
});
$('#subcategory-admin-list').addEventListener('click',async event=>{
  const edit=event.target.closest('[data-edit-subcategory]');
  if(edit){openSubcategoryForm(subcategories.find(item=>item.id===edit.dataset.editSubcategory));return}
  const remove=event.target.closest('[data-delete-subcategory]');
  if(!remove)return;
  const item=subcategories.find(entry=>entry.id===remove.dataset.deleteSubcategory);
  if(!item||!confirm(`¿Eliminar la subcategoría «${item.name}»?`))return;
  remove.disabled=true;
  try{
    const {error}=await supabase.from('subcategories').delete().eq('id',item.id);
    if(error)throw error;
    subcategories=subcategories.filter(entry=>entry.id!==item.id);renderSubcategoryList();clearFetchError('Eliminar subcategoría');notify('Subcategoría eliminada.');
  }catch(error){showFetchError('Eliminar subcategoría',error,'No se eliminó el registro.');notify('No se pudo eliminar la subcategoría.');remove.disabled=false}
});
$('#subcategory-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget;const data=new FormData(form);const id=String(data.get('id')||'');
  const existing=subcategories.find(item=>item.id===id);const file=form.elements.image.files[0];
  const submit=form.querySelector('button[type="submit"]');const submitLabel=submit.textContent;
  submit.disabled=true;submit.textContent='GUARDANDO…';
  try{
    let imageURL=existing?.image_url||'';
    const optimizedImage=file?await optimizeImage(file):null;
    if(optimizedImage)imageURL=await uploadSubcategoryImage(optimizedImage.dataURL);
    if(!imageURL)throw new Error('Selecciona una foto para la subcategoría.');
    const values={category_id:String(data.get('categoryId')),name:String(data.get('name')).trim(),image_url:imageURL,updated_at:new Date().toISOString()};
    const response=existing
      ?await supabase.from('subcategories').update(values).eq('id',existing.id).select('id,category_id,name,image_url,created_at').single()
      :await supabase.from('subcategories').insert(values).select('id,category_id,name,image_url,created_at').single();
    if(response.error)throw response.error;
    if(existing)subcategories=subcategories.map(item=>item.id===existing.id?response.data:item);
    else subcategories.push(response.data);
    renderSubcategoryList();closeSubcategoryForm();clearFetchError('Guardar subcategoría');notify((existing?'Subcategoría actualizada.':'Subcategoría creada.')+compressionSummary([optimizedImage]));
  }catch(error){
    showFetchError('Guardar subcategoría',error,'No se guardó el cambio. Comprueba los permisos y la imagen.');
    notify(error.code==='23505'?'Ya existe una subcategoría con ese nombre.':'No se pudo guardar. Revisa la conexión y la foto.');
  }finally{submit.disabled=false;submit.textContent=submitLabel}
});

refreshAppearance();
void loadAppearance();
void loadProducts();
void loadOfferProducts();
void loadCategoriesAndSubcategories().catch(error=>{
  subcategoryLoadError='No se pudieron cargar las categorías y subcategorías.';
  showFetchError('Categorías y subcategorías del panel',error,'Se muestran los datos locales de respaldo cuando están disponibles.');
  renderGroups();renderOfferChoices();renderOffers();renderSubcategoryList();
});
