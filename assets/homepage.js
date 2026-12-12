/* Anonymous session counters. No cookies, identifiers or network requests.
   A configured analytics provider can subscribe to dv:commerce events. */
(() => {
  if (window.DVCommerceMetrics) return;
  const key = 'dv-commerce-session-v1';
  let counts = {};
  try { counts = JSON.parse(sessionStorage.getItem(key)) || {}; } catch (_) {}
  function track(event, book, placement, extra = {}) {
    if (!book?.id) return;
    const detail = { event, book: book.id, placement, ...extra };
    const counter = [event, book.id, placement].join(':');
    counts[counter] = (counts[counter] || 0) + 1;
    try { sessionStorage.setItem(key, JSON.stringify(counts)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('dv:commerce', { detail }));
  }
  window.DVCommerceMetrics = {
    track,
    snapshot: () => ({ ...counts }),
    subscribe(listener) {
      const handler = event => listener(event.detail);
      window.addEventListener('dv:commerce', handler);
      return () => window.removeEventListener('dv:commerce', handler);
    }
  };
  const one = (selector, root=document) => root.querySelector(selector);
  const all = (selector, root=document) => [...root.querySelectorAll(selector)];
  const params = new URLSearchParams(location.search);
  const menu = one('#menu'), nav = one('nav');
  function toggle(open) {
    menu.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('open',open);
    menu.textContent=open?'✕':'☰';
  }
  menu.onclick=()=>toggle(!nav.classList.contains('open'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')){toggle(false);menu.focus()}
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('header')) toggle(false);
    const link=e.target.closest('a[data-id]');
    if(link)track('amazon_click',link.dataset,link.dataset.place,{path:location.pathname});
  });
  const detail=one('.detail');
  if(detail){
    const bar=one('aside'), mobile=matchMedia('(max-width:820px)');
    track('book_view',{id:detail.dataset.bookId},'detail');
    const sync=()=>{
      bar.hidden=!mobile.matches || !!one('dialog[open],nav.open') ||
        all('.lead .buy,.finish .buy').some(el=>{
          const rect=el.getBoundingClientRect();
          return rect.top<innerHeight && rect.bottom>0;
        });
    };
    addEventListener('scroll',sync,{passive:true});
    addEventListener('resize',sync);
    addEventListener('pageshow',sync);
    for(const node of [nav,one('dialog')]) new MutationObserver(sync).observe(node,{attributes:true});
    sync();
  }
  for(const root of all('[data-carousel]')){
    const slides=all('.slide',root);
    const dialog=one('dialog',root), pan=one('.pan',root), zoom=one('[aria-label="Zoom"]',root);
    let pos=0;
    function magnify(yes){
      pan.classList.toggle('zoom',yes);
      zoom.textContent=yes?'Zoom −':'Zoom +';
      pan.scrollTop=0;pan.scrollLeft=0;
    }
    function show(delta){
      pos=(pos+slides.length+delta)%slides.length;
      slides.forEach((s,i)=>s.hidden=i!==pos);
      for(const counter of all('output',root))counter.textContent=String(pos+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
      if(dialog){
        magnify(false);
        one('img',pan).src=slides[pos].href;
        track(delta?'sample_browse':'sample_open',{id:detail.dataset.bookId},'reader',{page:pos+1});
      }else track('book_select',one('.buy',slides[pos]).dataset,'home');
    }
    for(const button of all('.controls button',root)) button.onclick=()=>show(button.getAttribute('aria-label')==='Next'?1:-1);
    root.addEventListener('keydown',e=>{
      if(pan?.classList.contains('zoom'))return;
      if(['ArrowRight','ArrowLeft'].includes(e.key)){
        e.preventDefault();
        const focus=e.target.closest('.slide');
        show(e.key==='ArrowRight'?1:-1);
        if(focus) (one('a',slides[pos])||slides[pos]).focus({preventScroll:true});
      }
    });
    let start;
    root.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
    root.addEventListener('touchend',e=>{
      if(!start||pan?.classList.contains('zoom'))return;
      const end=e.changedTouches[0], dx=end.clientX-start.clientX;
      if(Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(end.clientY-start.clientY)) show(dx<0?1:-1);
      start=null;
    });
    if(dialog){
      slides.forEach(a=>a.onclick=e=>{e.preventDefault();dialog.showModal();show(0)});
      one('[aria-label="Close"]',dialog).onclick=()=>dialog.close();
      dialog.onclose=()=>slides[pos].focus({preventScroll:true});
      zoom.onclick=()=>magnify(!pan.classList.contains('zoom'));
    }
  }
  const filters=one('#filters');
  if(filters){
    const age=one('#age'),interest=one('#interest'),query=one('#query'),out=one('output',filters);
    if(params.has('gift')&&one('#catalog'))one('#catalog').textContent='Find a gift';
    const cards=all('.card');
    function update(){
      let total=0;
      for(const c of cards){
        const {group,search,age:range}=c.dataset;
        const [low,high=17]=range.replace('+','').split('–').map(Number);
        const fits=!age.value || age.value===range || (+age.value>=low && +age.value<=high);
        c.hidden=!(fits && group.includes(interest.value) && search.includes(query.value.trim().toLowerCase()));
        if(!c.hidden)total++;
      }
      out.textContent=total?total+(total===1?' book':' books'):'No matches. Try another age or reset filters.';
    }
    filters.hidden=false;filters.oninput=update;filters.onreset=()=>requestAnimationFrame(update);
    filters.onsubmit=e=>e.preventDefault();addEventListener('pageshow',update);update();
  }
  if(params.get('joined')==='1'&&one('.prose form'))one('.prose form').replaceWith('Thank you for joining the reader list.');
})();
