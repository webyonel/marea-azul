try{
  const settings=JSON.parse(localStorage.getItem('marea-site-settings')||'{}');
  const siteBase=document.body?.dataset.siteBase||'/';
  const siteAsset=source=>/^(https?:|data:)/i.test(String(source))?source:String(source).startsWith('/')?`${siteBase}${String(source).replace(/^\/+/, '')}`:source;
  const cssImage=source=>`url("${String(siteAsset(source)).replace(/["\\]/g,'\\$&')}")`;
  const heroImage=document.querySelector('.hero-image');
  const categoryList=document.querySelector('.category-list');
  const heroImages=Array.isArray(settings.heroImages)?settings.heroImages.filter(Boolean):settings.heroImage?[settings.heroImage]:[];
  if(heroImage&&heroImages.length){
    let activeImage=0;
    const showHeroImage=()=>heroImage.style.setProperty('--hero-image',cssImage(heroImages[activeImage]));
    showHeroImage();
    if(heroImages.length>1)setInterval(()=>{activeImage=(activeImage+1)%heroImages.length;showHeroImage()},2000);
  }
  if(settings.categoryImage&&categoryList)categoryList.style.setProperty('--category-bg-image',cssImage(settings.categoryImage));
  if(settings.heroPrefix!==undefined){const node=document.querySelector('#hero-slogan-prefix');if(node)node.textContent=settings.heroPrefix}
  if(settings.heroHighlight!==undefined){const node=document.querySelector('#hero-slogan-highlight');if(node)node.textContent=settings.heroHighlight}
  if(settings.heroSuffix!==undefined){const node=document.querySelector('#hero-slogan-suffix');if(node)node.textContent=settings.heroSuffix}
  if(settings.heroSubtitle!==undefined){const node=document.querySelector('#hero-subtitle');if(node)node.textContent=settings.heroSubtitle}
  if(settings.introHeadingLine1!==undefined){const node=document.querySelector('#intro-heading-line1');if(node)node.textContent=settings.introHeadingLine1}
  if(settings.introHeadingLine2!==undefined){
    const node=document.querySelector('#intro-heading-line2');
    if(node){
      const value=String(settings.introHeadingLine2).trim();
      const cut=value.lastIndexOf(' ');
      node.replaceChildren();
      if(cut>0)node.append(`${value.slice(0,cut)} `);
      const highlight=document.createElement('em');
      highlight.id='intro-heading-highlight';
      highlight.textContent=cut>0?value.slice(cut+1):value;
      node.append(highlight);
    }
  }
  if(settings.introText!==undefined){const node=document.querySelector('#intro-copy');if(node)node.textContent=settings.introText}
  if(Array.isArray(settings.introImages)){
    const visuals=document.querySelector('.home-product-visuals');
    const figures=visuals?.querySelectorAll('.home-product-shot')||[];
    figures.forEach((figure,index)=>{
      const image=settings.introImages[index];
      if(image){figure.querySelector('img').src=siteAsset(image);figure.hidden=false}
      else figure.hidden=true;
    });
    if(visuals)visuals.hidden=settings.introImages.length===0;
  }
}catch(error){console.warn('No se pudieron cargar los ajustes de Marea Azul.',error)}
