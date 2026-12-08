const english = new Map(`Новый Вавилон — имена богов|New Babylon — Names of the Gods
Тест моделей · восточноазиатские бычки|Model preview · East Asian gobies
Обычная карта|Standard map
Новый Вавилон|New Babylon
НОВЫЙ ВАВИЛОН|NEW BABYLON
И М Е Н А   Б О Г О В|NAMES OF THE GODS
ИГРА О ГОРОДЕ И ЕГО БОГЕ|A GAME ABOUT A CITY AND ITS GOD
ПЕРВАЯ ЭПОХА|FIRST ERA
Художественный двор ↗|Art courtyard ↗
Звук выключен|Sound off
Снимки городов, загрузка и экспорт|City saves, loading and export
Сохранения|Saves
●  Сохранено|● Saved
Энциклопедия песен|Song encyclopedia
Энциклопедия|Encyclopedia
Как играть|How to play
Новая игра|New game
Ресурсы города|City resources
ТВОЯ СВЯЩЕННАЯ ЗЕМЛЯ|YOUR SACRED LAND
Эриду|Eridu
ЖИТЕЛИ|RESIDENTS
Довольство|Contentment
СОЗДАЙ ЦИВИЛИЗАЦИЮ|BUILD A CIVILIZATION
Постройки|Buildings
СТРОИТЕЛЬСТВО|CONSTRUCTION
Управление городом|City management
Тестовый режим: добавить 1000 каждого ресурса, включая веру и престиж|Test mode: add 1,000 of every resource, including faith and prestige
Тест: +1000 всего|Test: +1,000 of each
Праздник|Festival
Обзор города|City overview
Летопись жителей|Resident chronicle
Стройки · 0|Construction · 0
Жители|Residents
Законы города|City laws
Снабжение|Supply
Цепочки производства|Production chains
Проложить дорогу|Lay a road
Дороги|Roads
Торговля|Trade
Рабочие руки|Workforce
Производству нужны работники; дому лекаря — один лекарь.|Workshops need workers. The healer’s house needs one healer.
Карта города|City map
МЕЖДУ ДВУХ РЕК|BETWEEN TWO RIVERS
Долина первых огней|Valley of First Lights
◉   ЭРИДУ · НИЖНЯЯ ДОЛИНА|◉ ERIDU · LOWER VALLEY
Риски снабжения|Supply risks
Карта города. Выбери постройку и нажми на свободную клетку. Перетаскивание — карта, колесо — масштаб; стрелки и Enter — строительство.|City map. Select a building and click an empty tile. Drag to pan and scroll to zoom. Use the arrow keys and Enter to build.
СЕВЕР|NORTH
Дождаться семейного ужина или утра. Сутки длятся 60 секунд симуляции.|Wait for the family meal or for morning. An in-game day lasts 60 simulation seconds.
Сменить освещение города|Change city lighting
☀ День · авто|☀ Day · auto
Улицы оживают|The streets come to life
Работники несут первые грузы|Workers carry the first loads
☀   Тёплый ветер с реки|☀ Warm wind off the river
Уменьшить карту|Zoom out
Увеличить карту|Zoom in
Вернуть вид на город|Return to the city
Фоторежим|Photo mode
Снять красивый кадр города|Take a picture of the city
Показать всю большую карту|Show the full map
Показать всю долину|Show the entire valley
Повернуть здание · R / Shift+R|Rotate building · R / Shift+R
Повернуть здание|Rotate building
↻ Повернуть · R|↻ Rotate · R
Выбери постройку слева или прикоснись к городу|Choose a building or select a point in the city
Год 1 · Весна|Year 1 · Spring
Долина пробуждается|The valley awakens
Продолжить время|Resume time
Пауза / продолжить — пробел|Pause or resume · Space
Год за 20 мин при непрерывном ходе|One year in 20 minutes of continuous play
Год за 10 мин при непрерывном ходе|One year in 10 minutes of continuous play
Год за 5 мин при непрерывном ходе|One year in 5 minutes of continuous play
Год за 48 с при непрерывном ходе|One year in 48 seconds of continuous play
Перейти к следующему сезону|Advance to the next season
Следующий сезон|Next season
ТВОЁ БОЖЕСТВЕННОЕ ИМЯ|YOUR DIVINE NAME
Безымянный дух|Nameless Spirit
Слава 0 · вдохновлено 0|Glory 0 · Inspired 0
Большая история начинается|A great story begins
с маленького подношения.|with a small offering.
I · ДУХ ПОСЕЛЕНИЯ|I · SPIRIT OF THE SETTLEMENT
Заслуженные имена · 0|Names earned · 0
Законы и просьбы дворов|Laws and household petitions
Глиняные таблички|Clay tablets
История, которую пишешь ты|The story you write
ПУТЬ К НЕБУ|PATH TO THE HEAVENS
ЛЮДИ ВЕРЯТ В ТЕБЯ|THE PEOPLE BELIEVE IN YOU
Прикосновение бога|The touch of a god
Чудеса оставляют след в истории.|Miracles leave their mark on history.
Из глины — город.|From clay, a city.
Из надежды — бог.|From hope, a god.
ЭПОХА I / РОЖДЕНИЕ|ERA I / BIRTH`.split('\n').map(row => row.split('|')));

export function localizeGameShell(document, language) {
 document.documentElement.lang = language;
 if (language !== 'en') return;

 for (const element of [document.querySelector('title'), ...document.body.querySelectorAll('*')]) {
  if (!element || element.matches('script, style')) continue;
  for (const node of element.childNodes) {
   if (node.nodeType !== 3) continue;
   const source = node.data.trim();
   const translation = english.get(source);
   if (translation) node.data = node.data.replace(source, translation);
  }
  for (const attribute of ['title', 'aria-label', 'alt', 'placeholder']) {
   const translation = english.get(element.getAttribute(attribute));
   if (translation) element.setAttribute(attribute, translation);
  }
 }
}
