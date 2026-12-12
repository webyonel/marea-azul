const revealItems=document.querySelectorAll('.hero-content > *, .hero-index, .intro > *, .home-social > *, .home-footer > *');

if('IntersectionObserver' in window){
  revealItems.forEach((item,index)=>{
    item.classList.add('scroll-reveal');
    item.style.setProperty('--reveal-delay',`${(index%5)*100}ms`);
  });

  const revealObserver=new IntersectionObserver((entries,observer)=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  },{threshold:.05,rootMargin:'0px'});

  revealItems.forEach(item=>revealObserver.observe(item));
}else{
  revealItems.forEach(item=>item.classList.add('is-visible'));
}
