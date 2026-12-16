const profile = { telegram: 'fplk2' };
const projectExtras = {
  slimerush: { screenshots: ['assets/slimerush.webp'] },
  draevix: { stage: ['Альфа-тестирование', 'Alpha testing'] },
};
const categoryNames = { 'Веб': 'Web', 'Игры': 'Games', 'Приложения': 'Apps' };

let projects = [
  {
    title: 'Nori', slug: 'nori', category: 'Приложения', year: '2026', cover: 'assets/cover-nori.png', pinOrder: 1,
    caption: 'VPN, WARP и прокси для Telegram в одном окне Windows',
    description: 'Я собрал в Nori четыре сетевых модуля для Windows. В Bridge можно добавить VPN-подписку и сравнить задержку серверов. Cut подбирает стратегию для доступа к сайтам, Flow запускает локальный прокси для Telegram, а Private подключает Cloudflare WARP.\n\nВ версии 0.3.1 я вынес переключатели и выбор сервера в меню рядом с часами. А если задержаться на главной странице, над озером пролетят сани Санты.',
    en: {
      caption: 'VPN, WARP and a Telegram proxy in one Windows app',
      description: 'I built Nori to manage four network tools on Windows. Bridge lets you import a VPN subscription and compare server latency. Cut picks a strategy for reaching websites, Flow runs a local Telegram proxy, and Private connects to Cloudflare WARP.\n\nIn 0.3.1 I added module switches and a server picker to the system tray. Stay on the home screen long enough and you’ll see Santa’s sleigh fly over the lake.',
    },
    stack: ['Rust', 'Slint', 'Win32', 'Mihomo'], url: 'https://gitlab.com/quserult/nori/-/releases/v0.3.1', source: 'https://gitlab.com/quserult/nori',
  },
  {
    title: 'Slime Rush 3D', slug: 'slimerush', category: 'Игры', year: '2026', cover: 'assets/cover-slimerush.png',
    caption: 'Браузерная игра про слизней и мутации',
    description: 'Выбери одного из трёх слизней и переживи пять волн в Лесу мутаций. Прыгай на грибах, собирай кристаллы и выбирай мутации перед встречей с боссами. Для игры нужны клавиатура и мышь. Прогресс сохраняется в браузере.',
    en: {
      caption: 'A browser game about slimes and mutations',
      description: 'Choose one of three slimes and survive five waves in the Forest of Mutations. Bounce on mushrooms, collect crystals and pick mutations before facing the bosses. Play with a keyboard and mouse. Progress is saved in your browser.',
    },
    stack: ['Godot 4.8', 'GDScript', 'WebGL 2', 'WebAssembly'], url: 'https://xnori.eu.cc/SlimeRush/', source: '',
  },
  {
    title: 'Draevix', slug: 'draevix', category: 'Приложения', year: '2026', cover: 'assets/cover-draevix.png',
    caption: 'Чаты, видеозвонки и показ экрана на своём сервере',
    description: 'В Draevix можно создать каналы для общения, вместе смотреть видео и собирать общую очередь музыки. Есть веб-версия и приложение для Windows и Linux. Проект в альфа-тестировании.',
    en: {
      caption: 'Self-hosted chat, video calls and screen sharing',
      description: 'Create channels, watch videos together or share a music queue. Draevix runs in the browser and has a desktop app for Windows and Linux. The project is in alpha.',
    },
    stack: ['TypeScript', 'React', 'Bun', 'mediasoup', 'Tauri'], url: '', source: 'https://gitlab.com/quserult/draevix',
  },
  {
    title: 'Nebula', slug: 'nebula', category: 'Приложения', year: '2026', cover: 'assets/cover-nebula.png',
    caption: 'Клиент Xray/V2Ray для Chrome и Firefox',
    description: 'В расширении можно переключать профили, сравнивать задержку серверов и выбирать сайты, которые открываются без прокси. Для работы нужны локальный компонент Nebula и Xray-core.',
    en: {
      caption: 'Xray/V2Ray client for Chrome and Firefox',
      description: 'Switch profiles, compare server latency and choose which sites bypass the proxy. The extension requires the Nebula native host and Xray-core.',
    },
    stack: ['Go', 'Xray-core', 'SOCKS5'], url: '', source: 'https://gitlab.com/quserult/nebula',
  },
];
