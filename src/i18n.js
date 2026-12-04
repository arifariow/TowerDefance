/**
 * i18n minimal — mendukung bahasa Indonesia (id) dan Inggris (en).
 * UI dinamis (yang di-set via JS) memakai t('key'), elemen statis memakai
 * data-i18n yang di-patch saat ganti bahasa.
 */

const TRANSLATIONS = {
  id: {
    // HUD
    gold: 'Emas',
    income: 'Income',
    core: 'Inti',
    upgradeCore: 'Inti +',
    wave: 'Gelombang',
    killTitle: 'Total Zombie Dibunuh',
    start: 'Mulai',
    fighting: 'Bertarung...',
    autoOn: 'Auto: ON',
    autoOff: 'Auto: OFF',
    speed: 'Kecepatan Game',
    pause: 'Jeda (P)',
    sound: 'Suara ON/OFF',
    tutorial: 'Panduan',
    // POV
    povWar: 'Perang',
    povDefense: 'Pertahanan',
    povResource: 'Sumber Daya',
    // Economy sidebar
    economyTitle: 'EKONOMI',
    house: 'Rumah',
    shop: 'Toko',
    bank: 'Bank',
    farm: 'Ladang',
    repairAll: 'Perbaiki',
    // Defense sidebar
    defenseTitle: 'PERTAHANAN',
    wall: 'Tembok',
    mg: 'MG',
    cannon: 'Meriam',
    frost: 'Es',
    laser: 'Laser',
    flame: 'Api',
    sniper: 'Penembak Jitu',
    upgradeTool: 'Tingkatkan',
    tap: 'Ketuk',
    // Hero bar
    moveHero: 'Gerakkan Hero',
    heroHp: 'HP Hero',
    rifle: 'Senapan Serbu',
    shotgun: 'Senapan Patah',
    sniperWeapon: 'Penembak Jitu',
    rocket: 'Roket',
    ready: 'Status: Pertahanan Siap',
    // Inspector
    upgrade: 'Tingkatkan',
    sell: 'Jual',
    close: 'Tutup',
    target: 'Target:',
    closest: 'Terdekat',
    strongest: 'Terkuat',
    rewardFirst: 'Reward',
    // Lobby
    strategy: 'STRATEGI 3D SEMI',
    wallDefense: 'PERTAHANAN TEMBOK',
    lobbyDesc: 'Lindungi Resource Core dengan tembok bebas, turret otomatis, dan Hero bersenjata.',
    normal: 'Normal',
    hard: 'Sulit',
    nightmare: 'Mimpi Buruk',
    forest: 'Hutan',
    desert: 'Gurun',
    snow: 'Salju',
    playNow: 'Main Sekarang',
    guide: 'Panduan Bermain',
    // Tutorial
    guideTitle: 'Panduan Bermain',
    tutWall: 'Tembok (Sidebar Kiri):',
    tutWallDesc: 'Seret bebas di map 2D untuk membangun tembok pertahanan tanpa kotak-kotak.',
    tutTurret: 'Turret Otomatis:',
    tutTurretDesc: 'Pilih MG, Cannon, Frost, atau Laser lalu ketuk di balik tembok untuk memasang.',
    tutUpgrade: 'Tingkatkan & Jangkauan:',
    tutUpgradeDesc: 'Pilih tool Upgrade lalu ketuk turret atau tembok untuk melihat jangkauan & memperkuatnya.',
    tutCore: 'Resource Core:',
    tutCoreDesc: 'Tekan Core + di atas untuk menambah HP & income emas pasif per detik.',
    tutCam: '3 POV Kamera:',
    tutCamDesc: 'Geser kiri/kanan atau ketuk tombol War / Defense / Resource.',
    startDefend: 'Mulai Bertahan',
    // Pause
    paused: 'Jeda',
    resume: 'Lanjut',
    restart: 'Restart',
    lobby: 'Lobby',
    // Game over
    gameOver: 'Inti Hancur',
    survived: 'Bertahan',
    playAgain: 'Main Lagi',
    // Dynamic strings (via t())
    waveFmt: 'Gelombang',
    killed: 'Dibunuh',
    best: 'Terbaik',
    heroLevel: 'Lv',
    heroDied: 'Mati',
    buildingDestroyed: 'hancur! Income',
    invalidPlace: 'Tidak bisa menumpuk bangunan di area ini!',
    weapon: 'Senjata Hero:',
    eventStatus: 'Status: Pertahanan Siap',
  },
  en: {
    gold: 'Gold',
    income: 'Income',
    core: 'Core',
    upgradeCore: 'Core +',
    wave: 'Wave',
    killTitle: 'Total Zombies Killed',
    start: 'Start',
    fighting: 'Fighting...',
    autoOn: 'Auto: ON',
    autoOff: 'Auto: OFF',
    speed: 'Game Speed',
    pause: 'Pause (P)',
    sound: 'Toggle Sound',
    tutorial: 'Guide',
    povWar: 'War',
    povDefense: 'Defense',
    povResource: 'Resource',
    economyTitle: 'ECONOMY',
    house: 'House',
    shop: 'Shop',
    bank: 'Bank',
    farm: 'Farm',
    repairAll: 'Repair',
    defenseTitle: 'DEFENSE',
    wall: 'Wall',
    mg: 'MG',
    cannon: 'Cannon',
    frost: 'Frost',
    laser: 'Laser',
    flame: 'Flame',
    sniper: 'Sniper',
    upgradeTool: 'Upgrade',
    tap: 'Tap',
    moveHero: 'Move Hero',
    heroHp: 'Hero HP',
    rifle: 'Assault Rifle',
    shotgun: 'Shotgun',
    sniperWeapon: 'Sniper',
    rocket: 'Rocket',
    ready: 'Status: Defense Ready',
    upgrade: 'Upgrade',
    sell: 'Sell',
    close: 'Close',
    target: 'Target:',
    closest: 'Closest',
    strongest: 'Strongest',
    rewardFirst: 'Reward',
    strategy: 'SEMI-3D STRATEGY',
    wallDefense: 'WALL DEFENSE',
    lobbyDesc: 'Protect the Resource Core with freeform walls, automatic turrets, and an armed Hero.',
    normal: 'Normal',
    hard: 'Hard',
    nightmare: 'Nightmare',
    forest: 'Forest',
    desert: 'Desert',
    snow: 'Snow',
    playNow: 'Play Now',
    guide: 'How to Play',
    guideTitle: 'How to Play',
    tutWall: 'Wall (Left Sidebar):',
    tutWallDesc: 'Drag freely on the 2D map to build defense walls without a grid.',
    tutTurret: 'Automatic Turret:',
    tutTurretDesc: 'Pick MG, Cannon, Frost, or Laser then tap behind walls to place it.',
    tutUpgrade: 'Upgrade & Range:',
    tutUpgradeDesc: 'Pick the Upgrade tool then tap a turret or wall to see range and strengthen it.',
    tutCore: 'Resource Core:',
    tutCoreDesc: 'Press Core + on top to add HP and passive gold income per second.',
    tutCam: '3 POV Camera:',
    tutCamDesc: 'Swipe left/right or tap the War / Defense / Resource buttons.',
    startDefend: 'Start Defending',
    paused: 'Paused',
    resume: 'Resume',
    restart: 'Restart',
    lobby: 'Lobby',
    gameOver: 'Resource Core Destroyed',
    survived: 'Survived',
    playAgain: 'Play Again',
    waveFmt: 'Wave',
    killed: 'Killed',
    best: 'Best',
    heroLevel: 'Lv',
    heroDied: 'Dead',
    buildingDestroyed: 'destroyed! Income',
    invalidPlace: 'Cannot stack buildings in this area!',
    weapon: 'Hero Weapon:',
    eventStatus: 'Status: Defense Ready',
  }
};

let currentLang = 'id';

export function setLang(lang) {
  if (TRANSLATIONS[lang]) currentLang = lang;
}

export function getLang() {
  return currentLang;
}

export function t(key) {
  const table = TRANSLATIONS[currentLang] || TRANSLATIONS.id;
  return table[key] !== undefined ? table[key] : TRANSLATIONS.id[key] !== undefined ? TRANSLATIONS.id[key] : key;
}

/** Terapkan data-i18n ke elemen DOM statis. */
export function applyI18nToDom() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle;
    if (key) el.title = t(key);
  });
}
