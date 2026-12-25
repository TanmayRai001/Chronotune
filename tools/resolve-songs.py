"""Resolve Chronotune's curated song candidates against the public iTunes Search API.

A candidate is kept only when Apple's catalogue has a matching recording whose release date falls inside the
candidate's decade, so nothing on the site rests on memory alone. Output: data/songs.json (kept) and
tools/songs-rejected.json (dropped, with the reason). Run from the project root:  python tools/resolve-songs.py
"""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

STORE = {'United States of America': 'us', 'Japan': 'jp', 'India': 'in', 'United Kingdom': 'gb',
         'France': 'fr', 'Spain': 'es', 'Germany': 'de', 'Russia': 'ru'}

# (decade, artist, title) — candidates only; the catalogue decides what survives.
CANDIDATES = {
    'United States of America': [
        (1900, 'Billy Murray', 'Give My Regards to Broadway'), (1900, 'Scott Joplin', 'The Entertainer'),
        (1910, 'Original Dixieland Jass Band', 'Livery Stable Blues'), (1910, 'Arthur Collins', "Alexander's Ragtime Band"), (1910, 'Sophie Tucker', 'Some of These Days'), (1910, 'Nora Bayes', 'Over There'), (1910, 'James Reese Europe', 'Castle House Rag'),
        (1920, 'Louis Armstrong', 'West End Blues'), (1920, 'Bessie Smith', 'Downhearted Blues'), (1920, 'Bessie Smith', 'St. Louis Blues'), (1920, 'Jelly Roll Morton', 'Black Bottom Stomp'),
        (1930, 'Billie Holiday', 'Strange Fruit'), (1930, 'Robert Johnson', 'Cross Road Blues'), (1930, 'Duke Ellington', "It Don't Mean a Thing"),
        (1940, 'Charlie Parker', 'Ko-Ko'), (1940, 'Woody Guthrie', 'This Land Is Your Land'), (1940, 'Bing Crosby', 'White Christmas'),
        (1950, 'Elvis Presley', 'Heartbreak Hotel'), (1950, 'Chuck Berry', 'Johnny B. Goode'), (1950, 'Miles Davis', 'So What'),
        (1960, 'Aretha Franklin', 'Respect'), (1960, 'Bob Dylan', 'Like a Rolling Stone'), (1960, 'The Beach Boys', 'God Only Knows'),
        (1970, 'Marvin Gaye', "What's Going On"), (1970, 'Stevie Wonder', 'Superstition'), (1970, 'Donna Summer', 'I Feel Love'),
        (1980, 'Michael Jackson', 'Billie Jean'), (1980, 'Prince', 'When Doves Cry'), (1980, 'Run-DMC', 'Walk This Way'),
        (1990, 'Nirvana', 'Smells Like Teen Spirit'), (1990, 'Lauryn Hill', 'Doo Wop (That Thing)'), (1990, 'Dr. Dre', "Nuthin' but a \"G\" Thang"),
        (2000, 'OutKast', 'Hey Ya!'), (2000, 'Beyonce', 'Crazy in Love'), (2000, 'The White Stripes', 'Seven Nation Army'), (2000, 'Kanye West', 'Gold Digger'),
        (2010, 'Kendrick Lamar', 'Alright'), (2010, 'Frank Ocean', 'Thinkin Bout You'), (2010, 'Solange', 'Cranes in the Sky'),
        (2020, 'Olivia Rodrigo', 'drivers license'), (2020, 'SZA', 'Kill Bill'), (2020, 'Kendrick Lamar', 'Not Like Us'),
    ],
    'Japan': [
        (1930, '小唄勝太郎', '東京音頭'), (1930, '藤山一郎', '丘を越えて'),
        (1940, '並木路子', 'リンゴの唄'), (1940, '笠置シヅ子', '東京ブギウギ'), (1940, '美空ひばり', '悲しき口笛'),
        (1950, '美空ひばり', 'リンゴ追分'), (1950, '島倉千代子', 'この世の花'), (1950, '春日八郎', 'お富さん'),
        (1960, '坂本九', '上を向いて歩こう'), (1960, 'ジャッキー吉川とブルー・コメッツ', 'ブルー・シャトウ'), (1960, '加山雄三', '君といつまでも'),
        (1970, 'はっぴいえんど', '風をあつめて'), (1970, '荒井由実', 'ひこうき雲'), (1970, 'Yellow Magic Orchestra', 'Firecracker'), (1970, '松原みき', '真夜中のドア'),
        (1980, '竹内まりや', 'プラスティック・ラブ'), (1980, '山下達郎', 'RIDE ON TIME'), (1980, '大滝詠一', '君は天然色'), (1980, '中森明菜', '少女A'), (1980, 'Yellow Magic Orchestra', 'RYDEEN'),
        (1990, '宇多田ヒカル', 'Automatic'), (1990, 'Mr.Children', 'innocent world'), (1990, '椎名林檎', '幸福論'), (1990, 'Cornelius', 'Star Fruits Surf Rider'),
        (2000, 'Perfume', 'ポリリズム'), (2000, 'SMAP', '世界に一つだけの花'), (2000, '宇多田ヒカル', 'Flavor Of Life'), (2000, '椎名林檎', '丸の内サディスティック'),
        (2010, 'きゃりーぱみゅぱみゅ', 'PONPONPON'), (2010, '米津玄師', 'Lemon'), (2010, 'YOASOBI', '夜に駆ける'),
        (2020, 'YOASOBI', 'アイドル'), (2020, '藤井 風', '死ぬのがいいわ'), (2020, 'Creepy Nuts', 'Bling-Bang-Bang-Born'),
    ],
    'India': [
        (1930, 'K. L. Saigal', 'Babul Mora'), (1930, 'K. L. Saigal', 'Ek Bangla Bane Nyara'),
        (1940, 'Noor Jehan', 'Awaz De Kahan Hai'), (1940, 'Lata Mangeshkar', 'Aayega Aanewala'), (1940, 'Shamshad Begum', 'Kajra Mohabbat Wala'),
        (1950, 'Kishore Kumar', 'Eena Meena Deeka'), (1950, 'Mukesh', 'Mera Joota Hai Japani'), (1950, 'Geeta Dutt', 'Waqt Ne Kiya'), (1950, 'Mohammed Rafi', 'Sar Jo Tera Chakraye'), (1950, 'Asha Bhosle', 'Aaiye Meherbaan'),
        (1960, 'Mohammed Rafi', 'Chaudhvin Ka Chand'), (1960, 'Lata Mangeshkar', 'Lag Jaa Gale'), (1960, 'Lata Mangeshkar', 'Pyar Kiya To Darna Kya'), (1960, 'Lata Mangeshkar', 'Ajeeb Dastan Hai Yeh'), (1960, 'Kishore Kumar', 'Mere Sapnon Ki Rani'),
        (1970, 'Asha Bhosle', 'Dum Maro Dum'), (1970, 'Kishore Kumar', 'Chingari Koi Bhadke'), (1970, 'Mohammed Rafi', 'Chura Liya Hai Tumne'),
        (1980, 'Bappi Lahiri', 'I Am a Disco Dancer'), (1980, 'Alka Yagnik', 'Ek Do Teen'), (1980, 'Lata Mangeshkar', 'Tujhse Naraz Nahi Zindagi'), (1980, 'Kishore Kumar', 'Saagar Kinare'),
        (1990, 'A.R. Rahman', 'Chaiyya Chaiyya'), (1990, 'Daler Mehndi', 'Tunak Tunak Tun'), (1990, 'A.R. Rahman', 'Chinna Chinna Aasai'), (1990, 'Lucky Ali', 'O Sanam'), (1990, 'Alisha Chinai', 'Made in India'), (1990, 'Kumar Sanu', 'Ek Ladki Ko Dekha'),
        (2000, 'A.R. Rahman', 'Jai Ho'), (2000, 'Shankar-Ehsaan-Loy', 'Kajra Re'), (2000, 'Indian Ocean', 'Kandisa'),
        (2010, 'Dhanush', 'Why This Kolaveri Di'), (2010, 'DIVINE', 'Mere Gully Mein'), (2010, 'Prateek Kuhad', 'cold/mess'), (2010, 'Ritviz', 'Udd Gaye'),
        (2020, 'Arijit Singh', 'Kesariya'), (2020, 'Anuv Jain', 'Husn'), (2020, 'Diljit Dosanjh', 'G.O.A.T.'),
    ],
    'United Kingdom': [
        (1900, 'Harry Lauder', 'I Love a Lassie'), (1910, 'Florrie Forde', "It's a Long Way to Tipperary"),
        (1920, 'Jack Hylton', 'Shepherd of the Hills'), (1930, 'Al Bowlly', 'The Very Thought of You'), (1930, 'Gracie Fields', 'Sing As We Go'), (1930, 'Noel Coward', 'Mad Dogs and Englishmen'), (1930, 'George Formby', "When I'm Cleaning Windows"), (1930, 'Gracie Fields', 'Sally'),
        (1940, 'Vera Lynn', 'The White Cliffs of Dover'), (1940, 'Vera Lynn', "We'll Meet Again"), (1940, 'Anne Shelton', 'Lili Marlene'),
        (1950, 'Lonnie Donegan', 'Rock Island Line'), (1950, 'Cliff Richard', 'Move It'), (1950, 'Shirley Bassey', 'As I Love You'),
        (1960, 'The Beatles', 'Strawberry Fields Forever'), (1960, 'The Kinks', 'Waterloo Sunset'), (1960, 'The Rolling Stones', 'Paint It Black'),
        (1970, 'David Bowie', 'Heroes'), (1970, 'Kate Bush', 'Wuthering Heights'), (1970, 'Joy Division', 'Transmission'), (1970, 'Sex Pistols', 'Anarchy in the U.K.'),
        (1980, 'The Smiths', 'This Charming Man'), (1980, 'New Order', 'Blue Monday'), (1980, 'Soul II Soul', 'Back to Life'),
        (1990, 'Massive Attack', 'Unfinished Sympathy'), (1990, 'Oasis', 'Wonderwall'), (1990, 'Radiohead', 'Paranoid Android'), (1990, 'Goldie', 'Inner City Life'),
        (2000, 'Dizzee Rascal', 'Fix Up, Look Sharp'), (2000, 'Amy Winehouse', 'Back to Black'), (2000, 'Burial', 'Archangel'),
        (2010, 'Adele', 'Rolling in the Deep'), (2010, 'FKA twigs', 'Two Weeks'), (2010, 'Stormzy', 'Shut Up'), (2010, 'Arctic Monkeys', 'Do I Wanna Know?'),
        (2020, 'Little Simz', 'Introvert'), (2020, 'Little Simz', 'Woman'), (2020, 'Dua Lipa', 'Levitating'), (2020, 'RAYE', 'Escapism.'), (2020, 'Fred again..', 'Delilah'),
    ],
}


# second round: fills the 1950s onward for the United States, Japan and India
MORE = {
    'United States of America': [
        (1950, 'Little Richard', 'Tutti Frutti'), (1950, 'Buddy Holly', 'Peggy Sue'), (1950, 'Ray Charles', "What'd I Say"), (1950, 'Johnny Cash', 'I Walk the Line'),
        (1960, 'The Temptations', 'My Girl'), (1960, 'Otis Redding', "(Sittin' On) The Dock of the Bay"), (1960, 'Sam Cooke', 'A Change Is Gonna Come'), (1960, 'Jimi Hendrix', 'Purple Haze'),
        (1970, 'Eagles', 'Hotel California'), (1970, 'Bill Withers', 'Lovely Day'), (1970, 'Chic', 'Good Times'),
        (1980, 'Whitney Houston', 'I Wanna Dance with Somebody'), (1980, 'Madonna', 'Like a Prayer'), (1980, 'Public Enemy', 'Fight the Power'),
        (1990, 'TLC', 'No Scrubs'), (1990, '2Pac', 'California Love'), (1990, 'Pearl Jam', 'Alive'),
        (2000, 'Alicia Keys', "Fallin'"), (2000, 'Eminem', 'Lose Yourself'), (2000, 'The Killers', 'Mr. Brightside'),
        (2010, 'Billie Eilish', 'bad guy'), (2010, 'Childish Gambino', 'Redbone'), (2010, 'Lana Del Rey', 'Video Games'),
        (2020, 'Billie Eilish', 'What Was I Made For?'), (2020, 'Chappell Roan', 'Good Luck, Babe!'), (2020, 'Sabrina Carpenter', 'Espresso'),
    ],
    'Japan': [
        (1950, '三橋美智也', '哀愁列車'), (1950, '三波春夫', 'チャンチキおけさ'), (1950, 'フランク永井', '有楽町で逢いましょう'), (1950, 'ペギー葉山', '南国土佐を後にして'), (1950, '美空ひばり', '港町十三番地'),
        (1960, '舟木一夫', '高校三年生'), (1960, 'ザ・ピーナッツ', '恋のバカンス'), (1960, '梓みちよ', 'こんにちは赤ちゃん'), (1960, 'いしだあゆみ', 'ブルー・ライト・ヨコハマ'), (1960, '美空ひばり', '柔'),
        (1970, 'キャンディーズ', '年下の男の子'), (1970, '山口百恵', 'プレイバックPart2'), (1970, 'サザンオールスターズ', '勝手にシンドバッド'), (1970, '久保田早紀', '異邦人'),
        (1980, '松田聖子', '青い珊瑚礁'), (1980, '寺尾聰', 'ルビーの指環'), (1980, '安全地帯', 'ワインレッドの心'),
        (1990, 'スピッツ', 'ロビンソン'), (1990, '安室奈美恵', 'CAN YOU CELEBRATE?'), (1990, 'globe', 'DEPARTURES'),
        (2000, 'BUMP OF CHICKEN', '天体観測'), (2000, '一青窈', 'ハナミズキ'), (2000, 'ORANGE RANGE', '花'), (2000, 'いきものがかり', 'SAKURA'),
        (2010, '星野源', '恋'), (2010, 'RADWIMPS', '前前前世'), (2010, 'あいみょん', 'マリーゴールド'),
        (2020, 'Ado', 'うっせぇわ'), (2020, '米津玄師', 'KICK BACK'), (2020, 'Official髭男dism', 'ミックスナッツ'),
    ],
    'India': [
        (1950, 'Mukesh', 'Awara Hoon'), (1950, 'Hemant Kumar', 'Hai Apna Dil To Awara'), (1950, 'Mohammed Rafi', 'Yeh Duniya Agar Mil Bhi Jaye'), (1950, 'Lata Mangeshkar', 'Aaja Re Pardesi'), (1950, 'Geeta Dutt', 'Mera Naam Chin Chin Chu'),
        (1960, 'Lata Mangeshkar', 'Aaj Phir Jeene Ki Tamanna Hai'), (1960, 'Mohammed Rafi', 'Baharon Phool Barsao'), (1960, 'Asha Bhosle', 'Aao Huzoor Tumko'), (1960, 'Mukesh', 'Dost Dost Na Raha'),
        (1970, 'Kishore Kumar', 'Yeh Sham Mastani'), (1970, 'R.D. Burman', 'Mehbooba Mehbooba'), (1970, 'Mukesh', 'Kabhi Kabhie Mere Dil Mein'), (1970, 'Kishore Kumar', 'O Saathi Re'),
        (1980, 'Kishore Kumar', 'Pag Ghunghroo Bandh'), (1980, 'Udit Narayan', 'Papa Kehte Hain'), (1980, 'Kavita Krishnamurthy', 'Hawa Hawai'), (1980, 'Amit Kumar', 'Yaad Aa Rahi Hai'),
        (1990, 'Udit Narayan', 'Pehla Nasha'), (1990, 'A.R. Rahman', 'Dil Se Re'),
        (2000, 'Lucky Ali', 'Na Tum Jaano Na Hum'), (2000, 'Shaan', 'Chand Sifarish'), (2000, 'Mohit Chauhan', 'Tum Se Hi'), (2000, 'Rabbi Shergill', 'Bulla Ki Jaana'),
        (2010, 'Arijit Singh', 'Tum Hi Ho'),
        (2020, 'Arijit Singh', 'Apna Bana Le'), (2020, 'King', 'Maan Meri Jaan'),
    ],
}
for _country, _rows in MORE.items():
    CANDIDATES[_country] = CANDIDATES[_country] + _rows


# third round: thin early decades, then more from the 1950s onward
MORE2 = {
    'United States of America': [
        (1900, 'Arthur Collins', 'Hello! Ma Baby'), (1900, 'Billy Murray', 'In My Merry Oldsmobile'),
        (1910, 'Billy Murray', 'By the Light of the Silvery Moon'), (1910, 'Al Jolson', 'You Made Me Love You'), (1910, 'Marion Harris', "After You've Gone"),
        (1920, 'George Gershwin', 'Rhapsody in Blue'), (1920, 'Louis Armstrong', 'Heebie Jeebies'), (1920, 'Ma Rainey', 'See See Rider'), (1920, 'Paul Whiteman', 'Whispering'),
        (1930, 'Count Basie', "One O'Clock Jump"), (1930, 'Benny Goodman', 'Sing, Sing, Sing'), (1930, 'Glenn Miller', 'In the Mood'), (1930, 'Ella Fitzgerald', 'A-Tisket, A-Tasket'),
        (1940, 'Glenn Miller', 'Chattanooga Choo Choo'), (1940, 'Nat King Cole', 'Route 66'), (1940, 'Hank Williams', 'Lovesick Blues'), (1940, 'Billie Holiday', 'God Bless the Child'), (1940, 'Muddy Waters', "I Can't Be Satisfied"),
        (1950, 'Fats Domino', 'Blueberry Hill'), (1950, 'Patsy Cline', "Walkin' After Midnight"), (1950, 'Frank Sinatra', "I've Got the World on a String"),
        (1960, 'Marvin Gaye', 'I Heard It Through the Grapevine'), (1960, 'The Doors', 'Light My Fire'), (1960, 'The Supremes', 'Baby Love'),
        (1970, 'Earth, Wind & Fire', 'September'), (1970, 'Bruce Springsteen', 'Born to Run'), (1970, 'Al Green', "Let's Stay Together"),
        (1980, 'Cyndi Lauper', 'Time After Time'), (1980, 'Bon Jovi', "Livin' on a Prayer"), (1980, 'Tracy Chapman', 'Fast Car'),
        (1990, 'Mariah Carey', 'Fantasy'), (1990, 'The Notorious B.I.G.', 'Juicy'), (1990, 'Britney Spears', '...Baby One More Time'),
        (2000, 'Usher', 'Yeah!'), (2000, 'Norah Jones', "Don't Know Why"), (2000, 'Lady Gaga', 'Just Dance'),
        (2010, 'Taylor Swift', 'Blank Space'), (2010, 'Post Malone', 'Circles'), (2010, 'Lizzo', 'Truth Hurts'),
        (2020, 'Miley Cyrus', 'Flowers'), (2020, 'Doja Cat', 'Paint the Town Red'), (2020, 'Noah Kahan', 'Stick Season'),
    ],
    'Japan': [
        (1930, '藤山一郎', '酒は涙か溜息か'), (1930, '淡谷のり子', '別れのブルース'), (1930, '東海林太郎', '赤城の子守唄'),
        (1940, '霧島昇', '誰か故郷を想わざる'), (1940, '二葉あき子', '夜のプラットホーム'), (1940, '藤山一郎', '青い山脈'),
        (1950, '春日八郎', '別れの一本杉'), (1950, '島倉千代子', '東京だョおっ母さん'),
        (1960, '橋幸夫', '潮来笠'), (1960, '西田佐知子', 'アカシアの雨がやむとき'), (1960, 'ザ・タイガース', '花の首飾り'),
        (1970, '沢田研二', '勝手にしやがれ'), (1970, '太田裕美', '木綿のハンカチーフ'), (1970, '中島みゆき', '時代'), (1970, 'ピンク・レディー', 'UFO'),
        (1980, '山下達郎', 'クリスマス・イブ'), (1980, '杏里', '悲しみがとまらない'), (1980, '尾崎豊', 'I LOVE YOU'), (1980, '美空ひばり', '川の流れのように'),
        (1990, '小田和正', 'ラブ・ストーリーは突然に'), (1990, 'JUDY AND MARY', 'そばかす'), (1990, "L'Arc～en～Ciel", 'HONEY'), (1990, '椎名林檎', '本能'),
        (2000, '宇多田ヒカル', 'traveling'), (2000, '大塚愛', 'さくらんぼ'), (2000, 'コブクロ', '蕾'),
        (2010, 'back number', '高嶺の花子さん'), (2010, 'SEKAI NO OWARI', 'RPG'), (2010, 'DAOKO', '打上花火'),
        (2020, 'Vaundy', '怪獣の花唄'), (2020, '優里', 'ドライフラワー'), (2020, 'tuki.', '晩餐歌'), (2020, 'Mrs. GREEN APPLE', 'ライラック'),
    ],
    'India': [
        (1930, 'K.L. Saigal', 'Balam Aaye Baso More Man Mein'), (1930, 'K.L. Saigal', 'Dukh Ke Ab Din'), (1930, 'Pankaj Mullick', 'Piya Milan Ko Jana'),
        (1940, 'K.L. Saigal', 'Jab Dil Hi Toot Gaya'), (1940, 'Suraiya', 'Tu Mera Chand Main Teri Chandni'), (1940, 'Mukesh', 'Dil Jalta Hai'), (1940, 'Geeta Dutt', 'Mera Sundar Sapna Beet Gaya'),
        (1950, 'Lata Mangeshkar', 'Pyar Hua Iqrar Hua'), (1950, 'Mohammed Rafi', 'O Duniya Ke Rakhwale'), (1950, 'Talat Mahmood', 'Jayen To Jayen Kahan'), (1950, 'Kishore Kumar', 'Ek Ladki Bheegi Bhagi Si'),
        (1960, 'Lata Mangeshkar', 'Aap Ki Nazron Ne Samjha'), (1960, 'Kishore Kumar', 'Roop Tera Mastana'), (1960, 'Asha Bhosle', 'Aage Bhi Jaane Na Tu'), (1960, 'Hemant Kumar', 'Beqarar Karke Humen'),
        (1970, 'Asha Bhosle', 'Piya Tu Ab To Aaja'), (1970, 'Lata Mangeshkar', 'Tere Bina Zindagi Se'), (1970, 'Yesudas', 'Gori Tera Gaon Bada Pyara'),
        (1980, 'Kishore Kumar', 'Om Shanti Om'), (1980, 'Jagjit Singh', 'Hothon Se Chhu Lo Tum'), (1980, 'Usha Uthup', 'Ramba Ho'), (1980, 'Alka Yagnik', 'Gazab Ka Hai Din'),
        (1990, 'Kumar Sanu', 'Tujhe Dekha To'), (1990, 'Sonu Nigam', 'Sandese Aate Hai'), (1990, 'Falguni Pathak', 'Maine Payal Hai Chhankai'),
        (2000, 'Sonu Nigam', 'Kal Ho Naa Ho'), (2000, 'KK', 'Zara Sa'), (2000, 'Shreya Ghoshal', 'Barso Re'), (2000, 'Mohit Chauhan', 'Masakali'),
        (2010, 'Arijit Singh', 'Channa Mereya'), (2010, 'Nucleya', 'Bass Rani'), (2010, 'When Chai Met Toast', 'Firefly'),
        (2020, 'Arijit Singh', 'Heeriye'), (2020, 'Arijit Singh', 'Deva Deva'), (2020, 'Jubin Nautiyal', 'Raataan Lambiyan'), (2020, 'Hanumankind', 'Big Dawgs'),
    ],
}
for _country, _rows in MORE2.items():
    CANDIDATES[_country] = CANDIDATES[_country] + _rows


# fourth round: the early decades, picked from an artist-by-artist sweep of the catalogue
MORE3 = {
    'United States of America': [
        (1900, 'Billy Murray', 'The Grand Old Rag'),
        (1900, 'Haydn Quartet', 'Take Me out to the Ball Game'),
        (1900, 'Haydn Quartet', 'Put on Your Old Grey Bonnet'),
        (1900, 'Byron G. Harlan', 'School Days'),
        (1900, 'Ada Jones', 'The Yama Yama Man (Remastered) [with The Victor Light Opera Company]'),
        (1900, 'Arthur Collins', 'Nobody'),
        (1910, 'Original Dixieland Jazz Band', 'Livery Stable Blues'),
        (1910, 'Original Dixieland Jazz Band', 'Tiger Rag'),
        (1910, 'Marion Harris', 'I Ain’t Got Nobody'),
        (1910, 'American Quartet', 'Moonlight Bay'),
        (1910, 'Henry Burr', 'Beautiful Ohio'),
        (1910, 'Nora Bayes', "How Ya Gonna Keep 'Em Down on the Farm?"),
    ],
    'Japan': [
        (1920, '佐藤千夜子', '波浮の港'),
        (1920, '佐藤千夜子', '東京行進曲'),
        (1920, '藤原義江', '出船の港'),
        (1920, '藤原義江', '鉾をおさめて'),
        (1920, '二村定一', '昇る朝日'),
        (1930, '淡谷のり子', '雨のブルース'),
        (1930, '小唄勝太郎', '島の娘'),
        (1930, '霧島昇', '一杯のコーヒーから'),
        (1930, '佐藤千夜子', 'この太陽'),
        (1940, '高峰三枝子', '湖畔の宿'),
        (1940, '渡辺はま子', '蘇州夜曲'),
        (1940, '灰田勝彦', '東京の屋根の下'),
        (1940, '笠置シヅ子', 'ジャングル・ブギー'),
    ],
    'India': [
        (1900, 'Gauhar Jaan', 'Holi Khelat Nand Kumaar'),
        (1900, 'Gauhar Jaan', 'Aji Chaurr Sakhi Chal Sung Moray'),
        (1900, 'Janki Bai', 'Ghazal Dadra (Janki Bai)'),
        (1900, 'Janki Bai', 'Faag (Holi) (Janki Bai)'),
        (1900, 'Zohra Bai', 'Naqaab Utha Jo Tera Aariz-E-Roshan Nazar Aaya'),
        (1900, 'Malka Jan', 'Neer Bharan Kaise Jaoon Sakhiri'),
        (1910, 'Gauhar Jaan', 'Ho Aaj Jhoomar Ram Shahlah'),
        (1910, 'Janki Bai', 'Lage Dukh De (Kafi Thumri)'),
        (1910, 'Janki Bai', 'Mazah Le Rasia Nai Jholni Ka (Majmua)'),
        (1910, 'Peara Saheb', 'Eri Aaj Sakheri Ne (Khayal Teentaal) (Yaman)'),
        (1910, 'Peara Saheb', 'Tarsen Dekhan Ko Nain (Kafi)'),
        (1910, 'Malka Jan', 'Beti Jat Barkha Rut Sajan Nahin (Des)'),
        (1920, 'Janki Bai', 'Nabi Kay Hein Noor-E-Nazar Ghaus-Ul-Azam'),
        (1920, 'Janki Bai', 'Ghumaavadaar Gais Mein Phansa Hai Dil'),
        (1930, 'Kanan Devi', 'Sakoon Dil Ka Mayassar'),
        (1930, 'Kanan Devi', 'Zara Naino Se Naina'),
        (1930, 'Juthika Roy', 'Sanjher Taraka Ami'),
        (1930, 'K.L. Saigal', 'Ibne Mariyan'),
        (1940, 'Noor Jehan', 'Jawan Hain Mohabbat'),
        (1940, 'Amirbai Karnataki', 'Milke Bichhad Gai Ankhiyan'),
        (1940, 'Suraiya', 'Tu Mera Chand'),
        (1940, 'M.S. Subbulakshmi', 'Kaatriniley'),
    ],
}
for _country, _rows in MORE3.items():
    CANDIDATES[_country] = CANDIDATES[_country] + _rows


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from candidates_europe import EUROPE  # noqa: E402
for _country, _decades in EUROPE.items():
    CANDIDATES[_country] = CANDIDATES.get(_country, []) + [(d, a, t) for d, rows in _decades.items() for a, t in rows]


def norm(text):
    # accents are ignored for Latin and Cyrillic ("Édith" = "Edith"); Japanese and Indic marks are left alone
    text = unicodedata.normalize('NFD', unicodedata.normalize('NFKC', text or '').lower())
    text = unicodedata.normalize('NFC', re.sub(r'[̀-ͯ]', '', text)).replace('ß', 'ss')
    text = re.sub(r'\(.*?\)|\[.*?\]|feat\..*$', ' ', text)
    return re.sub(r'[\s\W_]+', '', text)


def search(term, store):
    url = 'https://itunes.apple.com/search?' + urllib.parse.urlencode({'term': term, 'entity': 'song', 'limit': 50, 'country': store})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'chronotune-data-build/1.0'}), timeout=20) as response:
                return json.load(response).get('results', [])
        except Exception as error:  # rate limits answer 403/429; back off and retry
            time.sleep(8 * (attempt + 1))
    return []


# other recordings of the song are not the song: live takes, remixes, instrumentals, karaoke, awards-show and tribute albums
BAD_VERSION = re.compile(r'\b(live|instrumental|karaoke|remix|re-?eq|mix|a ?capp?ella|awards|tribute|cover|made famous|dub|re-?recorded|re-?recording|short version|on vacation|(19|20)\d\d version|sad version)\b|[\[(]mixed[\])]|カラオケ|リミックス|ライブ|インストゥル|en (public|direct|vivo|directo|concierto)|directo|ac[uú]stic[oa]|karaok[eé]|maqueta|концерт|караоке|инструментал|минус|ремикс|кавер|live-version|instrumental-version|portuguese|italienne|italiana|japanese version|darkchild|alternative single version|alternate version|twilight|version orchestrale|orchestral version|session rue boyer|acoustic session|em version|em-version|version japonaise|version allemande|version anglaise|version espagnole|english version|rmx|remake|demo|extended|lange version|wm-version|mezcla|acoustic|unplugged|акуст\w*|итальянская версия|\w+ская версия|a[ou] vivo|dal vivo|en concert|라이브|노래방|리믹스', re.I)
AVOID = {('A.R. Rahman', 'Jai Ho'): 'pussycat', ('Arijit Singh', 'Deva Deva'): 'tamil|telugu|malayalam|kannada', ('Manu Chao', 'Clandestino'): 'calypso',
         ('Celtas Cortos', '20 de abril'): 'fito', ('Enrique Iglesias', 'Bailando'): 'mickael'}


def close(a, b):
    # one name contains the other and they are of similar length, so "i" never stands in for "Alright"
    # a result shorter than the title asked for is usually another song ("Girl" for "My Girl"), so it needs a closer fit
    if not a or not b or not (a in b or b in a):
        return False
    return min(len(a), len(b)) >= (0.8 if len(b) < len(a) else 0.6) * max(len(a), len(b))


def bad_version(r):
    brackets = ' '.join(re.findall(r'[\(\[](.*?)[\)\]]', r.get('trackName', '')))
    return bool(BAD_VERSION.search(brackets) or re.search(r'\b(live|awards|tribute|karaoke|remixes|re-?recorded)\b|盆踊り|en (public|vivo|directo|concierto)|\ben direct\b|караоке|концерт|ремиксы|live at|unplugged|acoustic|acústico|акустика|mixes|ao vivo|dal vivo|라이브|sped up|slowed', r.get('collectionName', ''), re.I))


def same_artist(want, credited):
    # a short name must be one of the credited artists in full, so "Cro" never matches "Sheryl Crow"
    w = norm(want)
    parts = [norm(x) for x in re.split(r'\s*(?:&|,|/|×| x | feat\.? | y | et | und )\s*', credited or '')]
    whole = norm(credited)
    return w == whole or w in parts or (len(w) >= 5 and (w in whole or (len(whole) >= 5 and whole in w)))


def resolve(country, decade, artist, title):
    store = STORE[country]
    results = search(f'{artist} {title}', store) or search(title, store)
    want_t, want_a = norm(title), norm(artist)
    avoid = AVOID.get((artist, title))
    matches = [r for r in results if close(want_t, norm(r.get('trackName'))) and same_artist(artist, r.get('artistName'))
               and r.get('previewUrl') and not bad_version(r) and not (avoid and re.search(avoid, (r.get('artistName', '') + r.get('trackName', '')).lower()))]
    if not matches:
        return None, 'no matching recording with a preview'
    dated = [r for r in matches if r.get('releaseDate', '')[:4].isdigit() and decade <= int(r['releaseDate'][:4]) < decade + 10]
    if not dated:
        years = sorted({r.get('releaseDate', '')[:4] for r in matches})
        return None, f'catalogue release years {", ".join(years)} fall outside the {decade}s'
    r = sorted(dated, key=lambda r: r['releaseDate'])[0]
    art = r.get('artworkUrl100', '')
    return {
        'id': r['trackId'], 'title': r['trackName'], 'artist': r['artistName'], 'album': r.get('collectionName', ''),
        'released': r['releaseDate'][:10], 'year': int(r['releaseDate'][:4]), 'genre': r.get('primaryGenreName', ''),
        'artwork': art.replace('100x100bb', '600x600bb'), 'preview': r['previewUrl'], 'link': r.get('trackViewUrl', ''),
        'store': store,
    }, None


def main():
    kept, rejected = {}, []
    for country, rows in CANDIDATES.items():
        for decade, artist, title in rows:
            song, reason = resolve(country, decade, artist, title)
            if song:
                kept.setdefault(country, {}).setdefault(str(decade), []).append(song)
            else:
                rejected.append({'country': country, 'decade': decade, 'artist': artist, 'title': title, 'reason': reason})
            print(('kept ' if song else 'DROP ') + f'{country[:6]} {decade} {artist} - {title}' + ('' if song else f'  ({reason})'), flush=True)
            time.sleep(3.2)
    meta = {'source': 'Apple iTunes Search API', 'built': time.strftime('%Y-%m-%d'),
            'rule': "A song is listed under a decade only when its catalogue release date falls inside that decade."}
    with open('data/songs.json', 'w', encoding='utf-8') as f:
        json.dump({'meta': meta, 'songs': kept}, f, ensure_ascii=False, indent=1)
    with open('tools/songs-rejected.json', 'w', encoding='utf-8') as f:
        json.dump(rejected, f, ensure_ascii=False, indent=1)
    print(f'done: {sum(len(v) for c in kept.values() for v in c.values())} kept, {len(rejected)} dropped')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
