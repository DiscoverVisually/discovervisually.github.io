# Material shared between the static and interactive views.
tags={
4:"machines trucks engines engineering steam watch mechanics stem how things work trains",
13:"volcano eruption pompeii vesuvius romans ancient rome archaeology",
0:"horses pony girl ponies adventure wild west riders mail cowgirl",
1:"horses pony ponies animal detective sudoku farm horse ranch",
2:"ww2 wwii world war 2 history engineering transport",
14:"ships ww2 wwii world war 2 puzzle grids battleship logic naval pacific ocean",
6:"greeks greece mythology spartans ancient school",
9:"greeks greece battle ancient maps",
12:"detective escape prison mystery island",
33:"american presidents usa civil war",
34:"aviation planes disaster airship zeppelin",
20:"pilgrim thanksgiving ocean ship american history decisions adventure",
90:"romans funny soldiers ancient rome kindle ebook",
3:"animals kitten detective sudoku cats hotel",
7:"greek mythology gods detective sudoku ancient",
8:"bible stories christian detective sudoku",
11:"animal badger detective animals sudoku",
28:"usa skyscrapers cities map travel manhattan",
16:"volcano geysers national parks animals bison road trip nature travel wildlife",
64:"forest hedgehog animals nature bedtime",
58:"witch fairy tales story fantasy bakery",
62:"drawing kawaii art doodles chibi crafts",
68:"math maths grade 2 blocks addition subtraction",
42:"finance money teens scams",
43:"romance dragons fantasy adult romantasy"}
activities={1:'ranch',3:'cats',7:'myths',8:'ark',11:'animals',14:'fleet',4:'watch',28:'city',13:'market',20:'voyage'}
def scene(i):return f'/assets/scenes/{i}.webp'
def save(i):
 return f'<button type="button" class="heart" data-save="{i}" aria-label="Save book" aria-pressed="false">♡</button>'
def toolbar():
 return '''<div class="tools"><button id="shelfmode" aria-label="Carousel view" aria-pressed="true" title="Carousel view"><svg viewBox="0 0 24 24"><path d="M1 6h4v12H1zM7 3h10v18H7zM19 6h4v12h-4z"/></svg></button><button id="gridmode" aria-label="Grid view" aria-pressed="false" title="Grid view"><svg viewBox="0 0 24 24"><path d="M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z"/></svg></button></div>'''
def shelf():
 return '''<div id="discovery" hidden role="region" aria-label="Book carousel" aria-roledescription="carousel" tabindex="0">
 <div class="orbit"><div class="wash"></div><svg class="route" viewBox="0 0 1200 360" aria-hidden="true"><path d="M-20 130 Q100 -10 280 60 T670 110 T1220 70 M790 365 Q1000 260 1070 310 T1220 250"/></svg>
 <button class="prev" aria-label="Previous book">←</button><div class="row"></div><button class="next" aria-label="Next book">→</button></div>
 <div class="seek"><output id="position"></output><input type="range" min="1" value="1" aria-label="Select book"><button id="surprise"><img alt="" src="/assets/mark.webp">Surprise me</button></div>
 <div class="picked" aria-live="polite"></div></div>'''
def preview(i,buy):
 return f'''<dialog class="studioReader" aria-label="Book preview">
 <div class="toolbar"><button aria-label="Close">✕</button><button class="mode">Single page</button><button aria-label="Zoom">Zoom +</button><button class="expand" aria-label="Fullscreen">⛶</button>{buy(i,'preview') if i!=None else '<a class="buy" target="_blank" rel="noopener" data-place="preview">View on Amazon ↗</a>'}</div>
 <div class="pan"><div class="leaf"></div></div><div class="readerEnd" hidden></div>
 <div class="controls"><button aria-label="Previous">←</button><div><small class="previewType"></small><output aria-live="polite"></output></div><button aria-label="Next">→</button></div></dialog>'''
