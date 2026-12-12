"""Editorial copy for each US edition. Fields are separated by |.
ID, search title, short description, reading prompt, then question/answer pairs.
The final line lists the three closest reads in editorial order.
"""
from pathlib import Path

guides = {}
for block in Path(__file__).with_name('reader_guides.txt').read_text(encoding='utf8').strip().split('\n\n'):
    head, summary, prompt, *questions, related = block.splitlines()
    num, title = head.split('|')
    answers = [line.split('|') for line in questions]
    assert len(answers) >= 3 and all(len(pair) == 2 and all(pair) for pair in answers), title
    assert int(num) not in guides
    guides[int(num)] = dict(title=title, summary=summary, prompt=prompt,
                            answers=answers, related=list(map(int,related.split())))

# In the same order as the preview files in catalog.py.
captions = {
 4: 'Inside a giant mining truck|The parts of a jet engine|A cutaway of the Colosseum|A subway beneath the street|Water flowing through Hoover Dam|Inside an MRI scanner',
 13: 'A market morning on Lucia’s street|A Roman home from the atrium to the kitchen|Food in ancient Pompeii|The eruption cloud above Vesuvius|What archaeologists found under the ash',
 0: 'A rider arriving at a snowy station|Nell and the leather mail carrier',
 1: 'Horse suspects and a grid of ranch landmarks|Horse markings and the next set of clues|A new mystery on the ranch map',
 2: 'An illustrated view of Mulberry Harbour|The assembly line at Willow Run|Life underground during the Blitz',
 14: 'The reader’s registration card|Learning the grid in the training room|Code Name AF and its logic grid|The Tokyo Express puzzle|The final sample mission and its clues',
 6: 'A young runner and the road through the pass|Scenes from everyday life in ancient Sparta',
 9: 'Trace a journey from Macedonia|Design a map legend',
 12: 'A map of Alcatraz Island|Mealtimes inside the prison|Evidence from the cell wall|Reconstructing the night of the escape',
 33: 'The messenger’s first day in Washington|News from Fort Sumter|Maps of Gettysburg|Freedom reaches Richmond|The words of the Gettysburg Address',
 34: 'The age of airships|Plotting a course at sea|Systems inside the airship|The fire at Lakehurst',
 20: 'Watching the coast disappear|Choosing a keepsake for the voyage',
 90: 'Imagine the journey through Cato’s eyes|Count the days to the farm',
 3: 'The mystery of the midnight piano|Match three hotel guests to their rooms',
 7: 'A trail of backward hoofprints|Find a seat for Hermes',
 8: 'Matching animals at the ark|Put three animals in order',
 11: 'The Honey Thief and the cottage map|The Pink Badger and the burrow area map|The Stolen Carrot and the garden grid',
 28: 'Hudson arrives in 1609|Protest in colonial New York|The underground city|Connections between boroughs|New York’s modern skyline',
 16: 'The river winding through bison country|A family exploring Yellowstone’s geysers',
 64: 'Meet a newborn hedgehog|Listen to the world around Pippin',
 58: 'Dorothy’s side of the story|Try telling the tale from the roof',
 62: 'Sketch a character from a circle|Redraw a character using squares',
 68: 'Make 25 with blocks|Add seven more blocks',
 42: 'A free trial with a monthly price|Calculate a year of payments',
 43: 'Contents of the yearbook|The roots of fantasy romance|Fae courts|Dragons and war colleges|Witches and forced proximity'
}

def schema(book, base, category, series_url):
    url = base + book['url']
    publisher = {'@type':'Organization','@id':base+'/#publisher','name':'Discover Visually',
                 'url':base+'/', 'logo':base+'/assets/mark.png'}
    people = [({'@type':'Person','name':a} if a=='Cole Walker' else publisher)
              for a in book['author'].split(' & ')]
    data = {'@context':'https://schema.org','@type':'Book','@id':url+'#book',
            'name':book['title'], 'author':people, 'publisher':publisher,
            'description':guides[book['num']]['summary'], 'inLanguage':'en',
            'url':url, 'mainEntityOfPage':url, 'image':base+book['cover'],
            'sameAs':book['amazon'], 'identifier':{'@type':'PropertyValue',
            'propertyID':'ASIN','value':book['amazon'].split('/')[-1]},
            'bookFormat':'https://schema.org/'+('EBook' if book['format'].startswith('Kindle') else 'Paperback'),
            'audience':{'@type':'Audience','audienceType':book['audience']},
            'about':category[0]}
    if ' pages' in book['format']:
        data['numberOfPages'] = int(book['format'].split()[-2])
    path = [('All books','/books/'),category]
    if book['series']:
        data['isPartOf']={'@type':'BookSeries','name':book['series'],'url':base+series_url}
        path.append((book['series'],series_url))
    path.append((book['title'],book['url']))
    trail = {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':n,'name':name,'item':base+link}
        for n,(name,link) in enumerate(path,1)]}
    return data, trail
