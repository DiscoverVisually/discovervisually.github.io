from html import escape

ages=[
 ('6–7','Little Explorers',64,'Follow a hedgehog through the wild, draw a new world or solve a first logic case. Try reading the clues together.'),
 ('8–10','Curious Minds',1,'For the child who asks one more question. Start with a visual mystery, a machine in cross section or a ride across the American West.'),
 ('11–13','Young Adventurers',13,'Walk through Pompeii, untangle a grid of clues or see a city change across centuries. Pick a story to follow or a challenge to solve.'),
 ('14–17','Independent Thinkers',34,'Explore real decisions in history, engineering and everyday money. Start with a first-person account or follow the details of a technical drawing.'),
 ('Adult','Grown-Up Readers',43,'A place to keep track of the stories, characters and imaginary worlds you want to revisit.')]
def age_url(a):return '/collections/ages-'+a.replace('–','-').lower()+'/'
def fits(b,a):
 if 'Adult' in [a,b['age']]:return a==b['age']
 lo,hi=map(int,a.split('–'))
 v=b['age'].rstrip('+').split('–')
 return int(v[0])<=hi and (int(v[1]) if len(v)>1 else 17)>=lo

def chrome(books,groups,series,seriesurl,brand,contact):
 def menu_link(url,name,i):
  return f'<a href="{url}" data-pick="{i}">{escape(name)}</a>'
 cats=''.join(menu_link('/collections/'+slug+'/',name,i).replace('<a ',f'<a data-art="/assets/minis/world-{i}.webp" ') for slug,name,_,i,_ in groups)
 runs=''.join(menu_link(seriesurl(name),name,ids[0]) for name,ids in series.items())
 byage=''.join(f'<a href="{age_url(a)}" data-pick="{i}"><b>{a if a=="Adult" else "Ages "+a}</b> {name}</a>' for a,name,i,_ in ages)
 def drop(key,label,contents):
  return f'<div class="drop"><button aria-expanded="false" aria-controls="panel-{key}">{label}</button><div class="panel" id="panel-{key}" hidden>{contents}</div></div>'
 spotlight='<a class="navPick" href="/books/cut-open.html"><img alt="" loading="lazy" src="/assets/covers/4.jpg"><span><small>Explore a book</small><strong>CUT OPEN!</strong><span>See how things work.</span></span></a>'
 search='<button class="find" aria-label="Search books" aria-haspopup="dialog"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg></button>'
 gift='<a class="gift" href="/books/?gift=1">Find a gift</a>'
 header=f'''<header><div class="wrap bar">{brand}
 <nav id="nav" aria-label="Main"><button class="find mobileFind">Search by title, topic or age</button>
 {drop("books","Books",f'<div><a class="navAll" href="/books/">All books →</a>{cats}<a href="/collections/">All interests →</a></div><div class="popular"><small>Popular series</small>{runs}</div>'+spotlight)}
 {drop("ages","By age",'<div>'+byage+'</div>')}
 {drop("series","Series",'<div>'+runs+'<a class="navAll" href="/collections/series/">All series →</a></div>')}
 <a href="/about/">Our studio</a><a class="saved" href="/books/?saved=1">♡ Saved</a>
 <div class="mobileEnd">{gift}<div class="historyRow"></div></div></nav>
 {search}{gift}<button id="menu" aria-label="Toggle navigation" aria-controls="nav" aria-expanded="false">☰</button></div>
 <div id="shopping" hidden><button aria-label="Clear age preference"></button></div></header>
 <noscript><div class="wrap"><a href="/books/">All books</a> · <a href="/collections/">Interests</a> · <a href="/collections/series/">Series</a></div></noscript>'''
 # Decorative line drawing of an open book and the publisher's cube.
 drawing='''<svg class="endArt" aria-hidden="true" viewBox="0 0 250 120" fill="none" stroke="#ffd574" stroke-width="2" stroke-linejoin="round"><path d="M125 97Q87 67 21 75L8 105Q81 92 125 112Q169 92 242 105L229 75Q163 67 125 97ZM125 97v15M24 89Q85 79 125 106Q165 79 226 89M34 75l9-21q50 7 82 43 32-36 82-43l9 21"/><path d="M125 9l21 12v24l-21 12-21-12V21zM104 21l21 12 21-12m-21 12v24M62 15v20M52 25h20m113 6h16m-8-8v16"/><circle cx="81" cy="47" r="3"/><circle cx="166" cy="14" r="3"/></svg>'''
 footer=f'''<section class="wrap recently" hidden><div class="sectionhead"><h2>Pick up where you left off.</h2><button class="more" id="forget">Clear history</button></div><div class="historyRow"></div></section>
 <footer><div class="wrap"><div class="closing"><h2>Curiosity doesn’t have a <em>last page.</em></h2>{drawing}</div>
 <div class="footLinks"><div><strong>Interests</strong>{cats}</div><div><strong>By age</strong>{byage}</div><div><strong>Series</strong>{runs}</div><div><strong>Our studio</strong><a href="/about/">About us</a><a href="/books/">All books</a><a href="/books/?gift=1">Find a gift</a><a href="/books/?saved=1">Saved books</a><a href="/reader-list/">Reader list</a>{contact}</div></div>
 <div class="bar">{brand}<span>© Discover Visually</span><a href="/privacy/">Privacy</a></div></div></footer>
 <dialog id="finder" aria-label="Search books"><div class="lookup"><input id="lookup" type="search" aria-label="Title, topic or reader age" placeholder="Try horses, Rome or age 9"><button aria-label="Close search">✕</button></div><div class="resultInfo" role="status"></div><div class="results"></div></dialog>'''
 return header,footer

def chapterbar(i,buy,play):
 links=[('book','Overview'),('inside','Inside the book')]+([('try','Try it')] if play else [])+[('faq','FAQ'),('related','Related books')]
 return '<div class="chapters" role="navigation" aria-label="On this page"><div class="wrap"><div>'+''.join(f'<a href="#{key}">{name}</a>' for key,name in links)+'</div>'+buy(i,'chapters')+'</div></div>'
