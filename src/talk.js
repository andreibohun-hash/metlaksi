/* Слова: реплики пассажиров, отзывы, подсказки, смены. Пара [рус, англ]; T_ выбирает язык (?lang=en).
   Реплики короткие: их читают на лету. Поводы: board — сел, idle — просто едет, stunt — лихой трюк, hit — удар, boost — ускорение, late — опаздываем, end — почти приехали, остальное — причуда гостя. */

const EN = /[?&]lang=en/.test(location.search), tr = (ru, en) => (EN ? en : ru), T_ = (p) => p[EN ? 1 : 0];

const LINES = {
  stud: {
    board: [['На экзамен! Опаздываю!', 'Exam! I am so late!'], ['Моя метла опять сломалась', 'My broom broke again'], ['Скидка студентам есть?', 'Any student discount?']],
    idle: [['Почти выучила билет', 'Almost learned my notes'], ['Красиво! А внизу пробки', 'Pretty! No traffic up here'], ['Конспект не выпал?', 'Did my notes fall out?']],
    stunt: [['Так меня не учили!', 'They never taught me that!'], ['Ого! Ещё так можно?', 'Whoa! Do that again!'], ['Расскажу всему курсу!', 'I am telling everyone!']],
    zap: [['Волосы дыбом!', 'My hair stands up!'], ['Облетайте тучки!', 'Go around the clouds!']], hit: [['Ай! Я без диплома ещё!', 'Ow! I have not graduated yet!'], ['Это точно дорога?', 'Is this really the road?'], ['Мои косточки!', 'My poor bones!']],
    boost: [['Вот это метла!', 'What a broom!'], ['Быстре-е-ей!', 'Faste-e-er!']],
    late: [['Экзамен уже начался…', 'The exam has started…']], end: [['Вижу, вижу! Приехали!', 'I see it! We are here!']],
  },
  gran: {
    board: [['Гони, милок! С ветерком!', 'Floor it, dearie!'], ['Только не ползи улиткой', 'Do not crawl like a snail'], ['Агафья. Люблю петли', 'Agatha. I love loops']],
    idle: [['Скучно едем…', 'Boring…'], ['На печке быстрее летала', 'My old stove flew faster'], ['Уснула бы, да шумно', 'I would nap, but it is loud'], ['Где виражи, милок?', 'Where are the stunts, dearie?']],
    stunt: [['Ещё! Ещё разок!', 'Again! Again!'], ['Вот это по-нашему!', 'Now we are talking!'], ['Юбку держу — жми!', 'Skirt held — go!'], ['Ха-ха! Молодею!', 'Ha! I feel sixteen!']],
    zap: [['Ух, бодрит!', 'Ooh, bracing!'], ['Завивка, и бесплатно!', 'A perm, and for free!']], hit: [['Ха! Щекотно!', 'Ha! That tickles!'], ['И это всё?', 'Is that all?']],
    boost: [['Йу-ху-у-у!', 'Yoo-hoo-oo!'], ['Поддай жару!', 'More heat!']],
    late: [['Пирожки стынут!', 'My pies are getting cold!']], end: [['Уже? Давай ещё кружок!', 'Already? One more lap!']],
  },
  prof: {
    board: [['Осторожнее, я в шляпе!', 'Careful, I wear a hat!'], ['Без фокусов, прошу вас', 'No tricks, I beg you'], ['Лекция через минуту!', 'My lecture is in a minute!']],
    idle: [['Держитесь правее башни', 'Keep right of the tower'], ['По расчётам, мы падаем', 'By my maths, we are falling'], ['Закрою глаза. Так лучше', 'Eyes closed. Much better']],
    stunt: [['Безобразие!', 'Outrageous!'], ['Куда вы смотрите?!', 'Where are you looking?!'], ['Борода! Моя борода!', 'My beard! My beard!']],
    zap: [['Меня ударило током!', 'I got a shock!'], ['Грозу надо огибать!', 'One flies around storms!']], hit: [['Я буду жаловаться!', 'I shall complain!'], ['Я же профессор!', 'I am a professor!']],
    boost: [['Помедленне-е-е!', 'Slower, ple-e-ease!'], ['Мама!', 'Mother!']],
    late: [['Студенты уже ушли!', 'The students have left!']], end: [['Неужели живой?', 'Am I still alive?']],
    hat: [['Моя шляпа! Ловите!', 'My hat! Catch it!']], got: [['Шляпа спасена! Браво!', 'The hat is safe! Bravo!']], lost: [['Прощай, шляпа…', 'Farewell, hat…']],
  },
  gob: {
    board: [['Время — золото. Живее!', 'Time is gold. Move!'], ['Плачу много. Лети быстро', 'I pay well. Fly fast'], ['Счётчик не накручивай!', 'Do not rig the meter!']],
    idle: [['Тик-так, тик-так…', 'Tick-tock, tick-tock…'], ['Я считаю повороты', 'I am counting the turns'], ['Пешком дешевле', 'Walking is cheaper']],
    stunt: [['Срезал? Одобряю', 'A shortcut? Approved'], ['Экономия! Обожаю', 'Savings! I love it']],
    zap: [['Монеты заискрили!', 'My coins are sparking!'], ['За искры не плачу!', 'I pay nothing for sparks!']], hit: [['За это вычту!', 'I will deduct that!'], ['Мой монокль!', 'My monocle!']],
    boost: [['Вот за это я плачу!', 'This is what I pay for!'], ['Быстрее денег!', 'Faster than money!']],
    late: [['Я теряю деньги!', 'I am losing money!'], ['Процент пошёл!', 'Interest is ticking!']], end: [['Чек. Мне нужен чек', 'Receipt. I need a receipt']],
  },
  troll: {
    board: [['Гоша хочет летать', 'Gosha wants to fly'], ['Метла маленькая. Гоша большой', 'Small broom. Big Gosha']],
    idle: [['Облако. Мягкое?', 'Cloud. Soft?'], ['Гоша не боится', 'Gosha not scared'], ['Птичка! Привет, птичка!', 'Birdie! Hello, birdie!']],
    stunt: [['Хрусь! Ещё!', 'Crunch! More!'], ['Гоша сломал. Хорошо!', 'Gosha broke it. Good!'], ['Бум! Ха-ха!', 'Boom! Ha-ha!']],
    zap: [['Тучка кусается', 'Cloud bites'], ['Гоше щекотно', 'Gosha tickled']], hit: [['Стена обиделась?', 'Is the wall upset?'], ['Щекотно', 'Tickles']],
    boost: [['У-у-у-у-у!', 'Woo-oo-oo!'], ['Гоша — птица!', 'Gosha is a bird!']],
    late: [['Гоша кушать хочет', 'Gosha is hungry']], end: [['Земля! Гоша скучал', 'Ground! Gosha missed it']],
  },
  mer: {
    board: [['Кадку держите ровно!', 'Keep the tub level!'], ['Не расплескайте меня!', 'Do not spill me!']],
    idle: [['Какой бриз! Почти море', 'What a breeze! Almost the sea'], ['Плеснёте водички?', 'A splash of water, please?'], ['Хвост отлежала…', 'My tail is numb…']],
    stunt: [['Как на волне!', 'Like riding a wave!'], ['Плюх! Ещё!', 'Splash! Again!']],
    zap: [['Вода и молния? Серьёзно?', 'Water and lightning? Really?'], ['Меня бьёт током!', 'I am getting zapped!']], hit: [['Я же пролилась!', 'I spilled!'], ['Моя вода!', 'My water!']],
    boost: [['Брызги-и-и!', 'Splashes-s-s!'], ['Полный вперёд!', 'Full ahead!']],
    late: [['Я высыхаю!', 'I am drying out!']], end: [['Пахнет берегом!', 'I smell the shore!']],
    turn: [['Не так круто! Вода!', 'Not so sharp! The water!']], refill: [['Ах, свежая водичка!', 'Ah, fresh water!']],
  },
  drag: {
    board: [['Пыщ? Такси!', 'Pshh? Taxi!'], ['Ты не мама. Полетели!', 'You are not mum. Let us fly!']],
    idle: [['Пыщ-пыщ-пыщ!', 'Pshh-pshh-pshh!'], ['А там мама? А там?', 'Is mum there? Or there?'], ['Я тоже так умею! Почти', 'I can do that too! Almost']],
    stunt: [['Уи-и-и-и!', 'Whee-e-e!'], ['Ещё пыщ!', 'More pshh!']],
    zap: [['Бз-з-з! Ещё!', 'Bzzz! Again!'], ['Ай, щиплется!', 'Ow, it stings!']], hit: [['Пык!', 'Bonk!'], ['Бо-бо…', 'Ouchie…']],
    boost: [['Пыщ-пы-ы-ыщ!', 'Psh-pshhh!']],
    late: [['Мама ругаться будет', 'Mum will be cross']], end: [['Мама! Я летал!', 'Mum! I flew!']],
    ach: [['А… а… а-а-а…', 'Ah… ah… aaah…']], sneeze: [['А-ПЧХИ!', 'AH-CHOO!']],
  },
  mail: {
    board: [['Разносите сами. Ух!', 'Deliver it yourself. Hoo!'], ['Мы бастуем. Держи тюки', 'We are on strike. Take it']], idle: [], stunt: [], zap: [], hit: [], boost: [], late: [], end: [],
    good: [['Прямо в щель!', 'Right in the slot!'], ['Доставлено!', 'Delivered!'], ['Лови посылку!', 'Special delivery!']], miss: [['Мимо! Посылка потерялась', 'Missed! Parcel lost']],
  },
};
const REVIEWS = { // [звёзды от, текст]; берётся самый строгий подходящий порог
  stud: [[5, ['Успела раньше профессора. Сдала на отлично!', 'Beat the professor there. Top marks!']], [5, ['Летели так, что конспект выучился сам.', 'We flew so well my notes learned themselves.']], [4, ['Быстро. Завтрак остался над озером, но это мелочи.', 'Fast. My breakfast stayed over the lake, no matter.']], [3, ['Я доехала. Причёска — нет.', 'I arrived. My hairdo did not.']], [2, ['Опоздала, зато видела шпиль очень близко.', 'Late, but I saw the spire very closely.']], [1, ['Пешком через лес было бы безопаснее.', 'Walking through the forest would be safer.']]],
  gran: [[5, ['Сорок лет так не хохотала! Беру абонемент.', 'Have not laughed so hard in forty years! Season pass, please.']], [5, ['Вставную челюсть вышлите почтой. Оно того стоило!', 'Mail me my dentures. Worth it!']], [4, ['Хорошо, но мало. В моё время летали вверх ногами.', 'Good, but not enough. We used to fly upside down.']], [3, ['Едет как внук на экзамен: всё по правилам.', 'Drives like my grandson at an exam: by the book.']], [2, ['Успела связать носок. Два.', 'I had time to knit a sock. Two.']], [1, ['Уснула. Верните деньги и молодость.', 'Fell asleep. Return my money and my youth.']]],
  prof: [[5, ['Точность, такт и шляпа на месте. Зачёт.', 'Precision, manners, and the hat in place. Pass.']], [4, ['Меня укачало, но в научных целях.', 'I got airsick, but for science.']], [3, ['Шляпа видела больше, чем я.', 'My hat saw more than I did.']], [2, ['Борода развевалась без моего разрешения.', 'My beard waved without permission.']], [1, ['Пишу жалобу. Уже третий лист.', 'Writing a complaint. Page three.']]],
  gob: [[5, ['Довёз раньше срока. Подозрительно. Но пять.', 'Arrived early. Suspicious. But five stars.']], [4, ['Быстро. Мог бы и дешевле.', 'Fast. Could be cheaper.']], [3, ['Пока ехали, пересчитал все башни. Дважды.', 'Counted every tower on the way. Twice.']], [2, ['За это время золото подешевело.', 'Gold went down while we flew.']], [1, ['Увидимся в гоблинском суде.', 'See you in goblin court.']]],
  troll: [[5, ['ГОША ЛЕТАЛ! ГОША ЛУЧШИЙ!', 'GOSHA FLEW! GOSHA BEST!']], [5, ['Столб сломал, мост видел. Хороший день.', 'Broke a pillar, saw a bridge. Good day.']], [4, ['Высоко. Красиво. Хочу есть.', 'High. Pretty. Hungry.']], [3, ['Метла скрипела. Гоша молчал.', 'Broom creaked. Gosha stayed quiet.']], [2, ['Гошу трясло. Гоша не погремушка.', 'Gosha was shaken. Gosha is not a rattle.']], [1, ['Гоша дальше пешком.', 'Gosha walks from here.']]],
  mer: [[5, ['Ни капли мимо! Кадка в восторге.', 'Not a drop lost! The tub is thrilled.']], [4, ['Чуть расплескали, зато с видом на озеро.', 'Spilled a little, but with a lake view.']], [3, ['Половина меня осталась над лесом.', 'Half of me stayed over the forest.']], [2, ['Приехала в сухой кадке. В сухой!', 'Arrived in a dry tub. Dry!']], [1, ['Я теперь вяленая.', 'I am dried fish now.']]],
  drag: [[5, ['Пыщ! Пыщ-пыщ! (Перевод: лучшее такси в жизни.)', 'Pshh! Pshh! (Translation: best taxi ever.)']], [4, ['Ррр. (Перевод: хорошо, но мало огня.)', 'Rrr. (Translation: nice, needs more fire.)']], [3, ['Фыр. (Перевод: сойдёт.)', 'Hmpf. (Translation: it will do.)']], [2, ['Пф. (Перевод: мама летает лучше.)', 'Pff. (Translation: mum flies better.)']], [1, ['Отзыв сгорел вместе с квитанцией.', 'The review burned with the receipt.']]],
  mail: [[5, ['Профсоюз сов встревожен: вы работаете лучше нас.', 'The owl union is worried: you do our job better.']], [4, ['Почти всё дошло. Одну посылку доедает дракон.', 'Almost all arrived. A dragon is eating one parcel.']], [3, ['Половина довольна, половина ищет посылки на крыше.', 'Half are happy, half search the roof.']], [2, ['Посылки нашли рыбаки. Благодарят.', 'Fishermen found the parcels. They say thanks.']], [1, ['Забастовка продолжается. Вам бы тоже.', 'The strike goes on. You should join.']]],
};
const HAT_LOST = ['Шляпу так и не нашли.', 'The hat was never found.'], HAT_GOT = ['Водитель поймал мою шляпу на лету. Зачёт!', 'The driver caught my hat mid-air. Pass!'];
function reviewOf(r, k) { // r — поездка из ядра, k — номер для разнообразия
  if (r.who === 'prof' && r.hat === 3 && r.stars < 5) return T_(HAT_LOST); if (r.who === 'prof' && r.hat === 2 && r.stars >= 4) return T_(HAT_GOT); const L = REVIEWS[r.who].filter((q) => q[0] === r.stars); return T_((L.length ? L : REVIEWS[r.who])[k % Math.max(1, L.length)][1]);
}

const STUNT = { near: ['Впритирку', 'Close shave'], dodge: ['Увернулись', 'Dodged'], skim: ['По воде', 'Water skim'], dive: ['Пике', 'Dive'], smash: ['В щепки', 'Smashed'], hat: ['Шляпа поймана', 'Hat caught'], gate: ['Лихо', 'Daring'] };
const WHOS = { mail: ['Посылки', 'Parcels'] }; // остальные имена — в GUESTS
const whoName = (k) => (k === 'mail' ? T_(WHOS.mail) : tr(GUESTS[k].name, GUESTS[k].en));

const NEWS = { // что нового в смене: портрет, заголовок, как с этим летать
  1: [['stud', ['Студентка', 'Student'], ['Просто довезите. Монеты на тропе копят турбо.', 'Just get her there. Coins on the trail charge your turbo.']], ['gran', ['Бабушка Агафья', 'Granny Agatha'], ['Обожает лихачить: летайте впритирку и под арками.', 'Loves daring: fly close to walls and under arches.']]],
  2: [['mail', ['Совы бастуют', 'Owls on strike'], ['Посылки разносите вы. Пролетите рядом с ящиком на шаре, и посылка прыгнет туда сама.', 'You deliver now. Fly past a balloon mailbox and the parcel hops in.']], ['prof', ['Профессор Бородун', 'Professor Beardwell'], ['Если сдует шляпу, догоните её.', 'If his hat blows off, chase it.']]],
  3: [['troll', ['Тролль Гоша', 'Gosha the Troll'], ['Тяжёлый и поворачивает неохотно. Зато с ним метла ломает преграды.', 'Heavy and slow to turn, but the broom smashes obstacles.']]],
  4: [['gob', ['Гоблин Скрипуч', 'Creak the Goblin'], ['Платит щедро, ждать не умеет. Берегите для него турбо.', 'Pays well, hates waiting. Save your turbo.']]],
  5: [['mer', ['Русалка Мила', 'Mila the Mermaid'], ['На резких поворотах кадка плещется. Пройдите низко над озером, и вода вернётся.', 'Sharp turns spill the tub. Skim the lake to refill it.']]],
  6: [['drag', ['Дракончик Уголёк', 'Ember the Dragon'], ['Чихает огнём: метлу бросает вперёд, преграды — в щепки.', 'Sneezes fire: the broom leaps and obstacles burst.']]],
  0: [['gran', ['Без часов', 'No clock'], ['Все пассажиры, вся долина, никакой спешки.', 'All guests, the whole valley, no rush.']]],
};
const DAY_EN = { 0: 'Free flight', 1: 'First day', 2: 'Owls on strike', 3: 'Fog and trolls', 4: 'Night shift', 5: 'Thunderstorm', 6: 'Dragon dawn' };
const LOOK_RU = { r1: ['закат', 'sunset'], r2: ['туман', 'fog'], r3: ['полдень', 'noon'], r4: ['ночь', 'night'], r5: ['гроза', 'storm'], r6: ['рассвет', 'dawn'] };
const dayName = (i) => (i ? tr(DAYS[i - 1].name, DAY_EN[i]) : tr(FREE.name, DAY_EN[0]));
