"""Periodify story notes: one per (country, decade), each paraphrased from the Wikipedia summary it cites
(tools/sources.json, fetched by tools/fetch-sources.py). A slot is left out, and shown on the site as not yet
researched, when its source says nothing about that decade. Writes data/notes.json."""
import json

NOTES = {
    'United States of America': {
        1900: ("Ragtime's syncopated, “ragged” rhythm, born in African American communities, was at the height of its popularity, and Scott Joplin was its best-known composer.",
               "Joplin made his name with rags such as “Maple Leaf Rag” and “The Entertainer”; James Scott and Joseph Lamb also wrote in the style."),
        1910: ("American popular song was largely written and sold by Tin Pan Alley, the publishers and songwriters gathered on West 28th Street in Manhattan.",
               "The name first meant one block of 28th Street between Fifth and Sixth Avenues, and came to stand for the business that dominated the country's popular music in the late 19th and early 20th centuries."),
        1920: ("The Jazz Age began: jazz, born in New Orleans mainly out of African American culture, and its dances found an audience far beyond the United States.",
               "The period ran from 1920 into the early 1930s, and jazz became part of wider cultural change whose influence lasted long after it."),
        1930: ("Swing, a danceable big-band style of jazz, grew out of the early 1930s and took over American popular music from the middle of the decade.",
               "Bandleaders such as Fletcher Henderson and Benny Goodman led the swing era, roughly 1935 to 1946, when soloists improvised over arranged melodies and dancers did the Lindy Hop."),
        1940: ("Bebop, a fast and harmonically restless style of jazz built for virtuoso improvisation, took shape in the early to mid-1940s.",
               "It moved through rapid chord changes and key changes, with angular melodies and substitute chords."),
        1950: ("Rock and roll, blending rhythm and blues with gospel, jazz, boogie-woogie, country and other styles, got its name in 1954.",
               "Its roots run back through blues records of the 1920s and country records of the 1930s; the genre itself took shape in the late 1940s and early 1950s."),
        1960: ("Motown, the Detroit label Berry Gordy founded as Tamla Records in 1959, was incorporated as the Motown Record Corporation in 1960.",
               "Its name joins “motor” and “town”, a nickname for Detroit, then the centre of the American car industry."),
        1970: ("Disco, a dance music and subculture that grew out of American urban nightlife at the end of the 1960s, was built on a four-on-the-floor beat.",
               "Its sound brought together syncopated basslines, strings, horns, electric pianos, synthesizers and electric rhythm guitars."),
        1980: ("Hip-hop's “golden age” began in the late 1980s, building on the advances of the middle of the decade with experimental music and eclectic sampling.",
               "The period, running into the mid-1990s, is remembered for its variety, invention and influence on the genre's growth and mainstream success."),
        1990: ("Grunge, an alternative rock from Washington State, above all Seattle and Olympia, fused punk and heavy metal with distorted guitars and inward-looking lyrics.",
               "It had emerged in the mid-1980s and drew on indie rock bands such as Sonic Youth, Pixies and Dinosaur Jr."),
        2000: ("As hip-hop spread beyond New York, Southern cities such as Atlanta, Houston, New Orleans, Miami and Memphis became hubs with a bass-heavy sound of their own.",
               "Southern hip-hop leaned on live or synthesized instruments rather than sampling, and on chants and heavily processed singing."),
        2010: ("Trap, a hip-hop style from the Southern United States named after the Atlanta “trap house”, builds minimal beats from synthesized drums, skittering hi-hats and long, booming 808 kicks.",
               "Its modern sound had emerged by 1999; the word turns up in lyrics from 1991."),
    },
    'Japan': {
        1920: ("Ryūkōka, the name now given to Japanese popular music from the late 1920s to the early 1960s, took some of its roots from Western classical music.",
               "Sung legato rather than with the ornamented kobushi technique, it later divided into enka and Japanese pops."),
        1950: ("Kayōkyoku, which The Japan Times called “standard Japanese pop” or “Shōwa-era pop”, was the popular music that later became the base of J-pop.", ''),
        1960: ("Group Sounds bands fused Western rock with Japanese kayōkyoku and became popular in the mid to late 1960s.",
               "Their production techniques are regarded as pioneering for modern Japanese popular music."),
        1970: ("Happy End, the folk rock band of Haruomi Hosono, Takashi Matsumoto, Eiichi Ohtaki and Shigeru Suzuki (1969–1972), sounded avant-garde to most listeners at the time.",
               "They are credited with laying the foundation for Japanese rock."),
        1980: ("City pop, a loose blend of funk, disco, R&B, AOR and soft rock that emerged in the mid-1970s, peaked in the 1980s alongside Japan's economic boom.",
               "It was tied to new technology: the Walkman, cars with cassette decks and FM stereo, and electronic instruments."),
        1990: ("Shibuya-kei, an indie scene from Tokyo in the late 1980s and early 1990s, built pop out of quotation and sampling, drawing especially on 1960s Western pop.",
               "Its musicians often sounded nothing alike; what they shared was a taste for kitsch, fusion and artifice."),
        2000: ("J-pop, known in Japan simply as “pops”, had entered the mainstream in the 1990s and replaced kayōkyoku as the name for Japanese popular music.",
               "It draws both on traditional Japanese music and on global pop and rock of the 1960s."),
        2010: ("Vocaloid, a singing-voice synthesizer first sold in 2004, came out of research by Yamaha and Pompeu Fabra University in Barcelona.",
               "Songs written for it became a style of their own; later acts are described as blending J-pop with Vocaloid music."),
        2020: ("Yoasobi, the duo of producer Ayase and singer Ikura formed in 2019, turns short stories into songs under the slogan “novel into music”.",
               "Their fast, intricately built songs are often described as a blend of J-pop and Vocaloid music."),
    },
    'India': {
        1900: ("Gauhar Jaan of Kolkata, known as the “gramophone girl”, became India's first celebrity singer and was among the first recorded on 78 rpm discs, around 1902.", ''),
        1940: ("The film songs of this period are playback songs: a singer records the song, and an actor lip-syncs it on screen, so the voice is heard but never seen.",
               "The singer is told the emotional situation of the scene so the voice can carry it."),
        1960: ("The composer duo Shankar–Jaikishan, working from 1949 to 1971, brought a new orchestral richness to Hindi film music across 136 films.",
               "They wrote for singers including Mukesh, Mohammed Rafi, Lata Mangeshkar, Asha Bhosle and Kishore Kumar, often with the lyricist Shailendra."),
        1970: ("R. D. Burman, nicknamed Pancham, scored 331 films between the 1960s and the 1990s and is counted among the greatest Hindi film composers.",
               "He worked above all with Kishore Kumar, Lata Mangeshkar, Asha Bhosle and Mohammed Rafi, and with lyricists such as Gulzar and Anand Bakshi."),
        2000: ("A. R. Rahman, composing mainly for Tamil and Hindi cinema, won two Academy Awards and two Grammy Awards among many honours.",
               "The Government of India awarded him the Padma Bhushan in 2010."),
        1950: ("Hindi film songs, born of the song-and-dance routines of Indian cinema, make up the greater part of Indian popular music.",
               "They draw on classical and modern sources alike and are part of everyday life across North India, heard in markets, shops, buses and trains."),
        1980: ("Bappi Lahiri popularised synthesised disco in Indian film music and was among its most popular composers through the 1980s and 1990s.",
               "He scored hits in Hindi, Telugu and Bengali films, and often sang his own songs."),
        1990: ("Indipop is pop music made in India apart from film soundtracks, though it stays closely linked to cinema.",
               "It is also tied to Pakistani pop and to the Asian Underground scene in Britain."),
        2010: ("Indian hip-hop, often called desi hip-hop or DHH, combines hip-hop with the influences of the Indian subcontinent.",
               "The term “desi hip-hop” comes from the rapper Bohemia; “desi” refers to the South Asian diaspora."),
        2020: ("Arijit Singh, who rose as a playback singer, is described by critics as one of the most influential and commercially successful voices in Indian music.",
               "He is known for an emotive style across many genres."),
    },
    'United Kingdom': {
        1900: ("Music hall, the mix of popular songs, comedy and speciality acts that was Britain's best-loved stage entertainment, was in its last years before the First World War.",
               "After 1918 the halls rebranded their shows as variety."),
        1910: ("“It's a Long Way to Tipperary”, a music hall song, was first performed in 1912 by Jack Judge and credited to Judge and Harry Williams.",
               "Who really wrote it has long been disputed."),
        1920: ("Popular jazz and dance music took shape in Britain's dance halls and hotel ballrooms: the British dance band, through the 1920s and 1930s.", ''),
        1930: ("The crooner and dance-band guitarist Al Bowlly was Britain's most popular singer for most of the 1930s.",
               "He recorded more than a thousand songs, heard by millions in Britain and beyond, and found success in the United States too."),
        1940: ("Vera Lynn, the “Forces' Sweetheart”, sang to Britain through the Second World War, on the radio and at outdoor concerts for troops in Egypt, India and Burma.", ''),
        1950: ("Skiffle is a folk music drawing on American folk, blues, country, bluegrass and jazz, played on a mix of shop-bought and homemade instruments.", ''),
        1960: ("In the mid-1960s British rock and pop acts, led by the Beatles and the Rolling Stones, became hugely popular in the United States: the British Invasion.",
               "Solo artists such as Donovan and Dusty Springfield were part of it, and it fed the rising counterculture on both sides of the Atlantic."),
        1970: ("Punk rock emerged in the mid-1970s: short, fast songs with stripped-down sound and anti-establishment themes, rejecting overproduced arena rock.",
               "Many bands made and distributed their own records through independent labels."),
        1980: ("From the summer of 1982 British synth-pop and New Pop acts surged in the United States, with MTV, launched in 1981, as the main catalyst.",
               "The wave peaked in 1983 and lasted through much of the decade."),
        1990: ("Britpop made bright, catchy alternative rock out of 1960s British guitar pop, with lyrics about national identity, partly as a reaction against grunge and shoegaze.",
               "It brought British alternative rock into the mainstream and became part of “Cool Britannia”."),
        2000: ("Grime emerged in London in the early 2000s out of UK garage: rapid breakbeats around 140 beats per minute, jagged electronics and MCs at the centre.",
               "Its lyrics often depict the grit of city life; it also draws on jungle, dancehall and hip-hop."),
        2010: ("UK drill grew out of Brixton in South London from 2013, joining the aesthetic of Chicago drill to British road rap.",
               "Its blunt lyrics have prompted debate in London about links to knife crime."),
        2020: ("Afroswing, built by African and Afro-Caribbean communities in the UK from the mid-2010s on dancehall and Afrobeats, has put many artists into the British charts.", ''),
    },
    'France': {
        1900: ("The café-concert, or “caf' conc'”, was a fixture of Belle Époque France: a music venue whose songs were lighthearted and sometimes risqué.",
               "Unlike the cabaret tradition, it was not especially political or confrontational."),
        1910: ("Harry Fragson, born in London to French parents, made his name in Paris imitating French music hall performers, then brought in songs of his own.",
               "He is perhaps best known for “Hello, Hello, Who's Your Lady Friend?”, recorded shortly before his death in Paris in 1913, when his father shot him."),
        1920: ("“Mon homme”, composed by Maurice Yvain with words by Jacques-Charles and Albert Willemetz, was first published in 1920.",
               "In English, with lyrics by Channing Pollock, it became known as “My Man”."),
        1930: ("Guitarist Django Reinhardt and violinist Stéphane Grappelli founded the Quintette du Hot Club de France in 1934, one of the earliest and most significant jazz groups in continental Europe.",
               "Its early line-ups were all strings, a novelty then: guitar and violin took the lead over double bass and rhythm guitars, with no drummer."),
        1940: ("“La Vie en rose”, Édith Piaf's signature song, was written in 1945, became popular in 1946 and came out as a single in 1947.",
               "In 1950 seven versions reached the American Billboard charts, among them one by Louis Armstrong."),
        1950: ("“Chanson” can mean almost any French song led by its lyrics, but the word is also used for a style of French pop that emerged in the 1950s and 1960s.",
               "Its history is far longer: it also names the polyphonic French songs of the late Middle Ages and the Renaissance."),
        1960: ("Yé-yé, a pop style that emerged in the early 1960s, took its name from the “yeah! yeah!” of British beat groups such as the Beatles.",
               "Drawing mostly on British and American rock and roll, it spread worldwide through singers such as France Gall, Sylvie Vartan and Françoise Hardy."),
        1970: ("“Supernature”, the title track of a 1977 album by the disco drummer and composer Cerrone, reached number one on the American disco chart early the next year with two other tracks from the record.",
               "It reached number eight in Britain in August 1978 after heavy exposure on The Kenny Everett Video Show."),
        1980: ("Indochine, a rock and new wave band formed in Paris in 1981, had hits across the French-speaking world, Europe and Latin America with songs such as “L'Aventurier”.",
               "After a commercially disappointing 1990s, the band returned to success with the 2002 album Paradize."),
        1990: ("French house, or French touch, was devised by French musicians in the 1990s: samples of European disco put through filter and phaser effects, over a steady four-on-the-floor beat.",
               "Daft Punk, Air, Cassius and Étienne de Crécy are among its acts."),
        2000: ("Nouvelle Chanson emerged in France in the 1990s and developed in the 2000s, looking back to singers such as Jacques Brel, Georges Brassens and Barbara with a softer pop sound.",
               "Benjamin Biolay, Camille, Keren Ann and Yann Tiersen are counted among its artists, though even in France there is little agreement on who belongs."),
        2010: ("PNL, a rap duo of siblings from Corbeil-Essonnes, Ademo and N.O.S, formed in 2014 and released a first album, Le Monde Chico, the next year.",
               "Dans la légende (2016) reached number one in France and sold over a million copies worldwide."),
        2020: ("Barbara Pravi's “Voilà”, written with Igit and Lili Poe and released in November 2020, represented France at the 2021 Eurovision Song Contest and came second.",
               "It tells a personal story of self-acceptance."),
    },
}


def main():
    sources = json.load(open('tools/sources.json', encoding='utf-8'))
    out = {}
    for country, rows in NOTES.items():
        for decade, (text, more) in rows.items():
            src = sources[country][str(decade)]
            out.setdefault(country, {})[str(decade)] = {'text': text, 'more': more, 'source': {'title': f"{src['title']}, Wikipedia", 'url': src['url']}}
    meta = {'rule': 'Each note paraphrases the Wikipedia summary it cites. Decades without a note are not yet researched.'}
    with open('data/notes.json', 'w', encoding='utf-8') as f:
        json.dump({'meta': meta, 'notes': out}, f, ensure_ascii=False, indent=1)
    print('notes:', sum(len(v) for v in out.values()))


if __name__ == '__main__':
    main()
