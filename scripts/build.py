from reader_guides import guides, captions, schema
from experience import *
from catalog import editions, stories, groups, samples, tones
from html import escape as esc
from pathlib import Path
import json,re
base='https://discovervisually.github.io'
urls=[]
books={}
series={}
def slug(s):return re.sub('[^a-z0-9]+','-',s.lower()).strip('-')
def collection(i):return '/collections/'+groups[i][0]+'/'
def seriesurl(s):return '/collections/series/'+slug(s)+'/'
for (i,asin,age,pages),line in zip(editions,stories,strict=True):
 key,name,cats,ser,pitch,*facts=line.split('|')
 if ser:series.setdefault(ser,[]).append(i)
 prefix,*items=samples.get(i,'-').split()
 spreads=['/assets/'+prefix+x+'.webp' for x in items]
 by='Cole Walker' if i in (0,6,9,12,13,14,20,28,33,34,90) else 'Discover Visually & Cole Walker' if i==2 else 'Discover Visually'
 mode='Sample pages' if spreads else 'Illustration gallery' if i in (0,16,6) else 'Web preview'
 if not spreads:spreads=[f'/assets/studio/{i}-{n}.webp' for n in range(2)]
 books[i]=dict(num=i,preview=mode,tone=tones.get(i,groups[int(cats[0])][4]),tags=tags[i],id=key,url='/books/'+key+'.html',amazon='https://www.amazon.com/dp/'+asin,cover=f'/assets/covers/{i}.jpg',title=name,age=age,audience='Ages '+age if age!='Adult' else 'Adult readers',categories=cats,series=ser,description=pitch,facts=facts,samples=spreads,author=by,format=f'Paperback · {pages} pages' if pages else 'Kindle eBook')
Path('assets/catalog-data.js').write_text('window.DV_BOOKS = '+json.dumps(list(books.values()),ensure_ascii=False,indent=2)+';\n')
brand='<a class="brand" href="/"><img src="/assets/mark.webp" width="38" height="38" alt="">Discover Visually</a>'
from navigation import chrome,ages,age_url,fits,chapterbar
contact='<a href="mailto:hello@discovervisually.com">hello@<wbr>discovervisually.com</a>'
top,bottom=chrome(books,groups,series,seriesurl,brand,contact)
# Keep one cacheable search index across all pages.
js=Path('assets/homepage.js')
directory=[{k:b[k] for k in ('num','url','age','title','tags','series','author','description','categories')} for b in books.values()]
payload=json.dumps(directory,ensure_ascii=False,separators=(',',':'))
js.write_text(re.sub(r'  const directory=.*?; // generated',lambda _: '  const directory='+payload+'; // generated',js.read_text()))
def page(url,title,desc,body,pic=4,detail=False):
 if url!='/404.html':urls.append(url)
 b=books[pic]
 path=Path('.'+url+('index.html' if url.endswith('/') else ''))
 path.parent.mkdir(exist_ok=True,parents=True)
 is_world=url in ("/","/collections/") or any(url==collection(j) for j in range(len(groups)))
 extra='<style>@view-transition { navigation:auto }</style>' if detail or url=='/books/' or is_world else ''
 if detail:
  category_id=int(b['categories'][0])
  category=(groups[category_id][1],collection(category_id))
  for data in schema(b,base,category,seriesurl(b['series'])):
   extra+='<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False)+'</script>'
  extra+=f'<meta property="og:type" content="book"><meta property="og:image:alt" content="{esc(b["title"])} by {esc(b["author"])}"><meta name="robots" content="max-image-preview:large">'
 if url=='/':
  shelf=[{**books[i]} for i in featured]
  for item in shelf:
   if item['num']==0:item['samples']=['/assets/pony-ford.webp']+item['samples']
  extra+='<script id="library" type="application/json">'+json.dumps(shelf,ensure_ascii=False)+'</script>'
 if url=='/books/' or detail or 'id="filters"' in body:
  extra+='<script id="library" type="application/json">'+json.dumps(list(books.values()) if not detail else [b],ensure_ascii=False)+'</script>'
 revision="mobile2"
 path.write_text(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#fcf9f1">
<title>{esc(title)} | Discover Visually</title><link rel="canonical" href="{base+url}"><meta name="description" content="{esc(desc)}">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="{base}/assets/shares/{pic}.jpg"><meta name="twitter:card" content="summary_large_image"><meta property="og:url" content="{base+url}">
<link rel="icon" href="/assets/mark.png"><link rel="preload" href="/assets/fonts/manrope.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/assets/homepage.css?v={revision}"><script defer src="/assets/homepage.js?v={revision}"></script>{extra}</head>
<body{' class="publisher"' if url=='/' else ''}><a class="skip" href="#main">Skip to content</a>
{top}
<main id="main">{body}</main><div role="status" id="notice"></div>
{bottom}
</body></html>''')
 path.write_text("\n".join(line.rstrip() for line in path.read_text().splitlines())+"\n")
def img(i,lazy=True):
 b=books[i]
 return f'''<img {'loading="lazy"' if lazy else ''} src="{b['cover']}" alt="{esc(b['title'])} cover">'''
def buy(i,p):
 b=books[i]
 return f'''<a class="buy" href="{b['amazon']}" target="_blank" rel="noopener noreferrer" data-id="{b['id']}" data-place="{p}" aria-label="View {esc(b['title'])} on Amazon (opens in a new tab)">View on Amazon <span>↗</span></a>'''
def art(i):
 b=books[i]
 return f'''<span class="book">{img(i,False)}</span>'''
def spread(i,k=0,priority=False):
 b=books[i];src=b['samples'][k]
 variant=src.replace('.webp','.960.webp')
 responsive=f' srcset="{variant} 960w, {src} 1800w" sizes="(max-width:820px) 90vw, 52vw"' if priority and Path('.'+variant).exists() else ''
 loading='fetchpriority="high"' if priority else 'loading="lazy"'
 return f'''<span class="spread"><img {loading}{responsive} src="{src}" alt="{esc(b['title'])} — {esc(captions[i].split('|')[k])}"></span>'''
def card(i,related=False):
 b=books[i];color=tones.get(i,groups[int(b['categories'][0])][-1])
 return f'''<article class="card" data-num="{i}" data-age="{b['age']}" data-group="{b['categories']}" data-search="{esc((b['title']+' '+b['series']+' '+b['author']+' '+b['description']).lower())}">
 {save(i)}<a href="{b['url']}"><div class="well" style="--tone:{color}"><span class="book">{img(i)}</span></div>
 <small>{b['audience']} · {b['format'].split(' ·')[0]}</small><h3>{b['title']}</h3></a>
 <p>{esc(b['description'])}</p>{'' if related else buy(i,'grid')}
 <a class="more" href="{b['url']+('#inside' if b['samples'] and not related else '')}">{('Look inside' if b['preview']=='Sample pages' else 'Preview') if not related else 'Explore book'} →</a></article>'''
def grid(ids,related=False):return '<div class="grid">'+''.join(card(i,related) for i in ids)+'</div>'
def heading(name,link,label):return f'<div class="sectionhead"><h2>{name}</h2><a class="more" href="{link}">{label} →</a></div>'
bands=['6–7','8–10','11–13','14–17']
def worlds(tag):
 hooks=['For kids who wish they could travel through time.','For kids who take things apart to see how they work.','For kids who always spot the missing clue.','For kids who want to explore every corner of Earth.','For kids who get lost in a good story.','For kids who can’t put their pencils down.','For the older readers on your list.']
 tabs=''.join(f'<button data-band="{x}" aria-pressed="{str(not x).lower()}">{x or "All ages"}</button>' for x in ['']+bands+['Adult'])
 tiles=[]
 for j,(_,name,_,i,c) in enumerate(groups):
  ids=[i]+[k for k,b in books.items() if k!=i and str(j) in b['categories']]
  data=','.join(f"{k}:{books[k]['age']}" for k in ids)
  if tag=='h2':
   attrs=f'data-group="{j}" data-list="{data}" href="{collection(j)}"'
   if j<3:
    label=['Visual<br>History &amp;<br>Nonfiction','Visual<br>Learning &amp;<br>Cross-Sections','Screen-Free<br>Activities'][j]
    tiles.insert(0,f'''<a class="bookmark" {attrs}>
     <span class="stock" aria-hidden="true"></span>
     <img loading="lazy" decoding="async" width="550" height="550" src="/assets/bookmarks/art-{2-j}.webp" alt="">
     <strong>{label}</strong><span class="goldArrow" aria-hidden="true"><svg viewBox="0 0 42 28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M3 14h35M27 3l11 11-11 11"/></svg></span></a>''')
   else:
    tiles.append(f'<a {attrs}>{name.replace("&","&amp;")}</a>')
   continue
  tiles.append(f'''<a class="world" data-group="{j}" data-list="{data}" href="{collection(j)}" style="--tone:{c};--world-name:world-{j}">
  <img class="vista" loading="lazy" decoding="async" src="/assets/minis/world-{i}.webp" alt="">
  <span class="air" aria-hidden="true"><i></i><i></i><i></i></span>
  <span class="fan" aria-hidden="true"></span>
  <span class="wcopy"><strong>{name}</strong><span>{hooks[j]}</span></span>
  <span class="go"><b>{len(ids)} books</b><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></span></a>''')
 if tag=='h2':
  return f'''<section class="wrap block worlds" id="collections"><div class="whead">
  <h2>What lights them <em>up?</em></h2>
  <div role="group" aria-label="Reader age" class="bands" hidden>{tabs}</div></div>
  <div class="bookmarks">{''.join(tiles[:3])}</div>
  <div class="wend"><output aria-live="polite"></output>
   <button class="moreToggle" hidden aria-expanded="false">More to explore</button><a class="explore" href="/collections/">More to explore <span aria-hidden="true">→</span></a>
   {''.join(tiles[3:])}
   <a href="/books/" data-clear>All books →</a></div></section>'''
 return f'''<section class="wrap block worlds" id="collections"><div class="whead"><div><{tag}>What lights them <em>up?</em></{tag}><p>Find a book for the things they can’t stop talking about.</p></div>
 <div role="group" aria-label="Reader age" class="bands" hidden>{tabs}</div></div>
 <div class="atlas">{''.join(tiles)}</div>
 <div class="wend"><output aria-live="polite"></output><a class="more" href="{"/collections/" if tag=="h2" else "/collections/series/"}">{"All interests" if tag=="h2" else "Browse every series"} →</a></div></section>'''
def topics():
 return '<div class="topics">'+''.join(f'<a href="{collection(j)}" style="--tone:{c}"><strong>{name} ↗</strong><img loading="lazy" src="{scene(i)}" alt=""></a>' for j,(_,name,_,i,c) in enumerate(groups))+'</div>'
def controls(n):
 return f'<div class="controls"><button aria-label="Previous">←</button><output aria-live="polite">01 / {n:02}</output><button aria-label="Next">→</button></div>'
featured=[4,13,0,1,2,14]
# Accent, type, and invitation for each featured edition
cues={
 4:('#af4e0b','Visual science','What makes a truck the size of a house move?'),
 13:('#b9472d','Illustrated history','You have 24 hours before Vesuvius erupts.'),
 0:('#884567','Historical fiction','Can Nell get the mail through in time?'),
 1:('#287653','Logic puzzles','Who braided pink flowers into Bandit’s mane?'),
 2:('#365979','Illustrated history','How did a car factory start making planes?'),
 14:('#007985','Logic puzzles','26 missions. Can you find the fleet?')
}
def signatures():
 panels=[]
 for ids,art,tone,line in [
  ([6,34,13],'living/panorama-13','clay','History told from the inside.'),
  ([11,3,1],'scenes/1','pine','Every puzzle hides a mystery.'),
  ([2,4],'scenes/4','blue','See what’s really inside.')]:
  name=books[ids[-1]]['series']
  assert all(i in series[name] for i in ids)
  jackets=''.join(f'<img loading="lazy" decoding="async" src="{books[i]["cover"]}" alt="">' for i in ids)
  panels.append(f'''<a href="{seriesurl(name)}" class="signature {tone}">
   <img class="setting" loading="lazy" src="/assets/{art}.webp" alt="">
   <span class="volumes">{jackets}</span>
   <h3>{name}</h3><span>{line}</span><b>Explore {len(series[name])} books <span aria-hidden="true">→</span></b></a>''')
 return f'''<section id="series" class="block wrap">
 {heading('Our <em>signature</em> series','/collections/series/',f'Explore all {len(series)} series')}
 <div class="seriesNav" hidden><button aria-label="Previous series">←</button><output>01 / 03</output><button aria-label="Next series">→</button></div><div class="trilogy">{''.join(panels)}</div></section>'''

def trials():
 b=books[3]
 pages=''.join(f'<a href="/assets/pages/cat-hotel-case1-{n}.webp" aria-label="Enlarge {label}"><img width="1103" height="1665" loading="lazy" decoding="async" src="/assets/pages/cat-hotel-case1-{n}.webp" alt="{label}"></a>' for n,label in [(8,'Case 1, The Push-Off. Story, suspects and four clues.'),(9,'Lobby map. The teacup is in the Tea Corner at B4.')])
 choices=''.join(f'<button><img loading="lazy" src="/assets/pages/guest-{name.lower()}.webp" width="72" height="72" alt="">{name}</button>' for name in ['Katy','Tango','Luna','Pickles'])
 return f'''<section id="missions" aria-labelledby="caseTitle"><div class="wrap block">
 <div class="caseTitle"><svg class="detective" aria-hidden="true" viewBox="0 0 230 105" fill="none" stroke="currentColor">
 <defs><g id="paw" fill="currentColor" stroke="none"><ellipse rx="8" ry="6"/><ellipse cx="-9" cy="-7" rx="2.8" ry="4"/><ellipse cx="-3" cy="-11" rx="2.8" ry="4"/><ellipse cx="4" cy="-11" rx="2.8" ry="4"/><ellipse cx="10" cy="-6" rx="2.8" ry="4"/></g></defs>
 <use href="#paw" transform="translate(24 79) rotate(45)"/><use href="#paw" transform="translate(56 44) rotate(62)"/><use href="#paw" transform="translate(101 53) rotate(90)"/>
 <g stroke-width="3"><circle cx="158" cy="38" r="31"/><circle cx="158" cy="38" r="26" stroke-width="1"/><path d="M140 37q2-14 16-17M180 60l9 9" stroke-linecap="round"/><rect x="181" y="65" rx="4" width="44" height="11" transform="rotate(42 188 70)"/></g></svg><small><span class="fileTab">Case file 01</span> SudoWHO? · Cat Hotel Mysteries</small><h2 id="caseTitle">Try a <em>mission.</em></h2></div>
 <div class="caseSpread">
 <div class="caseTools" hidden><button aria-pressed="true">Story</button><button aria-pressed="false">Clues</button><button aria-pressed="false">Map</button><button aria-label="Enlarge page">Zoom +</button></div>
 <div class="casePages">{pages}</div>
 <div class="caseNotes" hidden><small>Detective’s notebook</small><h3>Check off each clue</h3>
 <p>“Next to” means one square up, down, left or right, even across a wall.</p><div></div>
 <button class="toMap">Check the map →</button></div></div>
 <div class="caseBrief"><small>Grand Whiskers Hotel</small><h3>Who knocked over the teacup?</h3>
 <p>Place the four guests in your mind. Each row and column holds exactly one guest or the teacup. Other objects don’t count. Only the culprit shares the Tea Corner with the teacup.</p>
 <details><summary>Read the clues and map as text</summary><ol>
 <li>Tango was at the fountain (D3).</li><li>Pickles was next to the red ribbon (E2).</li><li>Katy was in the Living Room (C1, C2, D1 or D2).</li><li>Luna was next to the camera (B5).</li></ol>
 <p>The map has rows A–E and columns 1–5. The Tea Corner covers A4, A5, B4 and B5. The teacup is at B4. “Next to” means one square up, down, left or right, even across a wall.</p></details>
 <div class="caseQuiz" hidden><strong>Choose a suspect</strong><div class="suspects">{choices}</div><div role="status"></div><span class="caseStamp" hidden aria-hidden="true">Case closed! ✓</span>
 <details hidden><summary>See the solution</summary><p>Tango takes D3. That leaves only E1 next to the ribbon for Pickles. With row D and column 1 taken, Katy must be at C2. Luna can’t be at C5 because Katy has row C. That puts Luna at A5, in the Tea Corner!</p></details></div>
 <div class="caseBook" style="--cover-name:cover-3"><a href="{b['url']}">{img(3)}<span>{esc(b['title'])}<strong>Explore the book →</strong></span></a>{buy(3,'mission')}</div></div>
 <dialog id="caseZoom" aria-label="The Push-Off, pages 8 and 9"><div class="caseTools"><button>Clues</button><button>Map</button><button>Zoom +</button><button aria-label="Close preview">✕</button></div><div class="paperView" tabindex="0"></div></dialog>
 </div></section>'''

def showcase(i):
 b=books[i]
 accent,kind,hook=cues[i]
 src='/assets/cut-open-mining-truck.960.webp' if i==4 else f'/assets/living/{i}.webp'
 original='/assets/pony-ford.webp' if i==0 else b['samples'][{4:0,13:3,1:1,2:1,14:2}[i]]
 first=i==featured[0]
 attr='fetchpriority="high" src' if first else 'data-src'
 art_src=f'/assets/living/panorama-{i}.webp'
 mobile_src='/assets/cut-open-mining-truck.640.webp' if i==4 else f'/assets/living/mobile/{i}.webp'
 responsive='srcset' if first else 'data-srcset'
 title=esc(b['title'])
 label='Preview' if i==0 else 'Look inside'
 arrow='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17 17 3M5 3h12v12"/></svg>'
 return f'''<div class="missionSlide" {'' if first else 'hidden'} data-num="{i}" data-accent="{accent}" style="--tint:{b['tone']};--cover-name:cover-{i}">
 <div class="heroArt"><a class="gallery" href="{b['url']}" aria-label="View book · {title}" draggable="false">
 <span class="landscape" aria-hidden="true"><img sizes="(max-width:620px) 100vw, 1100px" {responsive}="/assets/living/mobile/panorama-{i}.webp 680w, {art_src} 1200w" {attr}="{art_src}" alt=""></span>
 <span class="flourish" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
 <span class="jacket"><span class="edge" aria-hidden="true"></span><img {attr}="{b['cover']}" alt="" draggable="false"></span>
 <span class="folio" data-original="{original}"><img sizes="(max-width:620px) 76vw, 900px" {responsive}="{mobile_src} {640 if i==4 else 680}w, {src} {960 if i==4 else 850 if i==0 else 1080}w" {attr}="{src}" alt="" draggable="false"><span class="paperDepth" aria-hidden="true"></span><span class="lens" aria-hidden="true"></span></span>
 </a><a class="inspect" href="{b['url']}#inside" aria-label="{label} · {title}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M6 10h8m-4-4v8"/></svg>{label}</a></div>
 <div class="labelrow"><a href="{b['url']}"><small>{b['audience']} · {kind}</small><h2>{title}</h2><span>{hook}</span></a>{buy(i,'home').replace('<span>↗</span>',arrow)}</div></div>'''
page('/','Screen Off. Mission On. Illustrated books for curious kids','Explore visual history, science, stories and logic puzzles from an independent children’s publisher.',f'''
<section class="mission"><div class="wrap scene">
<div class="missionCopy"><small><i></i> Independent children’s publisher</small>
<h1>Screen Off.<br>Mission <em>On.<svg viewBox="0 0 170 20" aria-hidden="true"><path fill="#ffb616" d="M1 15 Q64 -7 166 7 Q172 9 166 12 Q78 8 6 20Z"/></svg></em></h1>
<p>Illustrated books for kids who want to see how things work, travel through time and solve a good mystery.</p>
<a class="dark" href="/books/">Explore all books <span>→</span></a></div>
<section class="spotlight" aria-label="Featured books" aria-roledescription="carousel">
<div class="displayBooks">
{''.join(map(showcase,featured))}</div>
<div class="deck" hidden><button aria-label="Previous book">←</button><output aria-live="off">01 / 06</output><div id="progress"></div><button id="pause" aria-label="Pause slideshow"></button><button aria-label="Next book">→</button></div>
</section></div></section>{preview(None,buy)}
{worlds('h2')}
{signatures()}
{trials()}
<section class="giftPaper"><div class="wrap block">{heading('Find a gift','/books/?gift=1','Choose by age')}<p>From a first chapter book to a challenge for a seasoned puzzle solver. Pick an age and an interest to see what fits.</p></div></section>
<section class="wrap block studioPaper">{heading('From our studio','/about/','Meet the studio')}<p>We build books around the details kids notice. A clue in a hoofprint. A bakery on a Roman street. A train beneath the pavement.</p><a class="more" href="/reader-list/">Hear about new books →</a></section>''')
def filters(allbooks=False,world=False):
 ranges="".join(f'<option value="{x}">Ages {x}</option>' for x in bands) if world or allbooks else ""
 options=''.join(f'<option value="{j}">{g[1]}</option>' for j,g in enumerate(groups))
 return f'''<form id="filters" hidden><label>Reader age<select id="age"><option value="">All ages</option>{ranges}{''.join(f'<option value="{n}">Age {n}</option>' for n in range(6,18))}<option value="Adult">Adults</option></select></label>
 <label {'' if allbooks else 'hidden'}>Interest<select id="interest"><option value="">All interests</option>{options}</select></label>
 <label>Search<input type="search" placeholder="Title, topic or author" id="query"></label><button type="reset">Reset</button><output aria-live="polite"></output></form>'''
page('/books/','All books','Choose an illustrated book by age, interest or author.',f'''<section class="wrap store"><div id="wizard" hidden></div><div class="storehead"><h1 id="catalog">All <em>books</em></h1><button id="surprise" hidden><svg viewBox="0 0 24 24"><path d="M10 3Q10 11 2 12Q10 12 10 21Q11 12 19 12Q11 11 10 3ZM19 2V8M16 5H22"/></svg>Surprise me</button>{filters(True)}{toolbar()}</div>{shelf()}<div id="wishTools" hidden><button id="sendList">Share wishlist</button><button id="copyList">Copy link</button></div><div id="empty" hidden></div>{grid(books)}{preview(None,buy)}</section>''',14)
page('/collections/','Explore by interest','Find books about history, engineering, mysteries, places and more.',worlds('h1'))
def listing(url,name,ids,desc,color,label,back):
 world=next((f'--world-name:world-{j};' for j in range(len(groups)) if url==collection(j)), '')
 cards=grid(ids)
 page(url,name,desc,f'''<section style="{world}--tone:{color};--scene:url({scene(ids[0])})" class="banner illustrated"><div class="wrap split"><div><a class="more" href="{back}">← {label}</a><h1>{name}</h1><p>{desc}</p></div><div class="stack">{''.join(f'<a href="{books[i]["url"]}">{art(i)}</a>' for i in ids[:3])}</div></div></section>
 <section class="wrap block">{filters(world=True) if world else filters() if len(ids)>3 else ''}{cards}</section>
 <section class="wrap block">{heading('Keep exploring','/books/','All books')}{topics()}</section>''',ids[0])
for j,(_,name,desc,i,color) in enumerate(groups):
 listing(collection(j),name,[i]+[k for k,b in books.items() if k!=i and str(j) in b['categories']],desc,color,'All interests','/collections/')
for url,name,ids in [('children','Books for kids',list(books)[:-2]),('romantasy','Romantasy',[43])]:
 listing('/collections/'+url+'/',name,ids,books[ids[0]]['description'] if len(ids)==1 else 'Find the next book for a curious young reader.','#ffcf98','All interests','/collections/')
for band,nickname,cover,blurb in ages:
 ids=[cover]+[i for i,b in books.items() if i!=cover and fits(b,band)]
 title='Books for ages '+band if band!='Adult' else 'Books for adults'
 page(age_url(band),title+' · '+nickname,blurb,f'''<section class="banner illustrated ageIntro" data-age="{band}" style="--scene:url({scene(cover)});--tone:{books[cover]['tone']}"><div class="wrap split"><div><small>{nickname}</small><h1>{title}</h1><p>{blurb}</p><a class="dark" href="#choices">Explore {len(ids)} {'books' if len(ids)>1 else 'book'} ↓</a></div><div class="stack">{''.join(f'<a href="{books[i]["url"]}">{art(i)}</a>' for i in ids[:3])}</div></div></section>
 <section class="wrap block" id="choices"><div class="ageTabs">{''.join(f'<a href="{age_url(a)}" aria-current="{str(a==band).lower()}">{a}</a>' for a,*_ in ages)}<a href="/books/" data-clear>All ages</a></div>{grid(ids)}</section>''',cover)
links=''
for name,ids in series.items():
 i=ids[0];color=groups[int(books[i]['categories'][0])][4]
 links+=f'<a href="{seriesurl(name)}" style="--tone:{color}"><strong>{name} ↗</strong><img loading="lazy" src="{scene(i)}" alt=""></a>'
 listing(seriesurl(name),name,ids,{'SudoWHO?':'One grid, a handful of suspects and 27 mysteries in each book.','History Hunters':'Explore the past through the people who lived it.','CUT OPEN!':'Find out what’s hidden beneath the surface in detailed illustrated cutaways.'}.get(name,books[i]['description']),color,'All series','/collections/series/')
page('/collections/series/','Book series','Explore every Discover Visually series.',f'<div class="wrap block"><small>From our studio</small><h1>Book series</h1><div class="topics">{links}</div></div>')
for i,b in books.items():
 j=int(b['categories'][0]);tone=tones.get(i,groups[j][4])
 ser=b['series'];name=b['title'];pitch=b['description']
 guide=guides[i]
 more=guide['related']
 assert len(set(more))==3 and i not in more
 labels=captions[i].split('|')
 assert len(labels)==len(b['samples']),name
 faq=''.join(f'<details id="question-{k}" {"open" if k==1 else ""}><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for k,(q,a) in enumerate(guide['answers'],1))
 sample=b['samples']
 galleries=sample or [b['cover']]
 details=''.join(f'<li class="dv-evidence-card">{x}</li>' for x in b['facts'])
 reader=''.join(f'''<a href="{src}" class="slide" {'hidden' if k else ''} aria-label="Enlarge {esc(labels[k])}">{spread(i,k) if sample else art(i)}<span class="sampleTitle">{esc(labels[k])}</span></a>''' for k,src in enumerate(galleries))
 trail=f'<a href="/books/">All books</a> / <a href="{collection(j)}">{groups[j][1]}</a>'+(' / <a href="'+seriesurl(ser)+'">'+ser+'</a>' if ser else '')
 second='<a class="more" href="#inside">Look inside ↓</a>' if b["preview"]=="Sample pages" else '<a class="more" href="#inside">Preview ↓</a>'
 kindle='<a class="more" href="https://www.amazon.com/dp/B0HNT86S29" target="_blank" rel="noopener" data-id="mayflower" data-place="kindle">Kindle edition ↗</a>' if i==20 else ''
 page(b['url'],guide['title'],guide['summary'],f'''
 <div class="detail" id="book" data-book-id="{b['id']}" style="--tone:{tone};--scene:url({scene(i)})">
 <section class="banner illustrated"><div class="wrap split lead"><div class="copy"><small>{trail}</small><h1>{name}</h1><p>{pitch}</p>
 <strong>{b['audience']} · {b['format']}</strong><div class="actions">{buy(i,'hero')}{second}</div><div class="extras">{save(i)}<a href="#faq">Reader FAQ ↓</a><button class="share">Share ↗</button>{'<a href="#try">Try it ↓</a>' if i in activities else ''}</div></div>
 <a href="#inside" class="front" style="--cover-name:cover-{i}">{art(i)}</a></div></section>
 {chapterbar(i,buy,i in activities)}<div class="wrap"><section class="block" id="why"><div class="guideIntro"><div><small>By {esc(b['author'])}</small><h2>What’s inside?</h2></div><p>{esc(guide['summary'])}</p></div><ol class="dv-hero-benefits">{details}</ol></section>
 <section class="block viewer" id="inside" data-num="{i}"><small>{b['preview']} · Tap to enlarge</small><h2>{'Take a closer look.' if sample else name}</h2>
 <div class="pageframe">{reader}</div>{controls(len(sample))}<p class="note">{'Selected spreads from the book.' if b['preview']=='Sample pages' else 'Selected artwork from the studio. The printed layout may differ.' if b['preview']=='Illustration gallery' else 'An illustrated introduction created for this website. The book has its own artwork and layout.'}</p>{preview(i,buy)}</section>
 {('<section id="try" class="block" data-play="'+activities[i]+'"></section>') if i in activities else ''}
 <section class="block readerFAQ" id="faq" aria-labelledby="faqTitle">
 <div><small>Reader FAQ</small><h2 id="faqTitle">Is this the right book?</h2>
 <div class="discuss"><small>{'For your book club' if i==43 else 'Ask your reader'}</small><p>{esc(guide['prompt'])}</p></div></div>
 <div class="answers">{faq}</div></section>
 <section class="block finish">{img(i)}<div><small>{b['author']}</small><h2>{name}</h2><p>{b['audience']} · {b['format']} · English</p><div class="actions">{buy(i,'final')}{kindle}</div></div></section>
 <section class="block" id="related">{heading('More for this reader','/books/','All books')}{grid(more,True)}</section></div>
 <aside hidden>{img(i)}<strong>{name}</strong>{buy(i,'mobile')}</aside></div>''',i,True)
def info(url,title,desc,html):
 page(url,title,desc,f'<article class="wrap block prose"><small>Discover Visually</small><h1>{title}</h1><p>{desc}</p>{html}</article>')
def studio():
 examples=[
  (13,'History','/assets/pompeii-interior-food.960.webp','A Pompeii food counter with jars set into the stone and a menu of Roman dishes','What’s for lunch in AD 79?','It’s easy to picture the eruption. It takes a little more imagination to picture an ordinary afternoon. So we put you at a food counter with a few coins to spend. Flatbread, olives, or a bowl of soup?'),
  (4,'Cutaways','/assets/cut-open-subway.960.webp','A cutaway following the stairs from a city street to the subway tracks and pumps below','How far down can you go?','Start on the sidewalk. Follow the escalator down to the platform, then look beneath the tracks. There’s a pump down there. Once you spot it, you might start wondering where the rain goes.'),
  (3,'Mysteries','/assets/pages/cat-hotel-case1-9.webp','The colorful lobby map from the first Cat Hotel mystery','Why is there a ribbon on the floor?','It looks like a bit of decoration. Then you read Pickles’s clue and that little red ribbon becomes the most important thing in the lobby. We love giving a sharp-eyed reader that moment.')]
 tabs=''.join(f'<input type="radio" name="studio-page" id="proof-{i}" aria-controls="sample-{i}" {"checked" if n==0 else ""}><label for="proof-{i}">{topic}</label>' for n,(i,topic,*_) in enumerate(examples))
 panels=[]
 for n,(i,topic,src,alt,headline,note) in enumerate(examples):
  b=books[i]
  visual=f'<img loading="lazy" src="{src}" alt="{esc(alt)}">'
  if i==3:visual='<img loading="lazy" src="/assets/pages/cat-hotel-case1-8.webp" alt="The Push-Off, four suspects and their clues">'+visual
  panels.append(f'''<div class="proofSheet" id="sample-{i}">
   <a class="openProof" href="{b['url']}#inside" aria-label="Look inside {esc(b['title'])}">{visual}</a>
   <div><small>0{n+1} &nbsp; / &nbsp; {esc(b['title'])}</small><h3>{headline}</h3><p>{note}</p>
   <a class="more" href="{b['url']}">Explore the book →</a></div></div>''')
 return f'''<article class="imprint">
 <section class="worktable"><div class="wrap">
 <div class="welcome"><small><i></i> Discover Visually &nbsp; / &nbsp; Our studio</small>
 <h1>For the kid <br>who says,<br><em>“Wait, look!”</em></h1>
 <p>We’re Discover Visually, an independent children’s publisher. We make illustrated books for that moment when a child turns the page back to show you something you missed.</p>
 <a href="#approach">Meet the people behind the pages <span aria-hidden="true">↓</span></a></div>
 <div class="prints">
 <div class="underPrint" aria-hidden="true"><img src="/assets/cut-open-jet-engine.640.webp" alt=""></div>
 <a class="artPrint" href="{books[0]['url']}"><img fetchpriority="high" src="/assets/studio/0-1.webp" alt="Nell stitching a leather mail carrier by lamplight">
 <span>The Girl Who Rode the Pony Express <b aria-hidden="true">↗︎</b></span></a>
 <div class="chips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
 <div class="pencil" aria-hidden="true"></div>
 </div></div></section>
 <section class="wrap makers" id="approach">
 <div><small>Who we are</small><h2>A small team.<br><em>Big feelings</em> about<br> little details.</h2></div>
 <div><p>Our team includes a high school history teacher, a high school art teacher, and a few more of us who can happily lose an afternoon to a single page.</p>
 <p>Take the lunch counter in our book about Pompeii. What could a child buy there? Where would the afternoon light fall? And how do we fit in a bowl of olives without covering up the coins?</p>
 <p>We put our hearts into these books because we remember what it felt like to be the kid who kept going back to the same picture.</p></div></section>
 <section class="proofs"><div class="wrap"><h2>Look a little <em>closer.</em></h2>
 <fieldset><legend>Choose a page from our books</legend>{tabs}{''.join(panels)}</fieldset></div></section>
 <section class="farewell wrap"><img loading="lazy" width="54" height="54" src="/assets/mark.webp" alt="">
 <h2>We hope you love <em>our books.</em></h2>
 <p>What did your child notice first? We’d love to hear which page they keep coming back to, or what they’d like us to explore next.</p>
 <div class="signoff">With love from the Discover Visually team</div>
 <div class="actions"><a class="dark" href="/books/">Explore our books <span>→</span></a><a class="more" href="mailto:hello@discovervisually.com">Write to the studio</a></div></section>
 </article>'''
page('/about/','Our studio','Meet the people behind Discover Visually, an independent children’s publisher making illustrated history, science and mystery books for curious kids.',studio(),0)
info('/reader-list/','The reader list','Occasional notes for grown-ups about new books and sample pages.',f'''<form action="https://formsubmit.co/hello@discovervisually.com" method="POST"><input type="hidden" name="_next" value="{base}/reader-list/?joined=1"><input type="hidden" name="_subject" value="New Discover Visually Reader List signup"><label>Email address<input name="email" type="email" autocomplete="email" required></label><button class="dark">Join the list →</button></form><p>By joining, you agree to receive book news. You can unsubscribe by email at any time. <a class="more" href="/privacy/">Privacy</a></p>''')
info('/privacy/','Privacy','We use anonymous session counters to understand book views, sample browsing and Amazon clicks on this device.',f'''<p>These counts stay in the current browser session. They contain book and button information and are not sent to an analytics service. Age preferences last for this tab. The last six book visits are stored on this device until you clear history in the recent books section. A shared wishlist link contains the selected book numbers and anyone with that link can see the list. Saved books and your catalogue layout are kept in this browser until you remove them or clear site data.</p><h2>Reader list</h2><p>FormSubmit forwards your email to us if you subscribe. We use it only for book news. To unsubscribe or request deletion, email {contact}.</p><h2>Other services</h2><p>GitHub Pages may process technical data such as IP addresses and request logs for hosting and security. Amazon links open in a new tab. Your activity there is subject to Amazon’s terms and privacy policy.</p>''')
info('/404.html','Page not found','This page may have moved.','<a class="dark" href="/books/">Explore all books →</a>')
Path('sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{base+url}</loc></url>\n' for url in urls)+'</urlset>\n')
