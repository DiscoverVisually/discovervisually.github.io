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
 books[i]=dict(id=key,url='/books/'+key+'.html',amazon='https://www.amazon.com/dp/'+asin,cover=f'/assets/covers/{i}.jpg',title=name,age=age,audience='Ages '+age if age!='Adult' else 'Adult readers',categories=cats,series=ser,description=pitch,facts=facts,samples=spreads,author=by,format=f'Paperback · {pages} pages' if pages else 'Kindle eBook')
Path('assets/catalog-data.js').write_text('window.DV_BOOKS = '+json.dumps(list(books.values()),ensure_ascii=False,indent=2)+';\n')
brand='<a class="brand" href="/"><img src="/favicon.svg" width="38" height="38" alt="">Discover Visually</a>'
nav='<a href="/books/">All books</a><a href="/collections/">Interests</a><a href="/collections/series/">Series</a><a href="/about/">Our studio</a>'
gift='<a class="gift" href="/books/?gift=1">Find a gift ↗</a>'
contact='<a href="mailto:hello@discovervisually.com">hello@discovervisually.com</a>'
def page(url,title,desc,body,pic=4,detail=False):
 if url!='/404.html':urls.append(url)
 b=books[pic]
 path=Path('.'+url+('index.html' if url.endswith('/') else ''))
 path.parent.mkdir(exist_ok=True,parents=True)
 extra=''
 if detail:
  data={'@context':'https://schema.org','@type':'Book','name':b['title'],'author':[{'@type':'Person' if a=='Cole Walker' else 'Organization','name':a} for a in b['author'].split(' & ')],'image':base+b['cover'],'url':base+url,'sameAs':b['amazon'],'description':desc,'inLanguage':'en'}
  extra='<script type="application/ld+json">'+json.dumps(data)+'</script>'
 path.write_text(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | Discover Visually</title><link rel="canonical" href="{base+url}"><meta name="description" content="{esc(desc)}">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="{base+b['cover']}"><meta property="og:url" content="{base+url}">
<link rel="icon" href="/favicon.svg"><link rel="preload" href="/assets/fonts/manrope.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/assets/homepage.css?v=open1"><script defer src="/assets/homepage.js?v=open1"></script>{extra}</head>
<body><a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar">{brand}<nav id="nav">{nav}</nav>{gift}<button id="menu" aria-label="Toggle navigation" aria-controls="nav" aria-expanded="false">☰</button></div></header>
<main id="main">{body}</main>
<footer><div class="wrap"><div class="bar">{brand}{nav}</div><div class="bar"><span>© Discover Visually</span>{contact}<a href="/reader-list/">Reader list</a><a href="/privacy/">Privacy</a></div></div></footer>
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
 return f'''<span class="spread"><img {loading}{responsive} src="{src}" alt="{esc(b['title'])}, sample {k+1}"></span>'''
def card(i,related=False):
 b=books[i];color=tones.get(i,groups[int(b['categories'][0])][-1])
 return f'''<article class="card" data-age="{b['age']}" data-group="{b['categories']}" data-search="{esc((b['title']+' '+b['series']+' '+b['author']+' '+b['description']).lower())}">
 <a href="{b['url']}"><div class="well" style="--tone:{color}"><span class="book">{img(i)}</span></div>
 <small>{b['audience']} · {b['format'].split(' ·')[0]}</small><h3>{b['title']}</h3></a>
 {'' if related else '<p>'+b['description']+'</p>'+buy(i,'grid')}
 <a class="more" href="{b['url']+('#inside' if b['samples'] and not related else '')}">{'Look inside' if b['samples'] and not related else 'Explore book'} →</a></article>'''
def grid(ids,related=False):return '<div class="grid">'+''.join(card(i,related) for i in ids)+'</div>'
def heading(name,link,label):return f'<div class="sectionhead"><h2>{name}</h2><a class="more" href="{link}">{label} →</a></div>'
def topics():
 return '<div class="topics">'+''.join(f'<a href="{collection(j)}" style="--tone:{c}"><strong>{name} ↗</strong>{img(i)}</a>' for j,(_,name,_,i,c) in enumerate(groups))+'</div>'
def controls(n):
 return f'<div class="controls"><button aria-label="Previous">←</button><output aria-live="polite">01 / {n:02}</output><button aria-label="Next">→</button></div>'
def carousel(i):
 b=books[i];sample=b['samples']
 return f'''<div class="slide" {'hidden' if i!=4 else ''}><a class="stage" href="{b['url']+('#inside' if sample else '')}">{spread(i,priority=i==4) if sample else art(i)}</a><div class="caption"><div><small>{b['audience']}</small><h3><a href="{b['url']}">{b['title']}</a></h3></div>{buy(i,'home')}</div></div>'''
featured=[4,13,0,1,2,14]
page('/','Illustrated books for curious kids','Explore visual history, science, stories and logic puzzles from an independent children’s publisher.',f'''
<section class="wrap hero"><div class="intro"><small><i></i> Independent children’s publisher</small>
<h1>Curiosity <br>looks good <br>on <em>paper.</em></h1>
<p>Illustrated books for kids who want to see how things work, travel through time and solve a good mystery.</p>
<a class="dark" href="/books/">Explore all books <span>→</span></a></div>
<div class="show" data-carousel>{''.join(map(carousel,featured))}{controls(6)}</div></section>
<section class="wrap block" id="collections">{heading('What do they love?','/collections/','All interests')}{topics()}</section>
<section class="wrap block">{heading('Six to start with','/books/','All 25 books')}{grid(featured)}</section>
<section class="feature"><div class="wrap split"><a href="{books[13]['url']}#inside">{spread(13)}</a><div><small>Inside Pompeii · History Hunters</small><h2>What’s for lunch in AD 79?</h2><p>Join Lucia in the market. How many different foods can you spot before you turn the page?</p><a class="dark" href="{books[13]['url']}#inside">Look inside Pompeii →</a></div></div></section>
<section class="wrap block">{heading('Find a gift','/books/?gift=1','Choose by age')}<p>From a first chapter book to a challenge for a seasoned puzzle solver. Pick an age and an interest to see what fits.</p></section>
<section class="wrap block">{heading('From our studio','/about/','Meet the studio')}<p>We build books around the details kids notice. A clue in a hoofprint. A bakery on a Roman street. A train beneath the pavement.</p><a class="more" href="/reader-list/">Hear about new books →</a></section>''')
def filters(allbooks=False):
 options=''.join(f'<option value="{j}">{g[1]}</option>' for j,g in enumerate(groups))
 return f'''<form id="filters" hidden><label>Reader age<select id="age"><option value="">All ages</option>{''.join(f'<option value="{n}">Age {n}</option>' for n in range(6,18))}<option value="Adult">Adults</option></select></label>
 <label {'' if allbooks else 'hidden'}>Interest<select id="interest"><option value="">All interests</option>{options}</select></label>
 <label>Search<input type="search" placeholder="Title, topic or author" id="query"></label><button type="reset">Reset</button><output aria-live="polite"></output></form>'''
page('/books/','All books','Choose an illustrated book by age, interest or author.',f'<div class="wrap block"><small>Discover Visually · 25 titles</small><h1 id="catalog">All books</h1>{filters(True)}{grid(books)}</div>')
page('/collections/','Explore by interest','Find books about history, engineering, mysteries, places and more.',f'<section class="wrap block"><small>Browse by interest</small><h1>What do they love?</h1>{topics()}<p><a class="more" href="/collections/series/">Browse every series →</a></p></section>')
def listing(url,name,ids,desc,color,label,back):
 cards=grid(ids)
 page(url,name,desc,f'''<section style="--tone:{color}" class="banner"><div class="wrap split"><div><a class="more" href="{back}">← {label}</a><h1>{name}</h1><p>{desc}</p></div><div class="stack">{''.join(f'<a href="{books[i]["url"]}">{art(i)}</a>' for i in ids[:3])}</div></div></section>
 <section class="wrap block">{filters() if len(ids)>3 else ''}{cards}</section>
 <section class="wrap block">{heading('Keep exploring','/books/','All books')}{topics()}</section>''',ids[0])
for j,(_,name,desc,i,color) in enumerate(groups):
 listing(collection(j),name,[i]+[k for k,b in books.items() if k!=i and str(j) in b['categories']],desc,color,'All interests','/collections/')
for url,name,ids in [('children','Books for kids',list(books)[:-2]),('romantasy','Romantasy',[43])]:
 listing('/collections/'+url+'/',name,ids,books[ids[0]]['description'] if len(ids)==1 else 'Find the next book for a curious young reader.','#ffcf98','All interests','/collections/')
links=''
for name,ids in series.items():
 i=ids[0];color=groups[int(books[i]['categories'][0])][4]
 links+=f'<a href="{seriesurl(name)}" style="--tone:{color}"><strong>{name} ↗</strong>{img(i)}</a>'
 listing(seriesurl(name),name,ids,{'SudoWHO?':'One grid, a handful of suspects and 27 mysteries in each book.','History Hunters':'Explore the past through the people who lived it.','CUT OPEN!':'Find out what’s hidden beneath the surface in detailed illustrated cutaways.'}.get(name,books[i]['description']),color,'All series','/collections/series/')
page('/collections/series/','Book series','Explore every Discover Visually series.',f'<div class="wrap block"><small>From our studio</small><h1>Book series</h1><div class="topics">{links}</div></div>')
for i,b in books.items():
 j=int(b['categories'][0]);tone=tones.get(i,groups[j][4])
 ser=b['series'];name=b['title'];pitch=b['description']
 more=[k for k in books if k!=i]
 more.sort(key=lambda k:(not (ser and ser==books[k]['series']),not set(b['categories']).intersection(books[k]['categories']),books[k]['age']!=b['age']))
 sample=b['samples']
 galleries=sample or [b['cover']]
 details=''.join(f'<li class="dv-evidence-card">{x}</li>' for x in b['facts'])
 reader=''.join(f'''<a href="{src}" class="slide" {'hidden' if k else ''} aria-label="Enlarge image {k+1}">{spread(i,k) if sample else art(i)}</a>''' for k,src in enumerate(galleries))
 trail=f'<a href="{collection(j)}">{groups[j][1]}</a>'+(' / <a href="'+seriesurl(ser)+'">'+ser+'</a>' if ser else '')
 second='<a class="more" href="#inside">Look inside ↓</a>' if sample else '<a class="more" href="#why">Discover more ↓</a>'
 kindle='<a class="more" href="https://www.amazon.com/dp/B0HNT86S29" target="_blank" rel="noopener" data-id="mayflower" data-place="kindle">Kindle edition ↗</a>' if i==20 else ''
 page(b['url'],name,pitch,f'''
 <div class="detail" data-book-id="{b['id']}" style="--tone:{tone}">
 <section class="banner"><div class="wrap split lead"><div class="copy"><small>{trail}</small><h1>{name}</h1><p>{pitch}</p>
 <strong>{b['audience']} · {b['format']}</strong><div class="actions">{buy(i,'hero')}{second}</div></div>
 <a href="#inside" class="front">{art(i)}</a></div></section>
 <div class="wrap"><section class="block" id="why"><small>{b['author']}</small><h2>What’s inside?</h2><ol class="dv-hero-benefits">{details}</ol></section>
 <section class="block viewer" id="inside" data-carousel><small>{'Sample pages' if sample else 'Cover detail'} · Tap to enlarge</small><h2>{'Take a closer look.' if sample else name}</h2>
 {reader}{controls(len(sample)) if sample else ''}<dialog aria-label="Image viewer"><div class="toolbar"><button aria-label="Close">✕</button><button aria-label="Zoom">Zoom +</button>{controls(len(galleries)) if sample else ''}{buy(i,'preview')}</div><div class="pan"><img alt="{esc(name)}"></div></dialog></section>
 <section class="block finish">{img(i)}<div><small>{b['author']}</small><h2>{name}</h2><p>{b['audience']} · {b['format']} · English</p><div class="actions">{buy(i,'final')}{kindle}</div></div></section>
 <section class="block">{heading('Keep exploring','/books/','All books')}{grid(more[:3],True)}</section></div>
 <aside hidden>{img(i)}<strong>{name}</strong>{buy(i,'mobile')}</aside></div>''',i,True)
def info(url,title,desc,html):
 page(url,title,desc,f'<article class="wrap block prose"><small>Discover Visually</small><h1>{title}</h1><p>{desc}</p>{html}</article>')
info('/about/','Our studio','Discover Visually is an independent publisher of illustrated books for curious kids and the people who read with them.',f'''{spread(4)}<h2 id="approach">Start with a question.</h2><p>How does a truck carry a mountain of rock? A cutaway lets a reader follow the answer from the engine to the wheels. In a history book, the way in might be a shopping list from a market in Pompeii.</p><h2>Meet our books.</h2><p>Cole Walker brings young readers into the past through stories, maps and decisions. Discover Visually explores science, nature and the logic behind a good mystery.</p><a class="dark" href="/books/">Explore the books →</a><p>Write to us at {contact}.</p>''')
info('/reader-list/','The reader list','Occasional notes for grown-ups about new books and sample pages.',f'''<form action="https://formsubmit.co/hello@discovervisually.com" method="POST"><input type="hidden" name="_next" value="{base}/reader-list/?joined=1"><input type="hidden" name="_subject" value="New Discover Visually Reader List signup"><label>Email address<input name="email" type="email" autocomplete="email" required></label><button class="dark">Join the list →</button></form><p>By joining, you agree to receive book news. You can unsubscribe by email at any time. <a class="more" href="/privacy/">Privacy</a></p>''')
info('/privacy/','Privacy','We use anonymous session counters to understand book views, sample browsing and Amazon clicks on this device.',f'''<p>These counts stay in the current browser session. They contain book and button information and are not sent to an analytics service. Age and interest filters run locally.</p><h2>Reader list</h2><p>FormSubmit forwards your email to us if you subscribe. We use it only for book news. To unsubscribe or request deletion, email {contact}.</p><h2>Other services</h2><p>GitHub Pages may process technical data such as IP addresses and request logs for hosting and security. Amazon links open in a new tab. Your activity there is subject to Amazon’s terms and privacy policy.</p>''')
info('/404.html','Page not found','This page may have moved.','<a class="dark" href="/books/">Explore all books →</a>')
Path('sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{base+url}</loc></url>\n' for url in urls)+'</urlset>\n')
