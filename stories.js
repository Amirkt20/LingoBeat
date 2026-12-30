// Original bilingual graded readers. Each focus expression occurs in the corresponding line.
const Stories=(()=>{
  function work(id,level,title,fa,kind,art,raw,check,times=[]){
    const lines=raw.trim().split('\n').map((row,i)=>{
      const [en,fa,term,meaning]=row.split('|')
      return {id:id+'-'+i,en,fa,term,meaning,at:times[i]??0}
    })
    return {id,level,title,fa,kind,art,lines,check}
  }
  const books=[
    work('bike','A1','The Yellow Bike','دوچرخهٔ زرد','book',0,`
I have a yellow bike.|من یک دوچرخهٔ زرد دارم.|bike|دوچرخه
Every morning, I ride it to work.|هر روز صبح باهاش می‌رم سر کار.|ride|سوار شدن
Today, there are two yellow bikes by my door.|امروز کنار در خونه‌م دو تا دوچرخهٔ زرد هست.|door|در
One has a small green bag.|یکی‌شون یه کیف سبز کوچیک داره.|bag|کیف
The other has a red bell.|اون یکی یه زنگ قرمز داره.|bell|زنگ
A new neighbour comes outside.|یه همسایهٔ جدید میاد بیرون.|neighbour|همسایه
“Is that your bike?” she asks.|می‌پرسه «اون دوچرخه مال توئه؟»|asks|می‌پرسد
I ring the bell. My dog comes to the door.|زنگ رو می‌زنم. سگم میاد دم در.|ring|به صدا درآوردن
“Now I know. The red one is mine!”|«حالا فهمیدم. اونی که زنگ قرمز داره مال منه!»|mine|مال من
`,['How does the rider recognise the bike?','The dog knows the bell.','The neighbour has a key.','There is a name on the bag.','سگ صدای زنگ دوچرخهٔ صاحبش رو می‌شناسه.']),
    work('cake','A2','One More Candle','یک شمع دیگر','book',1,`
I bought a cake for my flatmate, Leo.|برای هم‌خونه‌ام لئو یه کیک خریدم.|flatmate|هم‌خانه
I asked the baker for twenty candles.|از قناد بیست تا شمع خواستم.|candles|شمع‌ها
She put twenty-one in the bag by mistake.|اشتباهی بیست‌ویک تا توی کیسه گذاشت.|by mistake|اشتباهی
At home, Leo was sitting alone in the kitchen.|توی خونه، لئو تنها توی آشپزخونه نشسته بود.|alone|تنها
He was on a video call with his twin sister.|داشت با خواهر دوقلوش تماس تصویری می‌گرفت.|twin sister|خواهر دوقلو
It was their first birthday in different countries.|اولین تولدشون بود که توی دو کشور مختلف بودن.|different|متفاوت
I put the extra candle next to the phone.|شمع اضافه رو کنار گوشی گذاشتم.|extra|اضافه
His sister made a wish and blew at the screen.|خواهرش آرزو کرد و به صفحه فوت کرد.|made a wish|آرزو کرد
I blew out her candle at exactly the same time.|من هم درست همون لحظه شمعش رو فوت کردم.|blew out|با فوت خاموش کرد
`,['Who was the last candle for?','Leo’s sister','The baker','A neighbour','شمع اضافه رو برای خواهر لئو کنار گوشی گذاشتن.']),
    work('window','B1','The Night Window','پنجرهٔ شبانه','book',2,`
Across the canal, a single window stayed lit until dawn.|اون طرف کانال، فقط یک پنجره تا سپیده‌دم روشن می‌موند.|dawn|سپیده‌دم
I noticed it during my first week on the night shift.|هفتهٔ اول شیفت شبم متوجهش شدم.|night shift|شیفت شب
At three every morning, a shadow crossed the curtains.|هر روز ساعت سه صبح سایه‌ای از پشت پرده‌ها رد می‌شد.|shadow|سایه
I imagined a writer trying to finish a novel.|فکر می‌کردم نویسنده‌ای داره تلاش می‌کنه رمانش رو تموم کنه.|novel|رمان
One night, the light went out much earlier than usual.|یه شب چراغ خیلی زودتر از معمول خاموش شد.|went out|خاموش شد
A few minutes later, someone knocked on the door.|چند دقیقه بعد، یکی در زد.|knocked|در زد
A young woman stood there, holding a warm loaf of bread.|زن جوانی با یک قرص نون گرم اونجا ایستاده بود.|loaf of bread|یک قرص نان
“The power is off. Can I use your oven?” she asked.|پرسید «برق قطع شده. می‌تونم از فرتون استفاده کنم؟»|oven|فر
It turned out that the writer was a baker.|معلوم شد اون نویسنده در واقع نانواست.|turned out|معلوم شد
We shared a slice while the rest of the city slept.|وقتی بقیهٔ شهر خواب بودن، یه برش نون رو با هم خوردیم.|shared|با هم تقسیم کردیم
`,['Why was the window usually lit?','A baker was working at night.','A writer was finishing a book.','The street lamps were broken.','راوی در مورد نویسنده اشتباه حدس زده بود. زن شب‌ها نان می‌پخت.']),
    work('tide','B2','Against the Tide','خلاف جریان','book',3,`
Our small boat was due back before sunset.|قرار بود قایق کوچیکمون قبل از غروب برگرده.|due back|قرار است برگردد
Halfway across the bay, the wind died down.|وسط خلیج، باد فروکش کرد.|died down|فروکش کرد
My father handed me the oars without saying a word.|پدرم بی‌هیچ حرفی پاروها رو بهم داد.|oars|پاروها
For years I had turned down his offers to teach me.|سال‌ها بود که پیشنهادهاش برای آموزش رو رد کرده بودم.|turned down|رد کرده بود
Now I had no choice but to follow his lead.|حالا چاره‌ای نداشتم جز اینکه ازش پیروی کنم.|follow his lead|از او پیروی کردن
I kept rowing hard, yet the harbour barely moved closer.|محکم پارو می‌زدم، ولی بندر به‌سختی نزدیک‌تر می‌شد.|barely|به‌سختی
“Watch the water, not the clock,” he said at last.|آخرش گفت «به آب نگاه کن، به ساعت نگاه نکن.»|at last|بالاخره
He showed me how to work with the current.|نشونم داد چطور از جریان آب کمک بگیرم.|current|جریان آب
By the time we reached the pier, the sky was purple.|وقتی به اسکله رسیدیم آسمون بنفش شده بود.|pier|اسکله
I asked if we could go out again the following morning.|پرسیدم می‌شه فردا صبح دوباره بریم روی آب.|the following morning|صبح روز بعد
`,['What changed during the trip?','The narrator became willing to learn.','The father decided to sell the boat.','The wind damaged the harbour.','راوی که قبلاً آموزش رو رد می‌کرد، حالا خودش تمرین دوباره می‌خواد.']),
    work('silence','C1','A Minute of Silence','یک دقیقه سکوت','book',4,`
My brief was deceptively simple. Record a minute of absolute silence.|مأموریتم به ظاهر ساده بود. یک دقیقه سکوت مطلق ضبط کنم.|deceptively|به شکلی گمراه‌کننده
The director wanted a pause so profound that the audience would lean forward.|کارگردان مکثی چنان عمیق می‌خواست که تماشاگرها به جلو خم بشن.|profound|عمیق
I booked a studio renowned for its immaculate acoustics.|استودیویی رزرو کردم که به صدای بی‌نقصش معروف بود.|renowned|مشهور
Yet the headphones revealed the faint hum of a ventilation shaft.|اما توی هدفون صدای خفیف مجرای تهویه به گوش می‌رسید.|faint|خفیف
Once the engineer had shut it down, my own pulse became conspicuous.|وقتی مهندس خاموشش کرد، صدای نبض خودم کاملاً به گوش می‌رسید.|conspicuous|کاملاً محسوس
By midnight, every attempt at silence had yielded a different sound.|تا نیمه‌شب هر تلاشم برای ضبط سکوت به صدایی متفاوت رسیده بود.|yielded|به بار آورده بود
On impulse, I sent the director a recording of the empty theatre.|بی‌مقدمه صدای ضبط‌شدهٔ سالن خالی رو برای کارگردان فرستادم.|on impulse|بدون فکر قبلی
A seat creaked halfway through, followed by the distant rumble of a train.|وسط ضبط، صندلی‌ای جیرجیر کرد و بعد غرش دور قطاری بلند شد.|rumble|صدای بم و ممتد
She chose it without hesitation.|بدون تردید همون رو انتخاب کرد.|without hesitation|بدون تردید
What she had been after, it dawned on me, was the sound of people listening.|تازه فهمیدم چیزی که دنبالش بود، صدای گوش‌دادن آدم‌ها بود.|it dawned on me|تازه متوجه شدم
`,['What does the director’s choice imply?','A sense of anticipation mattered most.','The train needed to sound louder.','She wanted proof of a technical fault.','صدای ظریف سالن حس انتظار می‌سازه، همون چیزی که کارگردان می‌خواست.']),
    work('umbrella','A1','Under One Umbrella','زیر یک چتر','book',5,`
It is raining at the bus stop.|توی ایستگاه اتوبوس بارون میاد.|raining|در حال باریدن
My shoes are wet.|کفش‌هام خیسن.|wet|خیس
A man has a big blue umbrella.|یه مرد یه چتر آبی بزرگ داره.|umbrella|چتر
“Come here,” he says.|می‌گه «بیا اینجا.»|here|اینجا
We wait for the bus together.|با هم منتظر اتوبوس می‌مونیم.|together|با هم
The bus arrives. I have two tickets.|اتوبوس می‌رسه. من دو تا بلیت دارم.|tickets|بلیت‌ها
I give him one. “Thank you,” he says.|یکی رو بهش می‌دم. می‌گه «ممنون.»|give|دادن
Now we sit together, too.|حالا توی اتوبوس هم کنار هم می‌شینیم.|sit|نشستن
`,['What does the man get?','A bus ticket','A new umbrella','A pair of shoes','راوی برای تشکر، یکی از بلیت‌هاش رو به مرد می‌ده.']),
    work('bakery','A2','Before We Open','قبل از باز شدن مغازه','book',6,`
My first shift at the bakery started at six.|اولین شیفتم توی نانوایی ساعت شش شروع شد.|bakery|نانوایی
I had to put the fresh bread on the shelves.|باید نون تازه رو توی قفسه‌ها می‌چیدم.|shelves|قفسه‌ها
At seven, a woman came to the side door.|ساعت هفت یه خانم اومد دم درِ کناری.|side door|در کناری
“Sorry, we are still closed,” I told her.|بهش گفتم «ببخشید، هنوز باز نکردیم.»|still|هنوز
She smiled and pointed at a paper bag.|لبخند زد و به یه پاکت کاغذی اشاره کرد.|pointed at|اشاره کرد به
There were two warm croissants inside.|داخلش دو تا کروسان گرم بود.|inside|داخل
“My son makes these for me every day.”|«پسرم هر روز این‌ها رو برام درست می‌کنه.»|every day|هر روز
Just then, my boss came out of the kitchen.|همون موقع رئیسم از آشپزخونه اومد بیرون.|boss|رئیس
“Hi, Mum! I see you know our new baker.”|«سلام مامان! می‌بینم با نانوای جدیدمون آشنا شدی.»|baker|نانوا
`,['Why does the woman come early?','Her son makes her breakfast.','She wants a job.','She works on the shelves.','زن مادر رئیس بود و هر روز برای گرفتن کروسان می‌اومد.']),
    work('letter','B1','The Wrong Address','نشانی اشتباه','book',7,`
A letter arrived at my flat with the wrong name on it.|نامه‌ای به خونه‌م رسید که اسم روی اون اشتباه بود.|arrived|رسید
The stamp showed a city I had always wanted to visit.|روی تمبر شهری بود که همیشه دوست داشتم ببینم.|stamp|تمبر
I nearly opened it, but I took it downstairs instead.|نزدیک بود بازش کنم، ولی به‌جاش بردمش پایین.|nearly|نزدیک بود
The caretaker recognised the name straight away.|سرایدار فوراً اسم رو شناخت.|straight away|فوراً
The woman had moved out a month earlier.|اون خانم یک ماه پیش از اونجا رفته بود.|moved out|از خانه نقل مکان کرد
He offered to pass the letter on to her.|پیشنهاد کرد نامه رو به دستش برسونه.|pass the letter on|رساندن نامه به دیگری
A week later, I got another envelope.|یک هفته بعد یک پاکت دیگه به دستم رسید.|envelope|پاکت نامه
This time, my name was written on the front.|این بار اسم خودم رو روی پاکت نوشته بودن.|this time|این بار
Inside was a thank-you card and a spare ticket to an exhibition.|توش یه کارت تشکر و یه بلیت اضافه برای نمایشگاه بود.|exhibition|نمایشگاه
The photographs showed the very city on that stamp.|عکس‌ها دقیقاً همون شهر روی تمبر رو نشون می‌دادن.|photographs|عکس‌ها
`,['How did the narrator help?','They gave the letter to the caretaker.','They bought a new stamp.','They sent a photo overseas.','سرایدار می‌تونست نامه رو به ساکن قبلی برسونه.']),
    work('detour','B2','The Long Way Back','مسیر طولانی برگشت','book',8,`
The navigation app promised to save us forty minutes.|برنامهٔ مسیریاب وعده داد چهل دقیقه زودتر می‌رسیم.|promised|وعده داد
It led us off the motorway and up a narrow mountain road.|ما رو از بزرگراه بیرون برد و به جاده‌ای باریک در کوهستان کشوند.|motorway|بزرگراه
Before long, we lost both the signal and our patience.|طولی نکشید که هم آنتن پرید و هم صبرمون تموم شد.|before long|کمی بعد
We pulled over beside a wooden sign that pointed nowhere.|کنار یه تابلوی چوبی که به هیچ جا اشاره نمی‌کرد، توقف کردیم.|pulled over|کنار جاده توقف کردیم
A cyclist stopped to ask whether we needed a hand.|دوچرخه‌سواری ایستاد و پرسید کمک لازم داریم یا نه.|a hand|کمک
She drew a map on the back of a receipt.|پشت یک رسید برامون نقشه کشید.|receipt|رسید
Her route took us through a village above the clouds.|مسیرش ما رو از روستایی بالای ابرها رد کرد.|route|مسیر
We stayed for lunch and missed the ferry altogether.|برای ناهار موندیم و کلاً به کشتی نرسیدیم.|ferry|کشتی مسافربری
Months later, neither of us could recall the name of the port.|ماه‌ها بعد هیچ‌کدوممون اسم بندر یادمون نمی‌اومد.|recall|به خاطر آوردن
We could both draw that map from memory.|ولی هر دومون می‌تونستیم اون نقشه رو از حفظ بکشیم.|from memory|از حفظ
`,['What did the travellers remember best?','The cyclist’s directions','The name of the port','The ferry timetable','با اینکه به کشتی نرسیدن، مسیر فرعی به‌یادموندنی‌ترین بخش سفر شد.']),
    work('orbit','C1','Borrowed Light','نور عاریتی','book',9,`
On my final evening at the observatory, a visitor asked to see the future.|آخرین شب کارم در رصدخانه، بازدیدکننده‌ای خواست آینده رو ببینه.|observatory|رصدخانه
I was accustomed to requests for Saturn, occasionally for a passing comet.|معمولاً ازم می‌خواستن زحل و گاهی هم دنباله‌داری در حال عبور رو نشون بدم.|accustomed to|عادت‌کرده به
This particular request caught me off guard.|این درخواست خاص غافلگیرم کرد.|caught me off guard|غافلگیرم کرد
I explained that even moonlight reaches us with a slight delay.|توضیح دادم که حتی نور ماه هم با کمی تأخیر به ما می‌رسه.|delay|تأخیر
The more distant the object, the further into the past we peer.|هرچه جرم دورتر باشه، به گذشتهٔ دورتری نگاه می‌کنیم.|peer|با دقت نگاه کردن
She considered this apparent limitation with remarkable composure.|با خونسردی عجیبی به این محدودیت ظاهری فکر کرد.|composure|خونسردی
Then she handed the eyepiece to her daughter, who had been waiting patiently.|بعد چشمی تلسکوپ رو به دخترش داد که با حوصله منتظر مونده بود.|eyepiece|چشمی تلسکوپ
The girl began to sketch the craters in a battered notebook.|دختر توی دفتر کهنه‌ای شروع به کشیدن دهانه‌های ماه کرد.|craters|دهانه‌های برخوردی
Her mother nudged me and gestured towards the drawing.|مادرش آروم بهم زد و به طرح اشاره کرد.|nudged|آرام با آرنج زد
I had taken her question far too literally.|سؤالش رو بیش از حد تحت‌اللفظی فهمیده بودم.|literally|به معنای تحت‌اللفظی
`,['What might “the future” refer to?','The girl’s potential','A comet’s arrival time','A fault in the instrument','مادر با اشاره به دخترش نشون داد که منظورش استعداد و آیندهٔ اوست.'])
  ]
  const films=[
    work('scarf','A2','The Red Scarf','شال قرمز','film',0,`
I almost missed my train this morning.|امروز صبح نزدیک بود از قطار جا بمونم.|almost|نزدیک بود
I got on just as the doors closed.|درست موقع بسته شدن درها سوار شدم.|got on|سوار شدم
Then I saw my red scarf outside.|بعدش شال قرمزم رو بیرون دیدم.|scarf|شال گردن
It was still on the bench!|هنوز روی نیمکت بود!|bench|نیمکت
A guard picked it up and smiled.|یه مأمور شال رو برداشت و لبخند زد.|picked it up|آن را برداشت
He put it on the next train for me.|برام گذاشتش توی قطار بعدی.|next train|قطار بعدی
`,['Where did the guard find the scarf?','On the bench','Inside a suitcase','Under a seat on the train','شال روی نیمکت ایستگاه جا مونده بود.'],[0,3.24,6.53,9.85,13.55,16.53]),
    work('coffee','B1','On the House','مهمان ما','film',1,`
I was about to close the café.|داشتم کافه رو می‌بستم.|about to|در آستانهٔ انجام کاری
A man outside was soaked to the skin.|مردی بیرون تا مغز استخون خیس شده بود.|soaked to the skin|سرتاپا خیس
I made an extra cup of coffee.|یه فنجون قهوهٔ اضافه درست کردم.|cup of coffee|فنجان قهوه
He asked how much he owed me.|پرسید چقدر باید بهم بده.|owed|بدهکار بود
I told him it was on the house.|بهش گفتم مهمون کافه‌ست.|on the house|به حساب کافه، رایگان
The next day, he brought me breakfast.|فرداش برام صبحونه آورد.|brought|آورد
`,['What does “on the house” mean here?','The café paid for the drink.','The cup was upstairs.','He was asked to pay later.','وقتی کافه چیزی رو مهمونت می‌کنه، این عبارت رو به کار می‌برن.'],[0,3.45,7.08,11.4,14.18,17.69]),
    work('light','B2','One Last Look','آخرین نگاه','film',2,`
The old lighthouse was about to be torn down.|قرار بود فانوس دریایی قدیمی رو خراب کنن.|torn down|تخریب‌شده
I went back for one last look.|برگشتم تا برای آخرین بار بهش نگاه کنم.|one last look|یک نگاه آخر
Under a loose board, I came across a box.|زیر یه تختهٔ لق، اتفاقی یه جعبه پیدا کردم.|came across|اتفاقی پیدا کردم
I expected to find my mother's letters.|انتظار داشتم نامه‌های مادرم رو پیدا کنم.|expected|انتظار داشتم
Instead, there was a photograph of two girls.|جاش یه عکس از دو تا دختر بود.|instead|در عوض
Until that night, I thought my mother was an only child.|تا اون شب فکر می‌کردم مادرم تک‌فرزند بوده.|only child|تک‌فرزند
`,['Why is the discovery surprising?','It challenges a belief about the family.','The box is full of money.','There are letters from the director.','دیدن عکس باعث شد راوی در مورد تک‌فرزند بودن مادرش شک کنه.'],[0,4.12,8.15,12.39,16.50,20.72])
  ]
  const all=[...books,...films]
  const words=all.flatMap(b=>b.lines.map(x=>({id:x.id,en:x.term,fa:x.meaning,example:x.en,translation:x.fa,level:b.level,source:b.title})))
  return {all,books,films,words}
})()
if(typeof module!=='undefined')module.exports=Stories
