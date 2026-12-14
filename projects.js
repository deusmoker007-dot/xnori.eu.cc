// Замените данные на свои. Порядок в массиве задаёт порядок в галерее.
const profile = {
  email: 'hello@vitalik.example',
  status: 'Открыт к предложениям',
  intro: 'Разрабатываю сайты, приложения и игры.\nЗдесь собрал свои любимые проекты.',
  en: {
    status: 'Open to work',
    intro: 'I build websites, apps and games.\nHere are some of my favorite projects.',
  },
};

const categoryNames = { 'Веб': 'Web', 'Игры': 'Games', 'Приложения': 'Apps' };

// Для своей обложки укажите путь к картинке в cover, например 'assets/site.webp'.
// В url и source можно добавить ссылки на сайт и исходный код проекта.
const projects = [
  {
    title: 'Waveform', slug: 'waveform', category: 'Веб', year: '2026', cover: 'assets/waveform.svg',
    caption: 'Музыкальный плеер для браузера',
    description: 'Собрал плеер, в котором обложка трека задаёт цвета всему интерфейсу. Можно составить очередь, переключаться между плейлистами и вернуться к тому месту, на котором остановился.',
    en: {
      caption: 'A music player for the browser',
      description: 'I built a player that takes its colors from the artwork of the current track. You can queue songs, switch playlists and pick up right where you left off.',
    },
    stack: ['React', 'TypeScript', 'Web Audio API'], url: '', source: '',
  },
  {
    title: 'Neon Rush', slug: 'neon-rush', category: 'Игры', year: '2026', cover: '@neon',
    caption: 'Аркадные гонки в стиле ретро',
    description: 'Ночная трасса, синтвейв и одна попытка побить рекорд. Дорога собирается из коротких участков прямо во время заезда. Глубину создают пиксельные спрайты и параллакс.',
    en: {
      caption: 'A retro arcade racer',
      description: 'A night drive, a synthwave soundtrack and one shot at a new high score. The game builds the road from short sections as you race. Pixel sprites and parallax scrolling give the scenery depth.',
    },
    stack: ['Godot', 'GDScript', 'Aseprite'], url: '', source: '',
  },
  {
    title: 'Focus', slug: 'focus', category: 'Приложения', year: '2026', cover: 'assets/focus.svg',
    caption: 'Планировщик задач и фокус-сессий',
    description: 'Я хотел видеть план на день и таймер на одном экране. В Focus выбираешь задачу, запускаешь сессию и отмечаешь результат. В конце недели видно, куда ушло время.',
    en: {
      caption: 'A task planner with a focus timer',
      description: 'I wanted my daily plan and a timer on the same screen. In Focus, you pick a task, start a session and log the result. A weekly summary shows where your time went.',
    },
    stack: ['Flutter', 'Dart', 'SQLite'], url: '', source: '',
  },
  {
    title: 'Тихая тропа', slug: 'quiet-trail', category: 'Игры', year: '2025', cover: '@grove',
    caption: 'Пиксельное приключение в лесу',
    description: 'Маленький хранитель леса возвращает свет погасшим маякам. Для каждого участка леса я нарисовал несколько планов и записал свой набор звуков. Мелодия меняется с каждым зажжённым огнём.',
    en: {
      title: 'Quiet Trail',
      caption: 'A pixel art adventure in the woods',
      description: 'A little forest guardian sets out to relight the beacons. I drew layers of scenery and recorded different sounds for each part of the forest. The melody changes with every beacon you light.',
    },
    stack: ['Godot', 'Aseprite'], url: '', source: '',
  },
  {
    title: 'Form', slug: 'form', category: 'Веб', year: '2025', cover: 'assets/form.svg',
    caption: 'Витрина студии предметного дизайна',
    description: 'Сайт для коллекции светильников. Выбор отделки меняет материал модели, а переключатель освещения показывает, как предмет будет выглядеть вечером.',
    en: {
      caption: 'A product design studio showcase',
      description: 'An interactive catalog for a collection of lamps. Pick a finish to change the material on the model, then switch the lighting to see how the lamp looks in the evening.',
    },
    stack: ['Three.js', 'Vue', 'GSAP'], url: '', source: '',
  },
  {
    title: 'Luna', slug: 'luna', category: 'Приложения', year: '2025', cover: 'assets/luna.svg',
    caption: 'Календарь для наблюдений за Луной',
    description: 'Приложение показывает, где и когда искать Луну, и помогает выбрать ночь для съёмки. Для поездок за город календарь и журнал наблюдений работают без сети.',
    en: {
      caption: 'A moonwatching calendar',
      description: 'The app shows when and where to look for the Moon and helps you choose a night for a photo shoot. The calendar and observation log work offline on trips out of town.',
    },
    stack: ['Kotlin', 'Jetpack Compose'], url: '', source: '',
  },
];
