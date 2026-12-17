/* Anonymous session counters. No cookies, identifiers or network requests.
   A configured analytics provider can subscribe to dv:commerce events. */
(() => {
  if (window.DVCommerceMetrics) return;
  const heroPage=!!document.querySelector('.spotlight');
  const readSamples=new Set();
  const key = 'dv-commerce-session-v1';
  let counts = {};
  try { counts = JSON.parse(sessionStorage.getItem(key)) || {}; } catch (_) {}
  function track(event, book, placement, extra = {}) {
    if (!book?.id) return;
    const device = matchMedia('(max-width:820px)').matches?'mobile':'desktop';
    const detail = { event, book: book.id, placement, device, ...extra };
    if(heroPage && event==='sample_browse')readSamples.add(book.id);
    if(heroPage && event==='amazon_click')detail.after_browse=readSamples.has(book.id);
    if(heroPage && ['home','reader','preview'].includes(placement)){
      const metric=[device,book.id,event].join('|');
      counts[metric]=(counts[metric]||0)+1;
      if(detail.after_browse)counts[metric+'_after_browse']=(counts[metric+'_after_browse']||0)+1;
      // Analytics adapters may subscribe to this bounded, non-identifying payload.
      window.dataLayer=window.dataLayer||[];
      window.dataLayer.push({event:'dv_hero_'+event,book_id:book.id,device_type:device,
        placement,after_browse:!!detail.after_browse});
    }
    const counter = [event, book.id, placement].join(':');
    counts[counter] = (counts[counter] || 0) + 1;
    try { sessionStorage.setItem(key, JSON.stringify(counts)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('dv:commerce', { detail }));
  }
  window.DVCommerceMetrics = {
    track,
    snapshot: () => ({ ...counts }),
    heroReport(){
      const rows={};
      for(const [key,value] of Object.entries(counts)){
        const [device,book,event]=key.split('|');
        if(!event)continue;
        const row=rows[device+'|'+book]??={device,book,impression:0,book_select:0,sample_open:0,amazon_click:0,amazon_click_after_browse:0};
        row[event]=value;
      }
      return Object.values(rows).map(r=>({...r,clicksPer100Views:r.impression?+(100*r.amazon_click/r.impression).toFixed(2):null}));
    },
    subscribe(listener) {
      const handler = event => listener(event.detail);
      window.addEventListener('dv:commerce', handler);
      return () => window.removeEventListener('dv:commerce', handler);
    }
  };
  const one = (selector, root=document) => root.querySelector(selector);
  const all = (selector, root=document) => [...root.querySelectorAll(selector)];
  const params = new URLSearchParams(location.search);
  const finder=one('#finder');
  const menu = one('#menu'), nav = one('nav');
  function toggle(open) {
    menu.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('open',open);
    modalMenu(open);
    menu.textContent=open?'✕':'☰';
  }
  menu.onclick=()=>toggle(!nav.classList.contains('open'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')){toggle(false);menu.focus()}
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('header')&&(nav.classList.contains('open')||one('.panel:not([hidden])')))toggle(false);
    const link=e.target.closest('a[data-id]');
    if(link)track('amazon_click',link.dataset,link.dataset.place,{path:location.pathname});
  });
  const detail=one('.detail');
  if(detail){
    const bar=one('aside'), mobile=matchMedia('(max-width:820px)');
    track('book_view',{id:detail.dataset.bookId},'detail');
    const sync=()=>{
      bar.hidden=!mobile.matches || !!one('dialog[open],nav.open') ||
        one('.lead .buy').getBoundingClientRect().bottom>0 ||
        all('.finish .buy').some(el=>{
          const rect=el.getBoundingClientRect();
          return rect.top<innerHeight && rect.bottom>0;
        });
    };
    addEventListener('scroll',sync,{passive:true});
    addEventListener('resize',sync);
    addEventListener('pageshow',sync);
    for(const node of [nav,...all('dialog')]) new MutationObserver(sync).observe(node,{attributes:true});
    sync();
  }
  const books=JSON.parse(one('#library')?.textContent||'[]');
  const get=n=>books.find(b=>b.num===Number(n));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const fmt=n=>String(n).padStart(2,'0');
  const wrap=(v,n)=>(v%n+n)%n;
  const notice=one('#notice');
  let toastTimer;
  function toast(msg){
    notice.textContent=msg;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>notice.textContent='',2800);
  }
  function read(k,d){try{return JSON.parse(localStorage.getItem('dv-'+k))??d}catch{return d}}
  function write(k,x){try{localStorage.setItem('dv-'+k,JSON.stringify(x))}catch{toast('Storage unavailable. Saved for this page only.')}}
  let saved=new Set(read('saved',[]));
  function hearts(){
    all('[data-save]').forEach(btn=>{
      const active=saved.has(+btn.dataset.save);
      btn.textContent=active?'♥':'♡';
      btn.setAttribute('aria-pressed',String(active));
      btn.setAttribute('aria-label',(active?'Remove from saved':'Save book')+' '+(get(btn.dataset.save)?.title||btn.closest('.card')?.querySelector('h3')?.textContent||''));
    });
    all('.saved').forEach(el=>el.textContent='♡ Saved'+(saved.size?' ('+saved.size+')':''));
  }
  hearts();
  addEventListener('pageshow',()=>{saved=new Set(read('saved',[]));hearts()});
  document.addEventListener('click',async e=>{
    const btn=e.target.closest('[data-save]');
    if(btn){
      const id=+btn.dataset.save;
      if(saved.has(id))saved.delete(id);else saved.add(id);
      if(saved.has(id)&&!motion.matches)btn.animate?.([{scale:'1'},{scale:'1.21'},{scale:'.95'},{scale:'1'}],{duration:340});
      toast(saved.has(id)?'Saved to your list':'Removed from your list');
      write('saved',[...saved]);hearts();if(params.has('saved'))refresh();
    }
    if(e.target.closest('.share')){
      const url=one('link[rel=canonical]').href;
      try{
        if(navigator.share)await navigator.share({title:document.title,url});
        else {await navigator.clipboard.writeText(url);toast('Book link copied')}
      }catch(err){if(err.name!=='AbortError')window.prompt('Copy book link',url)}
    }
  });
  function swipe(el,move){
    let start;
    el.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
    el.addEventListener('touchend',e=>{
      if(!start||window.visualViewport?.scale>1.05)return;
      const end=e.changedTouches[0], dx=end.clientX-start.clientX;
      if(Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(end.clientY-start.clientY))move(dx<0?1:-1);
      start=null;
    });
  }
  function arrows(el,move){
    el.addEventListener('keydown',e=>{
      if(e.target.matches('input,select')||!['ArrowRight','ArrowLeft'].includes(e.key))return;
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    });
  }
  function controls(el,move){
    one('[aria-label="Previous"]',el).onclick=()=>move(-1);
    one('[aria-label="Next"]',el).onclick=()=>move(1);
  }
  const home=one('.spotlight');
  if(home){
    const slides=all('.missionSlide',home), deck=one('.deck',home), pause=one('#pause',deck);
    let index=0,playing=!motion.matches,hover=false,inView=true,timer,request=0;
    const mission=home.closest('.mission');
    let held=false,seen=false,exposure;
    const blocked=()=>held||hover||document.hidden||!inView||!!one('dialog[open],nav.open');
    const lowData=()=>navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'');
    const savedSlide=slides.findIndex(s=>s.dataset.num===history.state?.heroBook);
    if(savedSlide>=0){
      slides[0].hidden=true;
      index=savedSlide;playing=playing&&!history.state.heroPaused;
      slides[index].hidden=false;loadSlide(slides[index]);
      mission.style.setProperty('--accent',slides[index].dataset.accent);
      one('output',deck).textContent=fmt(index+1)+' / '+fmt(slides.length);
    }
    function rememberScene(){
      try{history.replaceState({...history.state,heroBook:slides[index].dataset.num,heroPaused:!playing},'')}catch{}
    }
    function registerExposure(){
      clearTimeout(exposure);
      if(!seen&&inView&&!document.hidden&&!one('dialog[open]')){
        exposure=setTimeout(()=>{
          if(!inView||document.hidden||one('dialog[open]'))return;
          seen=true;
          track('impression',get(slides[index].dataset.num),'home');
        },500);
      }
    }
    home.addEventListener('click',rememberScene,true);
    addEventListener('pagehide',()=>{clearTimeout(exposure);rememberScene()});
    addEventListener('pageshow',e=>{
      if(e.persisted){held=hover=seen=false;schedule();registerExposure()}
    });
    one('.studioReader').addEventListener('close',registerExposure);
    const pen=one('.missionCopy em svg');
    function signature(){
      if(motion.matches)return;
      pen.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:480,easing:'ease-out'});
    }
    function loadSlide(slide){
      all('img[data-src]',slide).forEach(img=>{
        if(img.dataset.srcset){img.srcset=img.dataset.srcset;delete img.dataset.srcset}
        img.src=img.dataset.src;delete img.dataset.src;
      });
    }
    function previewSlide(slide){
      const book=get(slide.dataset.num);
      if(!book||!openReader)return;
      ++request;schedule();
      openReader(book);sync();
    }
    slides.forEach(slide=>{
      const folio=one('.folio',slide),lens=one('.lens',folio);
      let high;
      folio.onpointermove=e=>{
        if(e.pointerType!=='mouse'||!matchMedia('(hover:hover) and (min-width:821px)').matches||one('.pagePiece',folio))return;
        const w=folio.clientWidth,h=folio.clientHeight;
        const x=e.offsetX,y=e.offsetY;
        if(!high){
          const src=folio.dataset.original;
          high=new Image();
          high.onload=()=>{lens.style.backgroundImage='url("'+high.src+'")'};
          if(!navigator.connection?.saveData)high.src=src;
        }
        const src=high.naturalWidth?high.src:one('img',folio).src;
        lens.style.backgroundImage='url("'+src+'")';
        lens.style.backgroundSize=(w*2.5)+'px '+(h*2.5)+'px';
        lens.style.left=x+'px';lens.style.top=y+'px';
        lens.style.backgroundPosition=(lens.clientWidth/2-x*2.5)+'px '+(lens.clientHeight/2-y*2.5)+'px';
        lens.classList.add('visible');
      };
      folio.onpointerleave=()=>lens.classList.remove('visible');
      all('.gallery,.labelrow a:first-child',slide).forEach(link=>{
        link.addEventListener('click',()=>track('book_detail',get(slide.dataset.num),'home'));
      });
      one('.inspect',slide).onclick=e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||!openReader)return;
        e.preventDefault();previewSlide(slide);
      };
    });
    let prefetch;
    const dots=slides.map((slide,k)=>{
      const el=document.createElement('button');
      el.setAttribute('aria-label',one('h2',slide).textContent);
      el.title=one('h2',slide).textContent;
      const thumb=new Image();thumb.alt='';thumb.src='/assets/minis/'+slide.dataset.num+'.webp';
      el.append(document.createElement('i'),thumb);
      el.onpointerenter=()=>loadSlide(slide);
      one('#progress',deck).append(el);
      el.onclick=()=>manual(k-index);
      return el;
    });
    deck.hidden=false;
    function sync(){
      if(!timer)return;
      if(blocked())timer.pause();
      else timer.play();
    }
    function schedule(sceneInterval=3000){
      timer?.cancel();timer=null;clearTimeout(prefetch);
      if(playing&&!lowData())prefetch=setTimeout(()=>{
        if(!blocked())loadSlide(slides[wrap(index+1,slides.length)]);
      },sceneInterval / 3);
      pause.dataset.playing=String(playing);
      pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow');
      dots.forEach((dot,k)=>{
        dot.setAttribute('aria-current',k===index?'true':'false');
        dot.firstChild.style.transform='scaleX('+(k===index&&!playing?1:0)+')';
      });
      if(!playing)return;
      timer=dots[index].firstChild.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:sceneInterval,fill:'forwards'});
      timer.onfinish=()=>show(1,true);
      sync();
    }
    function half(img,side,book){
      const piece=document.createElement('span');
      piece.className='pagePiece '+side;
      piece.style.aspectRatio=img.naturalWidth+' / '+(2*img.naturalHeight);
      piece.append(img.cloneNode());book.append(piece);return piece;
    }
    function flip(old,next,d,progress){
      const book=one('.folio',next),before=one('.folio>img',old),after=one('.folio>img',next);
      const left=d>0?'left':'right',right=d>0?'right':'left';
      const still=half(before,left,book),front=half(before,right,book),back=half(after,left,book);
      still.classList.add('fixed');
      const timing={duration:600,easing:'cubic-bezier(.42,0,.2,1)',fill:'both'};
      const frames=a=>[0,90,180].map(deg=>({transform:'rotateY('+((a-deg)*d)+'deg) skewY('+(deg===90?4*d:0)+'deg)'}));
      const face=front.animate(frames(0),timing);
      const reverse=back.animate(frames(180),timing);
      reverse.onfinish=()=>{still.remove();front.remove();back.remove()};
      const fade=still.animate([{opacity:1,offset:.71},{opacity:0}],timing);
      for(const a of [face,reverse,fade])a.currentTime=progress*timing.duration;
      const cover=one('.jacket',next),outgoing=one('.jacket',old).cloneNode(true);
      outgoing.classList.add('outgoing');cover.before(outgoing);
      outgoing.animate([{opacity:1},{opacity:0,translate:'5% -5%'}],{duration:230,fill:'forwards'}).onfinish=()=>outgoing.remove();
      cover.animate([{opacity:0,translate:'-4% 6%'},{opacity:1,translate:'0 0'}],{duration:380,delay:170,fill:'backwards'});
      const backdrop=one('.landscape',old).cloneNode(true);
      backdrop.classList.add('outgoing');one('.landscape',next).after(backdrop);
      backdrop.animate([{opacity:1},{opacity:0}],{duration:520,fill:'forwards'}).onfinish=()=>backdrop.remove();
      one('.labelrow',next).animate([{opacity:.4,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:280});
      one('.flourish',next).animate([{opacity:0,translate:'0 10%'},{opacity:1,translate:'0 0'}],{duration:410,delay:170,fill:'backwards'});
    }
    async function show(d,automatic=false,progress=0){
      const id=++request,k=wrap(index+d,slides.length),next=slides[k],old=slides[index];
      timer?.cancel();timer=null;
      if(k===index){schedule(8000);return}
      loadSlide(next);
      const images=all('.folio>img,.jacket:not(.outgoing)>img',next);
      try{await Promise.all(images.map(img=>img.decode()))}catch{
        if(id===request){resetFold();schedule();if(!automatic)toast('Unable to load this preview. Please try again.')}
        return;
      }
      if(id!==request)return;
      if(automatic&&(blocked()||!playing)){schedule();return}
      resetFold();
      one('.lens',old).classList.remove('visible');
      signature();
      const refocus=old.contains(document.activeElement);
      all('.pagePiece,.outgoing',home).forEach(n=>n.remove());
      old.hidden=true;next.hidden=false;
      mission.style.setProperty('--accent',next.dataset.accent);
      if(!motion.matches)flip(old,next,Math.sign(d),progress);
      if(refocus)one('.gallery',next).focus({preventScroll:true});
      index=k;seen=false;registerExposure();
      one('output',deck).textContent=fmt(k+1)+' / '+fmt(slides.length);
      if(!automatic)track('book_select',one('.buy',next).dataset,'home');
      schedule(automatic?3000:8000);
    }
    function manual(d,progress=0){show(d,false,progress)}
    one('[aria-label="Previous book"]',deck).onclick=()=>manual(-1);
    one('[aria-label="Next book"]',deck).onclick=()=>manual(1);
    pause.onclick=()=>{request++;resetFold();playing=!playing;hover=false;schedule()};
    arrows(home,manual);

    // Keep vertical scrolling native. Only a deliberate horizontal drag turns a leaf.
    const stage=one('.displayBooks',home);
    let touch,fold,suppressTap=0;
    function resetFold(rollback=false){
      if(!fold)return;
      const {piece,img}=fold;
      fold=null;
      const clear=()=>{piece.remove();img.style.removeProperty('clip-path');img.parentNode.style.removeProperty('background-image')};
      if(rollback&&!motion.matches){
        piece.animate([{transform:piece.style.transform},{transform:'rotateY(0deg)'}],
          {duration:185,easing:'ease-out'}).finished.then(clear,clear);
      }else clear();
    }
    stage.addEventListener('touchstart',e=>{
      suppressTap=0;held=true;sync();resetFold();
      touch=e.touches.length===1&&(!window.visualViewport||visualViewport.scale<=1.05)
        ?{x:e.touches[0].clientX,y:e.touches[0].clientY,width:stage.clientWidth,at:performance.now()}:null;
    },{passive:true});
    stage.addEventListener('touchmove',e=>{
      if(!touch)return;
      const dx=touch.x-e.touches[0].clientX,dy=touch.y-e.touches[0].clientY;
      if(Math.abs(dy)>Math.max(9,Math.abs(dx))){touch=null;resetFold(true);return}
      if(Math.abs(dx)<9||Math.abs(dx)<1.5*Math.abs(dy))return;
      touch.d=Math.sign(dx);
      const next=slides[wrap(index+touch.d,slides.length)];
      if(!lowData())loadSlide(next);
      if(motion.matches||one('.pagePiece:not(.dragLeaf)',stage))return;
      if(fold&&fold.d!==touch.d)resetFold();
      if(!fold){
        const book=one('.folio',slides[index]),img=one('img',book);
        if(!img.naturalWidth)return;
        const under=one('.folio>img',next);
        if(under.naturalWidth)book.style.backgroundImage='url("'+under.currentSrc+'")';
        const piece=half(img,dx>0?'right':'left',book);
        piece.classList.add('dragLeaf');
        img.style.clipPath=dx>0?'inset(0 50% 0 0)':'inset(0 0 0 50%)';
        fold={piece,img,d:touch.d};
      }
      touch.progress=Math.min(.44,Math.abs(dx)/touch.width*.72);
      fold.piece.style.transform='rotateY('+(-touch.d*160*touch.progress)+'deg)';
    },{passive:true});
    function release(e){
      held=e.touches.length>0;
      const drag=touch;
      touch=null;
      const dx=drag?drag.x-e.changedTouches[0].clientX:0;
      if(drag&&(drag.d||performance.now()-drag.at>450))suppressTap=performance.now()+450;
      if(e.type==='touchend'&&drag?.d===Math.sign(dx)&&Math.abs(dx)>44){
        manual(drag.d,drag.progress||0);
      }else{resetFold(true);sync()}
    }
    stage.addEventListener('click',e=>{
      if(e.detail&&performance.now()<suppressTap){e.preventDefault();e.stopImmediatePropagation()}
    },true);
    for(const type of ['touchend','touchcancel'])stage.addEventListener(type,release,{passive:true});
    for(const node of [nav,...all('dialog')]){
      new MutationObserver(()=>{sync();registerExposure()}).observe(node,{attributes:true,attributeFilter:['open','class']});
    }
    finder.addEventListener('close',()=>{hover=false;sync()});
    home.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;sync()}};
    home.onpointerleave=()=>{hover=false;sync()};
    home.onfocusin=e=>{
      if(e.target.matches(':focus-visible')&&e.target!==pause){playing=false;schedule()}
    };
    document.addEventListener('visibilitychange',()=>{sync();registerExposure()});
    if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
      inView=e.intersectionRatio>=.35;mission.classList.toggle('resting',!inView);sync();registerExposure();
    },{threshold:[0,.35]}).observe(home);
    else registerExposure();
    motion.addEventListener('change',()=>{playing=false;schedule()});
    schedule();
  }
  // The moving leaf carries the front and back of the sheet. The spine stays fixed.
  function turn(el,src,d,single=false,side=0){
    all('.turning',el).forEach(n=>n.remove());
    if(!d||motion.matches)return;
    const sheet=document.createElement('span');
    sheet.className='turning'+(d<0?' backwards':'')+(single?' whole':'');
    const page=document.createElement('span');
    page.style.backgroundImage='url("'+src+'")';
    if(single)page.style.backgroundPosition=side?'right':'left';
    if(!single){
      const back=document.createElement('i');
      back.style.backgroundImage='url("'+one('img',el).src+'")';
      page.append(back);
      const still=document.createElement('i');
      still.style.backgroundImage=page.style.backgroundImage;
      sheet.append(still);
    }
    sheet.append(page);el.append(sheet);
    sheet.onanimationend=()=>sheet.remove();
    setTimeout(()=>sheet.remove(),800);
  }
  // Zoom around the point under the reader's fingers; native scrolling pans the enlarged sheet.
  function pageZoom(view,target,button){
    let scale=1,pinch,tap,frame;
    function set(value,point){
      const sheet=target();
      if(!sheet)return;
      const rect=sheet.getBoundingClientRect(),box=view.getBoundingClientRect();
      const x=point?.x??box.left+box.width/2,y=point?.y??box.top+box.height/2;
      const px=(x-rect.left)/rect.width,py=(y-rect.top)/rect.height;
      scale=Math.min(4,Math.max(1,value));
      button.textContent=scale>1?'Zoom −':'Zoom +';
      view.classList.toggle('zoom',scale>1);
      if(scale===1){
        sheet.style.removeProperty('width');
        view.scrollTo(0,0);
      }else{
        sheet.style.width=(rect.width*scale/(+sheet.dataset.zoom||1))+'px';
        const now=sheet.getBoundingClientRect();
        view.scrollBy(now.left+now.width*px-x,now.top+now.height*py-y);
      }
      sheet.dataset.zoom=scale;
    }
    const toggle=point=>set(scale>1?1:2.2,point);
    button.onclick=()=>toggle();
    view.ondblclick=e=>{if(!e.sourceCapabilities?.firesTouchEvents)toggle({x:e.clientX,y:e.clientY})};
    const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    view.addEventListener('touchstart',e=>{
      const [a,b]=e.touches;
      if(b){pinch={initial:distance(a,b)||1,scale};tap=null}
      else{
        const time=performance.now();
        if(tap&&time-tap.time<300&&distance(tap.a,a)<28){
          e.preventDefault();toggle({x:a.clientX,y:a.clientY});tap=null;
        }else tap={time,a};
      }
    },{passive:false});
    view.addEventListener('touchmove',e=>{
      const [a,b]=e.touches;
      if(!pinch||!b){if(tap&&distance(tap.a,a)>8)tap=null;return}
      if(e.cancelable)e.preventDefault();
      const value=pinch.scale*distance(a,b)/pinch.initial;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>set(value,{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}));
    },{passive:false});
    for(const type of ['touchend','touchcancel'])view.addEventListener(type,()=>{pinch=null});
    return {reset(){cancelAnimationFrame(frame);tap=null;set(1)},normal:()=>scale===1};
  }
  function lastPage(book){
    try{
      const [src,side]=JSON.parse(sessionStorage.getItem('dv-page-'+book.id)||'[]');
      const k=book.samples.indexOf(src);
      if(k>=0)return {k,side:side===1?1:0};
    }catch{}
    return {k:0,side:0};
  }
  const dialog=one('.studioReader');
  let openReader;
  if(dialog){
    const pan=one('.pan',dialog), leaf=one('.leaf',dialog), mode=one('.mode',dialog),
      zoom=one('[aria-label=Zoom]',dialog), expand=one('.expand',dialog),
      end=one('.readerEnd',dialog),buy=one('.buy',dialog);
    let b,index=0,single=false;
    const lens=pageZoom(pan,()=>leaf,zoom);
    function render(d=0,opening=false){
      const total=b.samples.length*(single?2:1),done=index===total;
      pan.hidden=done;end.hidden=!done;mode.hidden=done||b.preview!=='Sample pages';zoom.hidden=done;
      one('[aria-label=Previous]',dialog).disabled=index===0;
      one('[aria-label=Next]',dialog).disabled=done;
      one('output',dialog).textContent=done?'End of preview':fmt(index+1)+' / '+fmt(total);
      mode.textContent=single?'Spread':'Single page';
      lens.reset();
      if(done){
        end.innerHTML='<img src="'+b.cover+'" alt=""><h2>The adventure continues.</h2><p>'+b.title+' · '+b.format+'</p>';
        end.append(buy.cloneNode(true));
        return;
      }
      const old=one('img',leaf)?.getAttribute('src'),k=single?Math.floor(index/2):index;
      leaf.className='leaf'+(single?' half':'')+(single&&index%2?' right':'');
      leaf.innerHTML='<img alt="'+b.preview+' '+(index+1)+'">';
      const image=one('img',leaf);
      image.onload=()=>{
        if(!image.isConnected)return;
        const ratio=image.naturalWidth/image.naturalHeight/(single?2:1);
        leaf.style.setProperty('--ratio',ratio);
        if(opening&&!motion.matches){
          const cover=document.createElement('span');
          cover.className='opening'+(single||b.preview!=='Sample pages'?' entire':'');
          cover.style.backgroundImage='url("'+b.cover+'")';
          leaf.append(cover);
          cover.onanimationend=()=>cover.remove();
        }else if(old)turn(leaf,old,d,single,(index-d)%2);
      };
      try{sessionStorage.setItem('dv-page-'+b.id,JSON.stringify([b.samples[k],single?index%2:0]))}catch{}
      image.src=b.samples[k];
      if(!navigator.connection?.saveData&&k+1<b.samples.length)new Image().src=b.samples[k+1];
      track(d?'sample_browse':'sample_open',b,'reader',{page:index+1});
    }
    openReader=(book,k)=>{
      b=book;single=b.preview==='Sample pages'&&matchMedia('(max-width:620px) and (orientation:portrait)').matches;
      const saved=lastPage(book);
      k??=saved.k;
      index=single?k*2+(saved.k===k?saved.side:0):k;
      one('.previewType',dialog).textContent=b.preview;
      buy.href=b.amazon;buy.dataset.id=b.id;
      dialog.setAttribute('aria-label',b.title+' · '+b.preview);
      dialog.showModal();render(0,k===0);
      if(home&&!motion.matches)dialog.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:300,easing:'ease-out'});
    };
    addEventListener('resize',()=>{if(dialog.open)lens.reset()});
    function step(d){
      const to=index+d;
      if(to>=0&&to<=b.samples.length*(single?2:1)){index=to;render(d)}
    }
    mode.onclick=()=>{index=single?Math.floor(index/2):index*2;single=!single;render()};

    expand.onclick=async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else dialog.classList.toggle('max')}catch{dialog.classList.toggle('max')}
    };
    one('[aria-label=Close]',dialog).onclick=()=>dialog.close();
    dialog.onclose=()=>{if(document.fullscreenElement)document.exitFullscreen();dialog.classList.remove('max')};
    controls(dialog,step);arrows(dialog,step);
    swipe(pan,d=>{if(lens.normal())step(d)});
    const reader=one('.viewer');
    if(reader){
      let k=0;
      const pages=all('.slide',reader),book=books[0],frame=one('.pageframe');
      function restore(){
        const saved=lastPage(book);
        if(!pages[saved.k])return;
        k=saved.k;
        pages.forEach((a,i)=>a.hidden=i!==k);
        one('output',reader).textContent=fmt(k+1)+' / '+fmt(pages.length);
      }
      restore();dialog.addEventListener('close',restore);
      function move(d){
        const prev=pages[k],focused=prev===document.activeElement;
        if(k+d>=pages.length){openReader(book,k);index=pages.length*(single?2:1);render();return}
        if(k+d<0)return;
        prev.hidden=true;k+=d;pages[k].hidden=false;
        if(focused)pages[k].focus({preventScroll:true});
        one('output',reader).textContent=fmt(k+1)+' / '+fmt(pages.length);
        try{sessionStorage.setItem('dv-page-'+book.id,JSON.stringify([book.samples[k],0]))}catch{}
        turn(one('.spread',pages[k]),prev.href,d);
        track('sample_browse',book,'inline',{page:k+1});
      }
      pages.forEach((a,i)=>a.onclick=e=>{e.preventDefault();openReader(book,i)});
      controls(one('.controls',reader),move);swipe(frame,move);arrows(frame,move);
      arrows(one('.controls',reader),move);
    }
  }
  const store=one('.store'),filters=one('#filters'),shelf=one('#discovery');
  let refresh=()=>{};
  const matchesAge=(b,n)=>{
    if(typeof n==='string'&&n.includes('–')){
      const [lo,hi]=n.split('–').map(Number);
      const [min,max=17]=b.age.replace('+','').split('–').map(Number);
      return min<=hi&&max>=lo;
    }
    const [a,z=17]=b.age.replace('+','').split('–').map(Number);
    return !n||b.age===n||(+n>=a&&+n<=z);
  };
  const directory=[{"num":4,"url":"/books/cut-open.html","age":"8–17","title":"CUT OPEN!","tags":"machines trucks engines engineering steam watch mechanics stem how things work trains","series":"CUT OPEN!","author":"Discover Visually","description":"What makes a truck the size of a house move? Look inside 40 machines, buildings and hidden systems.","categories":"1"},{"num":13,"url":"/books/pompeii-the-last-day.html","age":"8–17","title":"Pompeii: The Last Day","tags":"volcano eruption pompeii vesuvius romans ancient rome archaeology","series":"History Hunters","author":"Cole Walker","description":"You’ve arrived in Pompeii. Tomorrow, Vesuvius erupts. How would you spend your last day in the city?","categories":"0"},{"num":0,"url":"/books/the-girl-who-rode-the-pony-express.html","age":"8–12","title":"The Girl Who Rode the Pony Express","tags":"horses pony girl ponies adventure wild west riders mail cowgirl","series":"Once Upon a Ride","author":"Cole Walker","description":"The rider is sick. The telegraph is down. Can twelve-year-old Nell get the mail across the Sierra Nevada?","categories":"40"},{"num":1,"url":"/books/sudowho-horse-ranch.html","age":"8–12","title":"SudoWHO? Horse Ranch Mysteries","tags":"horses pony ponies animal detective sudoku farm horse ranch","series":"SudoWHO?","author":"Discover Visually","description":"Who braided pink flowers into Bandit’s mane? Join Biscuit for 27 cases at Clover Creek Ranch.","categories":"24"},{"num":2,"url":"/books/cut-open-world-war-ii.html","age":"8–17","title":"CUT OPEN! World War II in Europe","tags":"ww2 wwii world war 2 history engineering transport","series":"CUT OPEN!","author":"Discover Visually & Cole Walker","description":"Explore wartime Europe through 32 cutaway illustrations, from underground rooms in London to the factory floor.","categories":"01"},{"num":14,"url":"/books/battleships-puzzle-missions-pacific-war.html","age":"8–12","title":"Battleships Puzzle Missions: Pacific War","tags":"ships ww2 wwii world war 2 puzzle grids battleship logic naval pacific ocean","series":"Battleships Puzzle Missions","author":"Cole Walker","description":"Can you find the hidden fleet? Follow the clues through 26 logic missions inspired by Pacific history.","categories":"20"},{"num":6,"url":"/books/sparta.html","age":"8–17","title":"Sparta: The Last Runner of Thermopylae","tags":"greeks greece mythology spartans ancient school","series":"History Hunters","author":"Cole Walker","description":"You’re eleven, fast on your feet and new to Sparta. What happens when the city needs a runner?","categories":"04"},{"num":9,"url":"/books/alexander-the-great.html","age":"9–15","title":"Alexander the Great","tags":"greeks greece battle ancient maps","series":"Epic Battlefields","author":"Cole Walker","description":"How did a young king from a small kingdom change the ancient world? Follow Alexander’s journey on illustrated maps.","categories":"0"},{"num":12,"url":"/books/i-worked-at-alcatraz.html","age":"10–17","title":"I Worked at Alcatraz","tags":"detective escape prison mystery island","series":"History Hunters","author":"Cole Walker","description":"Three men vanished from an island prison. Follow the evidence and decide what might have happened.","categories":"02"},{"num":33,"url":"/books/i-worked-for-abraham-lincoln.html","age":"8–17","title":"I Worked for Abraham Lincoln","tags":"american presidents usa civil war","series":"History Hunters","author":"Cole Walker","description":"A message needs delivering. Step into the shoes of a young messenger in Lincoln’s wartime White House.","categories":"0"},{"num":34,"url":"/books/hindenburg-the-final-flight.html","age":"10+","title":"Hindenburg: The Final Flight","tags":"aviation planes disaster airship zeppelin","series":"History Hunters","author":"Cole Walker","description":"What was it like to cross the Atlantic in a floating hotel? Step aboard the Hindenburg on its final voyage.","categories":"01"},{"num":20,"url":"/books/mayflower.html","age":"8–12","title":"Mayflower: Four Lives, Your Choices","tags":"pilgrim thanksgiving ocean ship american history decisions adventure","series":"You Make History!","author":"Cole Walker","description":"Four lives. One voyage. Which choices will you make when a turn of the page changes the story?","categories":"04"},{"num":90,"url":"/books/you-but-roman.html","age":"8–17","title":"You, but ROMAN","tags":"romans funny soldiers ancient rome kindle ebook","series":"","author":"Cole Walker","description":"Caesar gets the glory. You get a mule named Cato and 5,680 days to wait for your farm.","categories":"04"},{"num":3,"url":"/books/sudowho-cat-hotel.html","age":"7–10","title":"SudoWHO? Cat Hotel Mysteries","tags":"animals kitten detective sudoku cats hotel","series":"SudoWHO?","author":"Discover Visually","description":"Someone is playing piano at three in the morning. Help Clementine solve 27 mysteries at the Grand Whiskers Hotel.","categories":"2"},{"num":7,"url":"/books/sudowho-greek-myths.html","age":"8–12","title":"SudoWHO? Greek Myth Mysteries","tags":"greek mythology gods detective sudoku ancient","series":"SudoWHO?","author":"Discover Visually","description":"Apollo’s cows are gone and the hoofprints point the wrong way. Investigate 27 puzzles drawn from Greek myths.","categories":"20"},{"num":8,"url":"/books/sudowho-bible.html","age":"7–10","title":"SudoWHO? Bible Mysteries","tags":"bible stories christian detective sudoku","series":"SudoWHO?","author":"Discover Visually","description":"Read the clues in 27 Bible stories and solve a picture puzzle in each one.","categories":"2"},{"num":11,"url":"/books/sudowho-animal.html","age":"7–10","title":"SudoWHO? Animal Detective","tags":"animal badger detective animals sudoku","series":"SudoWHO?","author":"Discover Visually","description":"One animal is hiding something. Can you spot the answer in a map full of suspects? Solve 27 animal mysteries.","categories":"2"},{"num":28,"url":"/books/new-york-city-through-time.html","age":"10+","title":"New York City Through Time","tags":"usa skyscrapers cities map travel manhattan","series":"Cities Through Time","author":"Cole Walker","description":"How did an island of forests and streams become a city of skyscrapers? Travel from 1600 to 2030.","categories":"30"},{"num":16,"url":"/books/mission-yellowstone.html","age":"7–14","title":"Mission Yellowstone","tags":"volcano geysers national parks animals bison road trip nature travel wildlife","series":"","author":"Discover Visually","description":"Turn a Yellowstone road trip into a series of explorer missions, from the first bison sighting to the last campfire.","categories":"32"},{"num":64,"url":"/books/pippin.html","age":"6–8","title":"Pippin the Hedgehog","tags":"forest hedgehog animals nature bedtime","series":"","author":"Discover Visually","description":"Pippin is four minutes old and already very sure of himself. Follow his nose through a story packed with real hedgehog facts.","categories":"43"},{"num":58,"url":"/books/hansel-and-gretel.html","age":"7–12","title":"Hansel and Gretel: The True Story","tags":"witch fairy tales story fantasy bakery","series":"","author":"Discover Visually","description":"Dorothy says she’s a baker who happens to own a gingerbread house. Give the witch a chance to tell her side.","categories":"4"},{"num":62,"url":"/books/5-drawing-worlds.html","age":"6–13","title":"5 Drawing Worlds","tags":"drawing kawaii art doodles chibi crafts","series":"","author":"Discover Visually","description":"How many ways can you draw one idea? Pick up a pencil and experiment with five styles, step by step.","categories":"5"},{"num":68,"url":"/books/math-workbook-grade-2.html","age":"6–9","title":"Math Workbook Grade 2","tags":"math maths grade 2 blocks addition subtraction","series":"","author":"Discover Visually","description":"Enter a block world where math moves the adventure forward. Each quest gives second graders a reason to practice.","categories":"5"},{"num":42,"url":"/books/money-myths.html","age":"10–17","title":"Money Myths Teens Fall For","tags":"finance money teens scams","series":"","author":"Discover Visually","description":"A free trial, an influencer’s tip, a tempting monthly payment. What does each one really cost?","categories":"65"},{"num":43,"url":"/books/the-ultimate-romantasy-yearbook.html","age":"Adult","title":"The Ultimate Romantasy Yearbook","tags":"romance dragons fantasy adult romantasy","series":"","author":"Discover Visually","description":"Follow the threads between favorite tropes, magical academies and dangerous bargains in a visual reader’s companion.","categories":"6"}]; // generated
  const byNum=id=>directory.find(b=>b.num===Number(id));
  const header=one('header'),lookup=one('#lookup');
  const narrow=matchMedia('(max-width:980px)');
  const drops=all('.drop');
  function panels(selected){
    drops.forEach(d=>{
      one('button',d).setAttribute('aria-expanded',String(d===selected));
      one('.panel',d).hidden=d!==selected;
    });
  }
  function modalMenu(open){
    all('main,footer,.recently').forEach(el=>el.inert=open);
    if(open){menuArt();panels(drops[0]);nav.scrollTop=0;one('.mobileFind').focus()}
    else panels();
  }
  function menuArt(){if(narrow.matches)all('#panel-books>div:first-child [data-pick]').forEach(a=>{if(!one('img',a)){const img=new Image();img.loading='lazy';img.alt='';img.src=a.dataset.art;a.prepend(img)}})}
  narrow.addEventListener('change',()=>toggle(false));
  let hoverDelay,hovered;
  drops.forEach(d=>{
    const button=one('button',d);
    button.onclick=()=>{clearTimeout(hoverDelay);panels(hovered===d||one('.panel',d).hidden?d:null);hovered=null};
    d.onpointerenter=e=>{
      if(!narrow.matches&&e.pointerType==='mouse'){
        clearTimeout(hoverDelay);hoverDelay=setTimeout(()=>{hovered=d;panels(d)},155);
      }
    };
    d.onpointerleave=()=>{
      clearTimeout(hoverDelay);
      if(!narrow.matches&&!d.contains(document.activeElement))hoverDelay=setTimeout(()=>panels(),180);
    };
    d.onkeydown=e=>{
      if(e.key==='Escape'){panels();button.focus();e.stopPropagation()}
      if(e.target===button&&e.key==='ArrowDown'){e.preventDefault();panels(d);one('a',d).focus()}
    };
  });
  header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget)&&!nav.classList.contains('open'))panels()});
  header.addEventListener('keydown',e=>{
    if(!nav.classList.contains('open')||e.key!=='Tab')return;
    const items=all('button,a',header).filter(x=>x.offsetWidth);
    if(e.shiftKey&&e.target===items[0]){e.preventDefault();items.at(-1).focus()}
    if(!e.shiftKey&&e.target===items.at(-1)){e.preventDefault();items[0].focus()}
  });
  const pick=one('.navPick');
  all('#panel-books [data-pick]').forEach(a=>{
    a.onfocus=a.onpointerenter=()=>{
      if(narrow.matches)return;
      const b=byNum(a.dataset.pick);
      pick.href=b.url;one('img',pick).src='/assets/covers/'+b.num+'.jpg';
      one('strong',pick).textContent=b.title;
      one('span span',pick).textContent=b.description.split(/(?<=[.?]) /)[0];
    };
  });
  all('#nav a').forEach(a=>{
    if(a.pathname===location.pathname&&a.search===location.search)a.setAttribute('aria-current','page');
    a.onclick=()=>toggle(false);
  });
  const chapters=one('.chapters'),jump=all('.chapters a[href^="#"]');
  let last=scrollY;
  function follow(){
    const y=Math.max(scrollY,0);
    if(Math.abs(y-last)>6||y<90){
      header.classList.toggle('away',y>last&&y>95&&!nav.classList.contains('open')&&!one('.panel:not([hidden])'));
      last=y;
    }
    header.classList.toggle('compact',y>90);
    if(chapters){
      const active=jump.filter(a=>one(a.hash).getBoundingClientRect().top<=200).pop()||jump[0];
      if(active.getAttribute('aria-current')!=='location'){
        jump.forEach(a=>a.removeAttribute('aria-current'));
        active.setAttribute('aria-current','location');
        const line=active.parentNode;
        line.scrollLeft=active.offsetLeft-line.offsetLeft-(line.clientWidth-active.offsetWidth)/2;
      }
    }
  }
  addEventListener('scroll',follow,{passive:true});follow();
  function mini(b){
    const a=document.createElement('a'),img=new Image(),label=document.createElement('span');
    a.href=b.url;img.alt='';img.loading='lazy';img.src='/assets/minis/'+b.num+'.webp';
    label.textContent=b.title;a.append(img,label);return a;
  }
  function recent(){
    let ids=read('recent',[]).filter(n=>byNum(n));
    const here=directory.find(b=>b.url===location.pathname);
    if(here)ids=ids.filter(id=>id!==here.num);
    all('.historyRow').forEach(row=>row.replaceChildren(...ids.slice(0,6).map(id=>mini(byNum(id)))));
    one('.recently').hidden=!ids.length;
    if(here)write('recent',[here.num,...ids].slice(0,6));
  }
  one('#forget').onclick=()=>{
    try{localStorage.removeItem('dv-recent')}catch{}
    all('.historyRow').forEach(row=>row.replaceChildren());
    one('.recently').hidden=true;toast('History cleared');
  };
  addEventListener('pageshow',recent);
  const preference='dv-reader-band',agePage=one('.ageIntro')?.dataset.age;
  const ageChoices=['6–7','8–10','11–13','14–17','Adult'];
  function chosen(){
    try{const a=sessionStorage.getItem(preference);return ageChoices.includes(a)?a:''}catch{return ''}
  }
  function setAge(a){
    try{sessionStorage.setItem(preference,a)}catch{}
    const chip=one('#shopping');
    chip.hidden=!a;
    one('button',chip).textContent=(a==='Adult'?'Adult readers':'Shopping for ages '+a)+'  ×';
    all('.card',one('#related')||document.createElement('div')).forEach(card=>{
      card.style.order=a&&!matchesAge(byNum(card.dataset.num),a)?1:0;
    });
  }
  function clearAge(){
    setAge('');
    if(agePage){location.assign('/books/');return}
    const url=new URL(location.href);url.searchParams.delete('ages');
    history.replaceState(null,'',url);location.reload();
  }
  one('#shopping button').onclick=clearAge;
  all('[data-clear]').forEach(a=>a.onclick=()=>setAge(''));
  setAge(agePage||chosen());
  addEventListener('pageshow',e=>{if(e.persisted)setAge(agePage||chosen())});
  const related=one('#related');
  if(related){
    const current=directory.find(b=>b.url===location.pathname);
    const reasons=['Explore another moment in history.','See how another system works.','Follow a new set of clues.','Explore another place up close.','Step into another character’s shoes.','Try another hands-on activity.','Pick a new reading project.'];
    all('.card',related).forEach(card=>{
      const b=byNum(card.dataset.num),shared=[...b.categories].find(n=>current.categories.includes(n));
      const intro=document.createElement('strong');
      intro.textContent=b.series&&b.series===current.series?'More from '+b.series+'.':shared?reasons[shared]:'For a change of pace.';
      one('p',card).prepend(intro);
    });
  }
  function results(){
    const q=lookup.value.trim().toLowerCase(),band=chosen();
    const found=directory.filter(b=>match(b,q));
    const score=b=>(band&&matchesAge(b,band)?5:0)+(q&&b.title.toLowerCase().includes(q)?3:0);
    found.sort((a,b)=>score(b)-score(a));
    one('.resultInfo').textContent=found.length?(q?found.length+(found.length===1?' result':' results'):'Explore the catalogue')+(band?' · '+band+' first':''):'No matches. Try “horses”, “history” or “age 9”.';
    one('.results').scrollTop=0;
    one('.results').replaceChildren(...found.map(b=>{
      const a=mini(b),sub=document.createElement('small'),desc=document.createElement('span');
      sub.textContent=b.age==='Adult'?'Adult readers':'Ages '+b.age;
      desc.textContent=b.description;one('span',a).append(sub,desc);return a;
    }));
  }
  lookup.oninput=results;
  function searchOpen(){
    if(nav.classList.contains('open'))menu.focus();
    toggle(false);finder.showModal();results();lookup.focus();lookup.select();
  }
  all('.find').forEach(btn=>btn.onclick=searchOpen);
  one('button',finder).onclick=()=>finder.close();
  finder.onkeydown=e=>{
    const rows=all('.results a'),idx=rows.indexOf(e.target);
    if(e.key==='Enter'&&e.target===lookup){e.preventDefault();rows[0]?.click()}
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();
      (e.key==='ArrowDown'?rows[idx+1]||rows[0]:rows[idx-1]||lookup)?.focus();
    }
  };
  finder.addEventListener('click',e=>{const r=finder.getBoundingClientRect();if(e.target===finder&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))finder.close()});
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!one('dialog[open]')&&!e.target.matches('input,textarea,select')){e.preventDefault();searchOpen()}
  });
  const worlds=one('.worlds');
  if(worlds){
    const tiles=all(heroPage?'#collections [data-group]':'.world'),tabs=all('.bands button');
    function selectBand(band){
      if(!tabs.some(t=>t.dataset.band===band))band='';
      const before=heroPage&&!motion.matches&&!one('.bands').hidden?new Map(tiles.filter(t=>!t.hidden).map(t=>[t,t.getBoundingClientRect()])):null;
      setAge(band);
      tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.band===band)));
      const total=new Set();
      let count=0;
      tiles.forEach(tile=>{
        const ids=tile.dataset.list.split(',').map(s=>s.split(':')).filter(([,age])=>matchesAge({age},band)).map(([id])=>id);
        tile.hidden=!ids.length;
        if(!ids.length)return;
        ids.forEach(id=>total.add(id));
        if(tile.dataset.group!=='6')count++;
        tile.setAttribute('href',tile.pathname+(band?'?ages='+encodeURIComponent(band):''));
        if(heroPage)return;
        one('b',tile).textContent=ids.length+(ids.length===1?' book':' books');
        const fan=one('.fan',tile);
        fan.replaceChildren(...ids.slice(0,3).map(id=>{
          const img=new Image();
          img.loading='lazy';img.decoding='async';img.alt='';
          img.src='/assets/minis/'+id+'.webp';
          img.onerror=()=>{img.onerror=null;img.src='/assets/covers/'+id+'.jpg'};
          return img;
        }));
      });
      if(before)for(const tile of all('.bookmark:not([hidden])')){
        const from=before.get(tile),to=tile.getBoundingClientRect();
        tile.animate([{translate:from?(from.left-to.left)+'px '+(from.top-to.top)+'px':'0 9px',opacity:from?1:0},
          {translate:'0 0',opacity:1}],{duration:280,easing:'ease-out'});
      }
      if(!heroPage)one('.atlas').dataset.count=count;
      one('.wend output').textContent=band==='Adult'?'Adult readers':band?total.size+' books for ages '+band:'';
    }
    let initial='';
    try{initial=sessionStorage.getItem('dv-reader-band')}catch{}
    selectBand(initial);
    one('.bands').hidden=false;
    tabs.forEach(t=>t.onclick=()=>selectBand(t.dataset.band));
    const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
      entries.forEach(e=>e.target.classList.toggle('awake',e.isIntersecting));
    }):null;
    if(!heroPage)tiles.forEach(tile=>{
      observer?.observe(tile);
      tile.onpointermove=e=>{
        if(e.pointerType!=='mouse'||motion.matches)return;
        const r=tile.getBoundingClientRect();
        tile.style.setProperty('--dx',((e.clientX-r.left)/r.width-.5)*12+'px');
        tile.style.setProperty('--dy',((e.clientY-r.top)/r.height-.5)*10+'px');
      };
      tile.onpointerleave=()=>{tile.style.removeProperty('--dx');tile.style.removeProperty('--dy')};
    });
    addEventListener('pageshow',e=>{
      if(e.persisted)try{selectBand(sessionStorage.getItem('dv-reader-band'))}catch{}
    });
  }
  if(heroPage){
    const more=one('.moreToggle');
    more.hidden=false;
    more.onclick=()=>more.setAttribute('aria-expanded',String(more.getAttribute('aria-expanded')!=='true'));
    const row=one('.trilogy'),series=all('.signature'),pager=one('.seriesNav');
    const [back,forward]=all('button',pager);
    const compact=matchMedia('(max-width:980px)');
    let current=0,frame;
    function goSeries(i,instant=false){
      const offset=series[i].getBoundingClientRect().left-series[0].getBoundingClientRect().left;
      row.scrollTo({left:offset,behavior:instant||motion.matches?'instant':'smooth'});
    }
    function seriesPosition(){
      frame=0;
      const step=series[1].offsetLeft-series[0].offsetLeft;
      const limit=row.scrollWidth-row.clientWidth;
      const pos=limit>0?Math.min(series.length-1,Math.max(0,row.scrollLeft/step)):0;
      current=limit>0&&row.scrollLeft>=limit-1?series.length-1:Math.round(pos);
      pager.hidden=!compact.matches||limit<=1;
      const title=fmt(current+1)+' / '+fmt(series.length);
      const output=one('output',pager);
      if(output.textContent!==title)output.textContent=title;
      back.disabled=current===0;forward.disabled=current===series.length-1;
      series.forEach((card,i)=>one('.volumes',card).style.setProperty('--shift',
        !motion.matches&&compact.matches?Math.max(-1,Math.min(1,i-pos))*9+'px':'0px'));
    }
    back.onclick=()=>goSeries(Math.max(0,current-1));
    forward.onclick=()=>goSeries(Math.min(series.length-1,current+1));
    row.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(seriesPosition)},{passive:true});
    addEventListener('resize',seriesPosition);
    addEventListener('pagehide',()=>{
      try{history.replaceState({...history.state,seriesIndex:current},'')}catch{}
    });
    if(compact.matches&&series[history.state?.seriesIndex])goSeries(history.state.seriesIndex,true);
    seriesPosition();
    const precise=matchMedia('(hover:hover) and (pointer:fine)');
    function satin(el){
      let frame;
      el.addEventListener('pointermove',e=>{
        if(frame||e.pointerType!=='mouse'||!precise.matches||motion.matches)return;
        frame=requestAnimationFrame(()=>{
          frame=0;
          const box=el.getBoundingClientRect();
          if(!box.width)return;
          const x=Math.min(1,Math.max(0,(e.clientX-box.left)/box.width));
          if(el===home)el.style.setProperty('--lean',(x-.5)*12+'px');
          if(el.matches('.bookmark')){
            el.style.setProperty('--lift',(0.5-(e.clientY-box.top)/box.height)*12+'px');
          }
          el.style.setProperty('--tilt',(x-.5)*4.5+'deg');
          el.style.setProperty('--cast',(1-x)*12+'px');
          el.style.setProperty('--shine',(90-x*80)+'%');
        });
      });
      el.addEventListener('pointerleave',()=>{
        cancelAnimationFrame(frame);frame=0;
        for(const key of ['--lift','--lean','--shine','--tilt','--cast'])el.style.removeProperty(key);
      });
    }
    [home,...all('.signature,.bookmark')].forEach(satin);
    const band=one('.bands'),pill=document.createElement('span');
    pill.className='glide';
    function align(){
      const btn=one('[aria-pressed=true]',band);
      if(!btn||motion.matches){pill.remove();return}
      pill.style.width=btn.offsetWidth+'px';
      pill.style.transform='translateX('+btn.offsetLeft+'px)';
      if(!pill.isConnected)band.prepend(pill);
    }
    if('ResizeObserver' in window){
      new ResizeObserver(align).observe(band);
      new MutationObserver(align).observe(band,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
      motion.addEventListener('change',align);
      document.fonts.ready.then(align);
      align();
    }
    if(!motion.matches&&'IntersectionObserver' in window){
      const reveals=new IntersectionObserver(entries=>{
        for(const {target:el,isIntersecting} of entries){
          if(!isIntersecting)continue;
          reveals.unobserve(el);
          if(motion.matches||scrollY<5||el.matches(':focus-within')||!el.animate)continue;
          const card=el.matches('.signature'),mark=el.matches('.bookmark');
          const delay=card?series.indexOf(el)*70:mark?all('.bookmark').indexOf(el)*65:0;
          if(mark){
            el.classList.add('unwrapped');
            el.animate([{translate:'-14px 0',opacity:.45},{translate:'0 0',opacity:1}],{duration:380,delay,easing:'ease-out',fill:'backwards'});
            continue;
          }
          el.animate([{opacity:.55,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:420,delay,easing:'ease-out',fill:'backwards'});
          if(card&&precise.matches&&!el.matches(':hover')){
            const covers=all('.volumes img',el);
            covers.forEach((cover,n)=>{
              const side=n===0?1:n===1&&covers.length===3?-1:0;
              cover.animate([{translate:side*29+'% 5%',rotate:side*9+'deg'},{translate:'0 0',rotate:'0deg'}],{duration:540,delay,easing:'ease-out',fill:'backwards'});
            });
          }
        }
      },{rootMargin:'0px 0px 32px'});
      all('.whead,.bookmark,#series .sectionhead,.signature,.caseTitle,.caseSpread,.giftPaper .block,.studioPaper').forEach(el=>reveals.observe(el));
      all('.setting,.vista').forEach(img=>{
        if(img.complete)return;
        const show=()=>img.classList.remove('waiting');
        img.addEventListener('load',show,{once:true});
        img.addEventListener('error',show,{once:true});
        img.classList.add('waiting');
      });
    }
  }
  function match(b,q){
    const topics=['history historical adventures','science engineering machines technical','logic puzzles mysteries detective','nature places travel','stories fiction','creative learning','teens grown ups'];
    const text=([...b.categories].map(i=>topics[i]).join(' ')+' '+b.title+' '+b.tags+' '+b.series+' '+b.author+' '+b.description).toLowerCase();
    const num=q.match(/\b(1[0-7]|[6-9])\s*(?:[- ]?years?[- ]?old|yo|yrs?)\b|\bage(?:s|d)?\s*(1[0-7]|[6-9])\b/);
    if(num&&!matchesAge(b,num[1]||num[2]))return false;
    return q.replace(num?.[0]||'','').split(/[^a-z0-9]+/).filter(t=>t&&!/^(gift|for|a|an|the|kids?|girls?|boys?|books?|about|and|my|who|love|loves)$/.test(t)).every(t=>text.includes(t.replace(/s$/,'')));
  }
  if(filters){
    const age=one('#age'),interest=one('#interest'),query=one('#query'),out=one('output',filters);
    const cards=all('.card'),grid=one('.grid',filters.parentElement.parentElement);
    let list=[],pos=0,mode=read('layout','shelf'),recommendations=null;
    const stack=one('.banner .stack');
    const bandPage=stack&&one('option[value="6–7"]',age);
    if(bandPage&&params.has('ages'))age.value=params.get('ages');
    const previous=history.state?.catalog;
    if(previous&&shelf){
      age.value=previous.age;interest.value=previous.interest;query.value=previous.query;
      mode=previous.mode;
    }
    function remember(){
      if(shelf&&!params.has('gift')){
        try{history.replaceState({catalog:{age:age.value,interest:interest.value,query:query.value,mode,active}},'')}catch{}
      }
    }
    let active=previous?.active||params.get('book')||'battleships-puzzle-missions-pacific-war';
    const shared=shelf&&params.has('list')?new Set(params.get('list').split('.').filter(n=>/^\d+$/.test(n)&&byNum(n)).map(Number)):null;
    const personal=params.has('saved')&&!shared;
    if(personal||shared)mode='grid';
    if(personal){
      const listUrl=()=>location.origin+'/books/?list='+[...saved].join('.');
      one('#copyList').onclick=async()=>{
        try{await navigator.clipboard.writeText(listUrl());toast('Wishlist link copied')}
        catch{prompt('Copy your wishlist link',listUrl())}
      };
      one('#sendList').hidden=!navigator.share;
      one('#sendList').onclick=async()=>{
        try{await navigator.share({title:'My Discover Visually wishlist',url:listUrl()})}
        catch(e){if(e.name!=='AbortError')one('#copyList').click()}
      };
    }
    if(!previous&&!params.has('ages')&&!shared&&!personal&&!params.has('gift')&&!params.has('book')&&chosen()&&(shelf||bandPage)){
      if(cards.some(c=>matchesAge(get(c.dataset.num),chosen())))age.value=chosen();
    }
    if(personal||shared)age.value='';
    const row=one('.row'),range=one('.seek input'),picked=one('.picked');
    const mobileShelf=matchMedia('(max-width:760px)');
    const volumes=new Map();
    const palettes=[
      ['#177a83','#093843',[14,4,34]],['#b05530','#522737',[13,6,9,90]],
      ['#8560a1','#381c4b',[0,43,58,7]],['#b0802a','#4e3723',[2,33,42]],
      ['#408b69','#173e3a',[16,64,11,8]],['#416aaf','#153356',[28,12,20,68]],
      ['#b45472','#532d43',[1,3,62]]
    ];
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
    let visual=0,target=0,frame=0,drag=null,ignore=false,height=0;
    function illuminate(){
      for(const [a,b] of palettes){
        const light=document.createElement('span');
        light.style.background='radial-gradient(ellipse closest-side,'+a+','+b+' 52%,transparent 100%)';
        one('.wash').append(light);
      }
      for(let i=0;i<5;i++){
        const ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
        const attrs={cx:720,cy:320,rx:490+i*66,ry:225+i*14,transform:'rotate('+(-11+i*5)+' 720 320)',opacity:i%2?.37:.64,'stroke-dasharray':i%2?'3 8':'none'};
        for(const [key,value] of Object.entries(attrs))ring.setAttribute(key,value);
        one('#orbits').append(ring);
      }
      let seed=3;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<65;i++){
        const pin=document.createElement('span');
        pin.textContent=i%7?'·':'✦';
        pin.style.cssText='left:'+rand()*99+'%;top:'+(rand()*87+6)+'%;font-size:'+(i%7?9+rand()*12:11+rand()*12)+'px;opacity:'+(rand()*.65+.26);
        if(i%7===0)pin.className='shimmer';
        pin.style.animationDelay=-i*.7+'s';
        one('#atlas').append(pin);
      }
    }
    // Virtual positions wrap at the ends. Only the visible covers enter the DOM.
    function draw(){
      if(!list.length||shelf.hidden)return;
      const near=Math.round(visual),keep=new Set(),mobile=mobileShelf.matches,r=mobile?2:3;
      for(let j=0;j<=2*r;j++){
        const at=near+(j%2?1:-1)*Math.ceil(j/2),k=wrap(at,list.length),b=list[k],d=at-visual,a=Math.abs(d);
        if(keep.has(k)||a>=r-.03)continue;
        keep.add(k);
        let el=volumes.get(k);
        if(!el){
          el=document.createElement('button');el.className='vol';
          const img=new Image();img.alt='';img.draggable=false;
          img.fetchPriority=j===0?'high':'auto';img.src=b.cover;
          el.append(img);volumes.set(k,el);row.append(el);
          el.dataset.slot=b.num;el.style.setProperty('--cover-name','cover-'+b.num);
        }
        const center=at===target;
        el.dataset.offset=at-target;el.tabIndex=center?0:-1;
        el.setAttribute('aria-label',(center?'Open ':'Select ')+b.title);
        const x=Math.sign(d)*height*(mobile?.65*a:.588*Math.min(1,a)+.416*Math.max(a-1,0));
        const scale=1-.18*Math.min(1,a)-.135*Math.max(0,a-1),angle=clamp(-d*25,-39,39);
        el.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+(height*.014*a)+'px,0) rotateY('+angle+'deg) rotateZ('+d*1.6+'deg) scale('+scale+')';
        el.style.opacity=clamp((r-.03-a)*1.6,0,1);el.style.zIndex=Math.round(14-a*5);
        el.style.setProperty('--dim',Math.min(.62,a*.245));
        el.style.setProperty('--shine',(4+clamp(d,-1,1)*102)+'%');
      }
      for(const [k,n] of volumes)if(!keep.has(k)){n.remove();volumes.delete(k)}
    }
    function measure(){
      if(shelf.hidden)return;
      height=one('.orbit').clientHeight-64;
      draw();
    }
    function describe(animate){
      const b=list[pos],n=list.length;
      active=b.id;remember();
      const tone=Math.max(0,palettes.findIndex(p=>p[2].includes(b.num)));
      all('.wash span',shelf).forEach((el,i)=>el.classList.toggle('on',i===tone));
      range.max=n;range.value=pos+1;range.setAttribute('aria-valuetext',b.title);
      one('#position').textContent=fmt(pos+1);one('#shelfTotal').textContent=fmt(n);
      const ticks=range.parentNode;
      if(ticks.childElementCount!==n+1){
        all('i',ticks).forEach(item=>item.remove());
        for(let i=0;i<n;i++)range.before(document.createElement('i'));
      }
      all('i',ticks).forEach((tick,k)=>tick.classList.toggle('selected',k===pos));
      all('.prev,.next,.seek',shelf).forEach(c=>c.hidden=n===1);
      const title=one('h2 a',picked),buy=one('.buy',picked),peek=one('.peek',picked);
      title.href=b.url;title.textContent=b.title;
      one('p',picked).textContent=b.audience+' · '+b.format;
      buy.dataset.id=b.id;buy.href=b.amazon;one('.heart',picked).dataset.save=b.num;
      peek.textContent=b.preview==='Sample pages'?'Look inside':'Preview';
      peek.onclick=()=>openReader(b);hearts();
      if(animate&&!motion.matches)one('.shelfInfo',picked).animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:270,easing:'ease-out'});
    }
    function move(d,snap=false){
      if(list.length<2)return;
      cancelAnimationFrame(frame);
      const focused=row.contains(document.activeElement);
      target+=d;pos=wrap(target,list.length);
      const distance=target-visual,from=visual,begin=performance.now();
      describe(!snap);
      if(d)track('book_select',list[pos],'shelf');
      if(snap||motion.matches||Math.abs(distance)>3){
        visual=target;draw();
        if(!motion.matches&&!snap)row.animate([{opacity:.4,scale:.97},{opacity:1,scale:1}],{duration:370,easing:'ease-out'});
      }else{
        function step(now){
          const t=clamp((now-begin)/530,0,1),x=t-1;
          visual=from+distance*(1+1.46*x*x*x+.46*x*x);draw();
          if(t<1)frame=requestAnimationFrame(step);
        }
        step(begin);
      }
      if(focused)volumes.get(pos)?.focus({preventScroll:true});
    }
    function layout(v){
      mode=v;write('layout',v);refresh();
      if(v==='grid')one('.card[data-num="'+list[pos]?.num+'"]')?.classList.add('current');
    }
    function setupShelf(){
      if(shared||personal)one('#catalog').textContent=shared?'Shared wishlist':'Saved books';
      one('#shelfmode').onclick=()=>layout('shelf');one('#gridmode').onclick=()=>layout('grid');
      one('.prev').onclick=()=>move(-1);one('.next').onclick=()=>move(1);
      range.oninput=()=>move(+range.value-pos-1,true);
      one('#surprise').onclick=()=>move(1+Math.floor(Math.random()*(list.length-1)));
      arrows(shelf,move);illuminate();
      addEventListener('resize',measure);
      row.onclick=e=>{
        if(ignore&&e.detail){ignore=false;return}
        const item=e.target.closest('.vol');if(!item)return;
        const d=+item.dataset.offset;
        if(d)move(d);else location.assign(list[pos].url);
      };
      row.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary)return;
        ignore=false;
        if(list.length>1)drag={x:e.clientX,y:e.clientY,v:visual,t:performance.now()};
      };
      row.onpointermove=e=>{
        if(!e.isPrimary)return;
        if(!drag){
          if(e.pointerType==='mouse'&&!motion.matches){
            const rect=row.getBoundingClientRect();
            const x=clamp((e.clientX-rect.left-rect.width/2)/height,-.42,.42);
            const y=clamp((e.clientY-rect.top-rect.height/2)/height,-.5,.5);
            row.style.setProperty('--tilt',x*11+'deg');row.style.setProperty('--lift',y*-7+'deg');
            row.style.setProperty('--glint',x*35+'%');
          }
          return;
        }
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!ignore&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=null;return}
        if(!ignore&&Math.abs(dx)<9)return;
        ignore=true;row.setPointerCapture(e.pointerId);cancelAnimationFrame(frame);
        visual=drag.v-dx/Math.max(145,height*.6);
        if(!motion.matches)draw();
      };
      row.onpointercancel=()=>{if(drag&&ignore)move(Math.round(visual)-target);drag=null};
      row.onpointerup=e=>{
        if(!drag||!e.isPrimary)return;
        const dx=e.clientX-drag.x,speed=dx/Math.max(1,performance.now()-drag.t);
        if(ignore){
          let dest=Math.round(visual-clamp(speed*.27,-1,1));
          if(dest===target&&Math.abs(dx)>44)dest-=Math.sign(dx);
          move(dest-target);
        }
        drag=null;
      };
      row.onpointerleave=()=>{row.removeAttribute('style');if(!ignore)drag=null};
      if(params.has('gift'))wizard(results=>{
        recommendations=results;mode='grid';refresh();
      });
    }
    refresh=()=>{
      list=[];
      cards.forEach(card=>{
        const b=get(card.dataset.num);
        const ok=(!shared||shared.has(b.num))&&(!personal||saved.has(b.num))&&matchesAge(b,age.value)&&b.categories.includes(interest.value)&&match(b,query.value.trim().toLowerCase())&&(!recommendations||recommendations.includes(b));
        card.hidden=!ok;card.classList.remove('current');
        if(ok)list.push(b);
      });
      if(recommendations)list.sort((a,b)=>recommendations.indexOf(a)-recommendations.indexOf(b));
      const n=list.length;
      out.textContent=n?n+(n===1?' book':' books'):'No matches';
      if(bandPage){
        const url=new URL(location.href);
        if(age.value)url.searchParams.set('ages',age.value);
        else url.searchParams.delete('ages');
        if(url.href!==location.href)history.replaceState(history.state,'',url);
        if(params.has('ages'))setAge(ageChoices.includes(age.value)?age.value:'');
        stack.replaceChildren(...list.slice(0,3).map(b=>{
          const link=document.createElement('a'),book=document.createElement('span'),cover=new Image();
          link.href=b.url;book.className='book';cover.alt=b.title+' cover';cover.src=b.cover;
          book.append(cover);link.append(book);return link;
        }));
        stack.hidden=!n;
        if(!n)out.textContent='No matches. Try another age or reset.';
      }
      if(!shelf)return;
      one('#wishTools').hidden=!personal||!saved.size;
      const empty=one('#empty');
      empty.hidden=!!n;
      empty.innerHTML=params.has('saved')&&!saved.size?'<h2>Your list is empty.</h2><p>Tap the heart on a book to keep it here.</p><a class="dark" href="/books/">Browse all books →</a>':'<p>Try another age or interest, or reset your search.</p><a class="more" href="/books/">Show all books →</a>';
      pos=Math.max(0,list.findIndex(b=>b.id===active));
      shelf.hidden=mode!=='shelf'||!n;grid.hidden=mode==='shelf'||!n;
      one('#gridmode').setAttribute('aria-pressed',String(mode==='grid'));
      one('#shelfmode').setAttribute('aria-pressed',String(mode==='shelf'));
      cancelAnimationFrame(frame);drag=null;ignore=false;
      document.body.classList.toggle('night',!shelf.hidden);
      one('#surprise').hidden=shelf.hidden||n<2;
      if(!shelf.hidden){
        visual=target=pos;volumes.clear();row.replaceChildren();describe(false);measure();
      }else remember();
    };
    if(shelf){
      query.placeholder='Search';
      one('#interest option').textContent='Interests';
      grid.hidden=true;
    }
    if(params.has('gift')&&shelf){setupShelf();return} filters.hidden=false;filters.oninput=e=>{
      if(e.target===age&&!personal&&!shared)setAge(ageChoices.includes(age.value)?age.value:'');
      refresh();
    };
    filters.onreset=()=>{if(!personal&&!shared)setAge('');requestAnimationFrame(refresh)};
    filters.onsubmit=e=>e.preventDefault();
    if(shelf)setupShelf();
    addEventListener('pageshow',e=>{if(e.persisted)refresh()});refresh();
  }
  function wizard(done){
    const panel=one('#wizard'),heading=one('.storehead'),grid=one('.store .grid');
    let answers=[];
    const questions=[
      ['How old are they?',[['6–7',64],['8–10',1],['11–13',14],['14–17',42]]],
      ['What do they love?',[['Horses',0],['Machines',4],['History',13],['Animals',64],['Mysteries',3],['Science',16],['Drawing',62],['Stories',58]]],
      ['What would they rather do?',[['Read a story',0],['Solve a puzzle',14],['Explore pictures',4],['Learn facts',28]]]
    ];
    const interests=[[0,1],[4,2,34],[13,33,6,9,20,28,12,34,90,14,2],[64,16,11,3,1,0],[12,3,11,7,1,8,14],[4,16,64,2,34],[62,68],[58,0,64,6,20,90]];
    const prefs=[[0,6,20,58,64,90,33],[14,1,3,7,8,11,68,12],[4,2,28,62,64,13,16,9],[16,28,13,4,42,2,34,9,33]];
    const initial=questions[0][1].findIndex(x=>x[0]===chosen());
    if(initial>=0)answers=[initial];
    panel.hidden=false;
    function ask(){
      const n=answers.length;
      heading.hidden=true;grid.hidden=true;shelf.hidden=true;
      panel.innerHTML='<small>Find a gift · '+(n+1)+' / 3</small><h1>'+questions[n][0]+'</h1><div class="topics"></div><button class="more" '+(!n?'hidden':'')+'>← Back</button> <a class="more" href="/books/">Browse all books →</a>';
      one('button.more',panel).onclick=()=>{answers.pop();ask()};
      questions[n][1].forEach(([name,i],v)=>{
        const btn=document.createElement('button');
        btn.innerHTML='<strong>'+name+'</strong><img alt="" src="/assets/scenes/'+i+'.webp">';
        btn.onclick=()=>{if(n===0)setAge(name);answers.push(v);answers.length===3?results():ask()};
        one('.topics',panel).append(btn);
      });
      if(n)one('.topics button',panel).focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
    function results(){
      const [a,t,p]=answers;
      const label=j=>questions[j][1][answers[j]][0];
      const [lo,hi]=label(0).split('–').map(Number);
      const score=b=>(interests[t].includes(b.num)?5:0)+(prefs[p].includes(b.num)?3:0)+(matchesAge(b,hi)&&matchesAge(b,lo)?1:0);
      const best=books.filter(b=>matchesAge(b,lo)||matchesAge(b,hi)).sort((a,b)=>score(b)-score(a)).slice(0,3);
      panel.innerHTML='<small>Gift ideas · Ages '+label(0)+' · '+label(1)+'</small><h1>Three to explore</h1><button class="more">Start over</button> <a class="more" href="/books/">Browse all books →</a>';
      best.forEach((b,k)=>{
        const card=one('.card[data-num="'+b.num+'"]');
        card.style.order=k;
        one('p',card).textContent=(interests[t].includes(b.num)?'For a fan of '+label(1).toLowerCase()+'. ':prefs[p].includes(b.num)?'A chance to '+label(2).toLowerCase()+'. ':'Another idea for this age. ')+b.facts[0];
      });
      window.scrollTo({top:0,behavior:'instant'});done(best);one('button',panel).onclick=()=>{answers=[];ask()};
      one('button',panel).focus({preventScroll:true});
    }
    ask();
  }
  const gear=(x,y,r)=>'<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="#dea83b" stroke="#996821" stroke-dasharray="6 6" stroke-width="10"/><circle r="'+(r-8)+'" fill="#fff2cc"/><path d="M-'+r+' 0H'+r+'M0 -'+r+'V'+r+'" stroke="#b57f29" stroke-width="6"/><circle r="6" fill="#1e4652"/></g>';
  function watch(face){
    return '<svg viewBox="0 0 380 250"><rect x="145" width="90" height="250" rx="8" fill="#723e2a"/><circle cx="190" cy="125" r="103" fill="#d0dbd9" stroke="#1b4549" stroke-width="6"/><circle cx="190" cy="125" r="91" fill="#14373c"/>'+(face?'<path d="M190 125L151 90M190 125L247 101" stroke="white" stroke-width="6" stroke-linecap="round"/><circle cx="190" cy="125" r="7" fill="#fcbd32"/><circle cx="190" cy="125" r="81" fill="none" stroke="#fff4dd" stroke-dasharray="3 39.411" stroke-width="10"/>':gear(166,99,44)+gear(220,154,29)+gear(162,171,24)+gear(239,96,23))+'</svg>';
  }
  const missions=one('#missions');
  if(missions){
    const pages=one('.casePages'),links=all('a',pages),tools=one('.caseTools',missions);
    const zoom=one('#caseZoom'),view=one('.paperView',zoom);
    const mobileCase=matchMedia('(max-width:620px)');
    const notes=one('.caseNotes'),tabs=all('button',tools);
    const [story,map,size,close]=all('button',zoom);
    const lens=pageZoom(view,()=>one('img',view),size);
    let active=0;
    all('.caseBrief ol li').forEach(li=>{
      const label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';
      label.append(box,li.textContent);
      one('div',notes).append(label);
    });
    function selectPage(i){
      active=Math.max(0,Math.min(2,i));
      if(!mobileCase.matches&&active===1)active=0;
      const isNotes=mobileCase.matches&&active===1;
      notes.hidden=!isNotes;pages.hidden=isNotes;tabs[3].hidden=isNotes;
      links.forEach((a,n)=>a.hidden=mobileCase.matches&&n*2!==active);
      tabs.slice(0,3).forEach((btn,n)=>btn.setAttribute('aria-pressed',String(n===active)));
      if(zoom.open){
        story.setAttribute('aria-pressed',String(active===0));
        map.setAttribute('aria-pressed',String(active===2));
        view.replaceChildren(one('img',links[active===2?1:0]).cloneNode());
        lens.reset();
      }
    }
    function enlarge(i){
      zoom.showModal();selectPage(i);
    }
    links.forEach((link,i)=>link.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey)return;
      e.preventDefault();enlarge(i*2);
    });
    tools.hidden=false;
    tabs.slice(0,3).forEach((btn,i)=>btn.onclick=()=>selectPage(i));
    tabs[3].onclick=()=>enlarge(active);
    one('.toMap').onclick=()=>{selectPage(2);tabs[2].focus()};
    story.onclick=()=>selectPage(0);
    map.onclick=()=>selectPage(2);
    close.onclick=()=>zoom.close();
    mobileCase.addEventListener('change',()=>selectPage(active));
    for(const surface of [pages,notes])swipe(surface,d=>{if(mobileCase.matches)selectPage(active+d)});
    const turnCase=d=>{if(lens.normal())selectPage(active+d*2)};
    swipe(view,turnCase);arrows(zoom,turnCase);
    selectPage(0);
    const quiz=one('.caseQuiz'),suspects=all('button',quiz);
    quiz.hidden=false;
    const hints=['Katy was in the Living Room. Which guest could be in the Tea Corner?','Tango was at D3, outside the Tea Corner. Cross out row D and column 3.','Luna was at A5! Ready for your next mystery?','Check the squares around the red ribbon. Which one is still free after placing Tango?'];
    suspects.forEach((btn,i)=>btn.onclick=()=>{
      one('[role=status]',quiz).textContent=hints[i];
      if(i===2){
        one('.caseStamp',quiz).hidden=false;
        one('.caseBook strong').textContent='Explore SudoWHO? →';
        btn.classList.add('correct');
        suspects.forEach(b=>b.disabled=true);
        one('details',quiz).hidden=false;
      }
    });
  }
  const game=one('[data-play]');
  if(game){
    const type=game.dataset.play;
    game.innerHTML='<small>Play a web exclusive</small><h2></h2><p></p><div class="play"></div><p role="status"></p><div class="reward" hidden></div>';
    const area=one('.play',game),status=one('[role=status]',game),reward=one('.reward',game);
    function title(name,text){one('h2',game).textContent=name;one('p',game).textContent=text}
    function finish(txt){
      status.textContent=txt;
      reward.hidden=false;
      const link=one('.lead .buy').cloneNode(true);link.dataset.place='activity';
      reward.replaceChildren(link);
    }
    function options(names,action){
      names.forEach((name,i)=>{
        const btn=document.createElement('button');btn.className='dark';btn.textContent=name;
        btn.onclick=()=>action(i);area.append(btn);
      });
    }
    if(type==='fleet'){
      title('Find the missing fleet','Tap three squares. One ship fills two neighboring squares in the top row. A single boat sits in the bottom row. The numbers tell you how many squares to mark in each row and column. The bottom boat is on the right.');
      area.classList.add('fleet');
      area.innerHTML='<span></span><b>1</b><b>1</b><b>1</b>';
      const selected=new Set();
      for(let i=0;i<9;i++){
        if(i%3===0)area.insertAdjacentHTML('beforeend','<b>'+[2,0,1][i/3]+'</b>');
        const cell=document.createElement('button');cell.setAttribute('aria-label','Row '+(Math.floor(i/3)+1)+', column '+(i%3+1));
        cell.setAttribute('aria-pressed','false');
        cell.onclick=()=>{
          if(selected.has(i))selected.delete(i);else selected.add(i);
          cell.setAttribute('aria-pressed',String(selected.has(i)));
          cell.textContent=selected.has(i)?'◆':'';
          if(selected.size===3&&[0,1,8].every(x=>selected.has(x)))finish('Fleet found! Explore 26 missions in the book.');
          else{reward.hidden=true;status.textContent=selected.size>=3?'Check the numbers and try again.':selected.size+' of 3 marked.'}
        };area.append(cell);
      }
    }else if(type==='voyage'){
      title('A day aboard the Mayflower','The waves are getting higher. A barrel rolls loose. Do you stay with your family or call for help?');
      options(['Stay together','Call for help'],i=>{
        area.replaceChildren();
        status.textContent=i?'A sailor hears you above the wind. The barrel is tied down. What will you remember?':'You huddle together below deck. Someone starts to sing. How will you remember the voyage?';
        options(['Sketch the scene','Write a letter'],j=>{
          area.replaceChildren();
          finish((j?'You save a letter for home. ':'You sketch the '+(i?'rolling barrel. ':'singing family. '))+'Where will your next choice take you?');
          options(['Try another path'],()=>location.reload());
        });
      });
    }else if(type==='market'){
      title('Find three things in Pompeii','Tap the donkey, the bread and the red fruit in the market scene.');
      area.innerHTML='<div class="market"><img alt="Pompeii street market" src="/assets/pompeii-interior-street.webp"></div>';
      let found=0;
      for(const [name,x,y] of [['Donkey',46,70],['Bread',9,63],['Fruit',32,75]]){
        const spot=document.createElement('button');spot.setAttribute('aria-label',name);
        spot.style.left=x+'%';spot.style.top=y+'%';
        spot.onclick=()=>{spot.disabled=true;spot.textContent='✓';found++;status.textContent=name+' found! '+found+' / 3';if(found===3)finish('You found all three! Meet Lucia in the book.')};
        one('.market').append(spot);
      }
    }else if(type==='city'||type==='watch'){
      const city=type==='city';
      title(city?'From Manahatta to Manhattan':'Beneath the dial',city?'Slide between two views of New York, in 1609 and the 2010s.':'Slide the dial away to reveal the movement of a mechanical watch.');
      area.innerHTML='<div class="compare">'+(city?'<img alt="2010s" src="/assets/nyc-modern.webp"><img alt="1609" src="/assets/nyc-hudson.webp">':watch(false)+watch(true))+'</div><input type="range" min="0" max="100" value="50" aria-label="Move comparison divider">';
      one('input',area).oninput=e=>{
        area.style.setProperty('--divider',e.target.value+'%');
        finish(city?'See how the city changed across four centuries.':'Explore the cutaways in CUT OPEN!');
      };
    }else{
      const names={cats:['Pip','Dot','Kit'],ranch:['Fern','Pepper','Clover'],myths:['Hermes','Hera','Zeus'],ark:['Dove','Lamb','Rabbit'],animals:['Fox','Otter','Badger']}[type];
      title('The case of the missing ribbon','Three friends stood in a line. '+names[0]+' stood on the left. '+names[1]+' stood to the right of '+names[2]+'. The friend in the middle took the ribbon. Who was it?');
      options(names,i=>{if(i===2)finish('Case solved! '+names[2]+' stood between the other two. Explore more mysteries in the book.');else{reward.hidden=true;status.textContent='Try again. Put '+names[0]+' on the left first.'}});
    }
  }
  if(params.get('joined')==='1'&&one('.prose form'))one('.prose form').replaceWith('Thank you for joining the reader list.');
})();
