// An independent language-pair pack. The selection key stays stable across releases.
const english = {
  key: 'en-GB.fa', target: 'English', native: 'فارسی', voice: 'en-GB', rtl: true,
  levels: { A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate', B2: 'Upper intermediate', C1: 'Advanced' },
  units: [
    ['A1', 'Hello, London', 'آشنایی و معرفی خودت', 'MessageCircle', [
      ["Hi, I'm Sam.", 'سلام، من سَم هستم.'],
      ["What's your name?", 'اسمت چیه؟'],
      ["I'm from Iran.", 'من اهل ایرانم.'],
      ["Nice to meet you.", 'از آشنایی باهات خوشحالم.']
    ], 'برای معرفی خودت می‌تونی فعل «هستم» رو با ضمیر کوتاه کنی.'],
    ['A1', 'At the café', 'سفارش دادن در کافه', 'Coffee', [
      ["Can I have a tea, please?", 'میشه یه چای بهم بدین؟'],
      ["No sugar, thanks.", 'بدون شکر، ممنون.'],
      ["How much is it?", 'قیمتش چقدره؟'],
      ["That's all, thank you.", 'همین بود، ممنونم.']
    ], 'برای سفارش مؤدبانه، خواهشت رو به صورت سؤال بگو و آخرش «لطفاً» اضافه کن.'],
    ['A1', 'My day', 'صحبت دربارهٔ کارهای روزمره', 'Sun', [
      ['I get up at seven.', 'ساعت هفت بیدار می‌شم.'],
      ['I walk to work.', 'پیاده می‌رم سر کار.'],
      ['I have lunch at noon.', 'ظهر ناهار می‌خورم.'],
      ['I go to bed early.', 'زود می‌خوابم.']
    ], 'برای کارهایی که مرتب انجام می‌دی از حال ساده استفاده کن.'],
    ['A1', 'Finding your way', 'پرسیدن آدرس و پیدا کردن مسیر', 'MapPin', [
      ["Where is the station?", 'ایستگاه کجاست؟'],
      ["Go straight ahead.", 'مستقیم برو.'],
      ["Turn left here.", 'اینجا بپیچ به چپ.'],
      ["It's on your right.", 'سمت راستته.']
    ], 'برای راهنمایی مستقیم، جمله رو با خود فعل شروع کن.'],
    ['A2', 'On the move', 'خرید بلیت و سفر با قطار', 'TrainFront', [
      ["I'd like a return ticket.", 'یه بلیت رفت‌وبرگشت می‌خوام.'],
      ['Which platform do I need?', 'باید برم کدوم سکو؟'],
      ['When does the train leave?', 'قطار کی حرکت می‌کنه؟'],
      ["Is this seat taken?", 'این صندلی خالیه یا کسی اینجا می‌شینه؟']
    ], 'برای پرسیدن زمان حرکت قطار از حال ساده استفاده می‌کنیم چون برنامهٔ ثابتی داره.'],
    ['A2', 'Shopping around', 'امتحان کردن و خرید لباس', 'ShoppingBag', [
      ["Can I try this on?", 'می‌تونم اینو پرو کنم؟'],
      ["Do you have a larger size?", 'سایز بزرگ‌تر دارین؟'],
      ["It fits me well.", 'اندازه‌م خوبه.'],
      ["I'll take it.", 'همینو برمی‌دارم.']
    ], 'وقتی همین الان تصمیم به خرید می‌گیری از ساختار آینده برای اعلام تصمیم استفاده کن.'],
    ['A2', 'Yesterday', 'تعریف کردن اتفاق‌های دیروز', 'Sunset', [
      ['I missed the bus.', 'از اتوبوس جا موندم.'],
      ['I went home early.', 'زود رفتم خونه.'],
      ['We saw a film.', 'یه فیلم دیدیم.'],
      ["I didn't sleep well.", 'خوب نخوابیدم.']
    ], 'در گذشتهٔ منفی، زمان روی فعل کمکی میاد و فعل اصلی به شکل ساده برمی‌گرده.'],
    ['A2', 'At university', 'سؤال پرسیدن در کلاس', 'GraduationCap', [
      ['Could you say that again?', 'میشه دوباره بگین؟'],
      ["What does this word mean?", 'این کلمه یعنی چی؟'],
      ['Can I borrow your notes?', 'میشه جزوه‌ات رو قرض بگیرم؟'],
      ["When is the exam?", 'امتحان کِیه؟']
    ], 'برای درخواست تکرار جمله، استفاده از حالت مؤدبانهٔ «می‌شه» در کلاس خیلی طبیعیه.'],
    ['B1', 'Making plans', 'قرار گذاشتن با دوستان', 'CalendarDays', [
      ["Are you free this evening?", 'امشب وقت داری؟'],
      ["Do you fancy a coffee?", 'دلت یه قهوه می‌خواد؟'],
      ["Let's meet at six.", 'بیا ساعت شش همدیگه رو ببینیم.'],
      ["That works for me.", 'برای من مناسبه.']
    ], 'در انگلیسی بریتانیایی می‌تونی برای دعوت دوستانه بپرسی طرف هوس انجام کاری رو داره یا نه. بعد از این فعل اسم یا فعل با پسوند «اینگ» میاد.'],
    ['B1', 'Small talk', 'شروع یک گفت‌وگوی دوستانه', 'MessagesSquare', [
      ["How's your week going?", 'هفته‌ات چطور می‌گذره؟'],
      ["Have you been here before?", 'قبلاً اینجا اومدی؟'],
      ["What do you do for fun?", 'برای تفریح چیکار می‌کنی؟'],
      ["It was lovely chatting with you.", 'از گپ زدن باهات خیلی خوشحال شدم.']
    ], 'برای پرسیدن دربارهٔ تجربه‌ای تا این لحظه، بدون اشاره به زمان مشخص، از حال کامل استفاده کن.'],
    ['B1', 'Changing plans', 'عوض کردن برنامه در لحظهٔ آخر', 'Clock3', [
      ["Something has come up.", 'یه کاری برام پیش اومده.'],
      ["I'm running a little late.", 'یه کم دیرم شده.'],
      ["Can we put it off until Friday?", 'می‌تونیم تا جمعه عقبش بندازیم؟'],
      ["Thanks for being flexible.", 'ممنون که باهام راه اومدی.']
    ], 'وقتی به جای اسم از ضمیر استفاده می‌کنی، ضمیر بین دو بخش فعل «عقب انداختن» قرار می‌گیره.'],
    ['B1', 'At work', 'هماهنگ کردن کارها با همکارها', 'BriefcaseBusiness', [
      ["Could you cover my shift?", 'می‌تونی جای من شیفت وایسی؟'],
      ["I'll check my schedule.", 'برنامه‌ام رو چک می‌کنم.'],
      ["I'll get back to you tomorrow.", 'فردا بهت جواب می‌دم.'],
      ["I really appreciate your help.", 'واقعاً ممنونم که کمکم کردی.']
    ], 'برای قول دادن دربارهٔ کاری که بعداً انجام می‌دی از ساختار آیندهٔ ساده استفاده کن.'],
    ['B2', 'Giving opinions', 'بیان دیدگاه و مخالفت مؤدبانه', 'MessageSquareText', [
      ["I see where you're coming from.", 'می‌فهمم چرا این نظر رو داری.'],
      ["I'm not entirely convinced.", 'هنوز کاملاً قانع نشدم.'],
      ["It depends on the situation.", 'بستگی به شرایط داره.'],
      ["Let's look at it another way.", 'بیا از یه زاویهٔ دیگه نگاهش کنیم.']
    ], 'برای اینکه مخالفتت ملایم‌تر به نظر بیاد، اول نشون بده حرف طرف مقابل رو فهمیدی.'],
    ['B2', 'Job interviews', 'حرف زدن دربارهٔ تجربهٔ کاری', 'Laptop', [
      ["I thrive under pressure.", 'زیر فشار خوب عمل می‌کنم.'],
      ["I took the lead on that project.", 'هدایت اون پروژه رو به عهده گرفتم.'],
      ["I handled a tight deadline.", 'از پس یک مهلت خیلی کوتاه براومدم.'],
      ["I'm keen to develop my skills.", 'مشتاقم مهارت‌هام رو تقویت کنم.']
    ], 'برای بیان توانایی کلی از حال ساده و برای آوردن یک مثال واقعی از گذشتهٔ ساده استفاده کن.'],
    ['B2', 'What if?', 'حرف زدن دربارهٔ موقعیت‌های فرضی', 'Compass', [
      ["If I had time, I'd join you.", 'اگه وقت داشتم، باهات می‌اومدم.'],
      ["What would you do instead?", 'به جاش چه کار می‌کردی؟'],
      ["If I were you, I'd wait.", 'اگه جای تو بودم صبر می‌کردم.'],
      ["I'd rather stay at home.", 'ترجیح می‌دم خونه بمونم.']
    ], 'در شرطی نوع دوم، شکل گذشته به فرضی بودن وضعیت فعلی اشاره می‌کنه.'],
    ['B2', 'Telling a story', 'تعریف کردن یک خاطره', 'BookOpen', [
      ["It all started last summer.", 'همه‌چیز تابستون قبل شروع شد.'],
      ["We had barely left the house.", 'تازه از خونه بیرون اومده بودیم.'],
      ["Out of the blue, it started raining.", 'یه‌دفعه بارون گرفت.'],
      ["It turned out to be worth it.", 'آخرش معلوم شد ارزشش رو داشت.']
    ], 'برای اتفاقی که قبل از یک اتفاق دیگه در گذشته رخ داده از گذشتهٔ کامل استفاده کن.'],
    ['C1', 'Reading the room', 'تشخیص و بیان منظور غیرمستقیم', 'Eye', [
      ["I got the impression she was hesitant.", 'حس کردم مردد بود.'],
      ["I may have misread the situation.", 'شاید برداشت اشتباهی از موقعیت داشتم.'],
      ["His silence spoke volumes.", 'سکوتش خودش گویای خیلی چیزها بود.'],
      ["I decided to let it slide.", 'تصمیم گرفتم ازش بگذرم.']
    ], 'وقتی دربارهٔ برداشتت از رفتار کسی مطمئن نیستی از ساختار احتمال در گذشته کمک بگیر.'],
    ['C1', 'Negotiating', 'مذاکره و رسیدن به توافق', 'BriefcaseBusiness', [
      ["Is there any room for manoeuvre?", 'جایی برای انعطاف هست؟'],
      ["We're willing to meet you halfway.", 'حاضریم تا حدی باهاتون کنار بیایم.'],
      ["That's a sticking point for us.", 'این برای ما مانع توافقه.'],
      ["Let's settle on a figure.", 'بیاین سر یه مبلغ توافق کنیم.']
    ], 'اصطلاح «نیمهٔ راه به هم رسیدن» یعنی هر دو طرف کمی کوتاه بیان تا به توافق برسن.'],
    ['C1', 'Thinking critically', 'ارزیابی شواهد و استدلال', 'Lightbulb', [
      ["That assumption warrants closer scrutiny.", 'اون فرض نیاز به بررسی دقیق‌تری داره.'],
      ["The evidence is far from conclusive.", 'شواهد به هیچ وجه قطعی نیستن.'],
      ["Correlation does not imply causation.", 'همبستگی به معنای رابطهٔ علّی نیست.'],
      ["We should reserve judgement for now.", 'بهتره فعلاً درباره‌اش قضاوت نکنیم.']
    ], 'برای بیان نتیجه‌ای که هنوز شواهد کافی نداره لحن محتاطانه انتخاب کن.'],
    ['C1', 'Looking back', 'تحلیل تصمیم‌ها و تجربه‌های گذشته', 'RotateCcw', [
      ["In hindsight, I should have spoken up.", 'حالا که فکر می‌کنم باید حرفم رو می‌زدم.'],
      ["I took their support for granted.", 'حمایتشون رو بدیهی فرض کردم.'],
      ["Had I known, I would have stayed.", 'اگه می‌دونستم، می‌موندم.'],
      ["It was a blessing in disguise.", 'در ظاهر بد بود اما آخرش به خیرم شد.']
    ], 'در شرطی نوع سوم می‌شه به جای «اگر»، فعل کمکی گذشتهٔ کامل رو قبل از فاعل آورد.']
  ].map(([level,title,fa,icon,pairs,tip], i) => ({
    id: 'en-' + level + '-' + (i % 4 + 1), level, title, fa, icon, tip,
    cards: pairs.map(([en,fa],j) => ({id:'en-' + level + '-' + (i % 4 + 1) + '-' + j,en,fa}))
  })),
  placement: [
    ["My sister ___ in London.", ["live","lives","living"],1],
    ["We ___ to the coast last weekend.", ["go","have gone","went"],2],
    ["I've lived here ___ 2023.", ["since","for","during"],0],
    ["Would you mind ___ the window?", ["to open","opening","open"],1],
    ["If I ___ in your shoes, I'd take the offer.", ["would be","am","were"],2],
    ["The train had already left ___ we got there.", ["by the time","until","during"],0],
    ["Only later ___ the cost of the delay.", ["we realised","did we realise","we have realised"],1],
    ["Her findings call the original claim ___ question.", ["in","on","into"],2]
  ],
  scenarios: [
    ['Everyday life','What was the best part of your day?', 'بهترین قسمت روزت چی بود؟'],
    ['At a café','Welcome! What can I get you today?', 'خوش اومدی! امروز چی برات بیارم؟'],
    ['Job interview','Tell me about a project you enjoyed working on.', 'از پروژه‌ای بگو که از کار کردن روش لذت بردی.'],
    ['Travel','Your train is delayed. What would you like to ask at the desk?', 'قطارت تأخیر داره. از مسئول باجه چی می‌خوای بپرسی؟'],
    ['Making plans','Are you free this weekend? Let’s plan something.', 'این آخر هفته وقت داری؟ بیا یه برنامه‌ای بچینیم.'],
    ['Story club','Tell me about a story or film you just finished.', 'از داستان یا فیلمی که همین الان تموم کردی برام بگو.'],
    ['At university','Could you explain your project in two sentences?', 'می‌تونی پروژه‌ات رو توی دو جمله توضیح بدی؟'],
    ['At work','Can you cover my shift this Friday?', 'می‌تونی این جمعه به‌جای من شیفت وایسی؟'],
    ['New in town','What has surprised you most since you moved here?', 'از وقتی به اینجا اومدی چی از همه بیشتر غافلگیرت کرده؟']
  ],
  sample: [
    ['I left my plans on the kitchen table.', 'برنامه‌هام رو روی میز آشپزخونه جا گذاشتم.'],
    ['The morning train was running late.', 'قطار صبح تأخیر داشت.'],
    ['I took the long way by the river.', 'از راه طولانی کنار رودخونه رفتم.'],
    ['Some things are worth the wait.', 'بعضی چیزها ارزش صبر کردن رو دارن.']
  ]
}
if (typeof module !== 'undefined') module.exports = english
