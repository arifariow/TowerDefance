# Wall Defense — Semi-3D Zombie Survival

![Three.js](https://img.shields.io/badge/Three.js-2.5D%20WebGL-000000?style=for-the-badge&logo=threedotjs)
![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Ready-000000?style=for-the-badge&logo=vercel)
![Waves](https://img.shields.io/badge/Max%20Wave-99%2C999-ef4444?style=for-the-badge)

Game strategi pertahanan berbasis web (**Vite + Three.js 2.5D**) dengan map 2D organik tanpa grid kotak-kotak (`130x130`), karakter & bangunan semi-3D, **3 POV kamera yang bisa di-swipe**, serta dukungan penuh untuk desktop maupun mobile.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    Main["main.js (Game Loop & HUD)"] --> World["World.js (Map 2D, Roads, Core)"]
    Main --> Cam["CameraController.js (3 POV Swipe)"]
    Main --> Wall["WallSystem.js (Freeform Wall)"]
    Main --> Econ["EconomySystem.js (Farm, Rumah, Toko, Bank)"]
    Main --> Turret["TurretSystem.js (6 Auto Turrets)"]
    Main --> Hero["HeroSystem.js (Dota-style Move & Aim)"]
    Main --> Zombie["ZombieSystem.js (Wave 1-99999 AI)"]
    Main --> Event["EventSystem.js (6 Random Events)"]
    Turret --> FX["EffectsSystem.js (Particles & AoE Rings)"]
    Turret --> SFX["SoundFX.js (WebAudio Synth)"]
    Hero --> FX
    Hero --> Wall
```

## Alur Permainan (Core Loop)

```mermaid
flowchart TD
    Lobby["Lobby (Pilih Normal / Hard / Nightmare)"] --> Start["Mulai Bertahan"]
    Start --> BuildEcon["Bangun Ekonomi (Farm / Rumah / Toko / Bank)"]
    Start --> DrawWall["Gambar Tembok Bebas di Map 2D"]
    Start --> PlaceTurret["Pasang Turret Otomatis & Gerakkan Hero"]
    BuildEcon --> Wave["Wave Zombie Datang (1 - 99.999)"]
    DrawWall --> Wave
    PlaceTurret --> Wave
    Wave --> Event["Random Event Aktif Berkala"]
    Wave -->|Wave Selesai| Upgrade["Upgrade Core, Turret, & Tembok"]
    Upgrade --> Wave
    Wave -->|Core HP = 0| GameOver["Game Over (Main Lagi / Kembali ke Lobby)"]
```

---

## Spesifikasi Unit & Ekonomi

### 1. Automatic Turrets (Sidebar Kanan)
| Turret | Biaya | Jangkauan | Fire Rate | Damage | Efek Khusus |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **MG Turret** | `$50` | `13` | `0.25s` | `11` | Tembakan cepat laras ganda |
| **Cannon Turret** | `$100` | `16` | `1.35s` | `42` | Ledakan AoE (`3.2`) + Shockwave Ring |
| **Frost Turret** | `$80` | `12` | `0.75s` | `8` | Slow AoE (`2.2`) + Ice Ring |
| **Laser Turret** | `$130` | `15` | `0.45s` | `26` | Sinar laser 3D instan |
| **Flame Turret** | `$115` | `8.5` | `0.14s` | `9` | Semburan api cepat AoE (`2.0`) |
| **Sniper Tower** | `$140` | `24` | `1.50s` | `85` | Jarak tembak ultra-jauh |

### 2. Bangunan Ekonomi (Sidebar Kiri)
| Bangunan | Biaya | Income Pasif | HP |
| :--- | :---: | :---: | :---: |
| **Farm** | `$60` | `+2 Gold/s` | `100` |
| **Rumah** | `$100` | `+4 Gold/s` | `100` |
| **Toko** | `$160` | `+7 Gold/s` | `100` |
| **Bank** | `$240` | `+12 Gold/s` | `100` |

### 3. Senjata Hero (Bottom Bar — Click-to-Move)
| Senjata | Damage | Jangkauan | Fire Rate | Karakteristik |
| :--- | :---: | :---: | :---: | :--- |
| **Assault Rifle** | `18` | `14` | `0.28s` | Seimbang & cepat |
| **Shotgun** | `14 x 4` | `9` | `0.75s` | 4 peluru jarak dekat |
| **Sniper** | `65` | `24` | `1.35s` | Jarak jauh, damage tinggi |
| **Rocket** | `55` | `17` | `1.50s` | Ledakan area (`3.5`) |

### 4. Variasi Zombie & Random Event
- **Zombie:** `Normal`, `Runner` (cepat), `Brute` (armor tebal), `Spitter`, `Exploder` (damage besar ke tembok), dan `Boss` (muncul setiap kelipatan Wave 5).
- **Random Event:** `Supply Drop` (`+75 Gold`), `Frost Storm` (slow semua zombie 6s), `Core Overcharge` (`+100 Core HP`), `Gold Rush` (`+120 Gold`), `Wall Reinforce` (`+40% HP` semua tembok), dan `Laser Surge` (hanguskan zombie di sekitar Core).

---

## Struktur Proyek

```text
src/
├── main.js                 # Game loop, HUD, input, & validasi anti-tumpuk
├── style.css               # Styling responsif (Lobby, Sidebar Kiri/Kanan, Bottom Bar)
└── game/
    ├── World.js            # Map 2D organik (130x130), jalan, Core, & props pertahanan
    ├── CameraController.js # Kontrol 3 POV kamera (War, Defense, Resource)
    ├── WallSystem.js       # Sistem gambar tembok bebas & kolisi
    ├── TurretSystem.js     # Logika 6 turret otomatis, proyektil, laser, & upgrade
    ├── EconomySystem.js    # Bangunan ekonomi (Farm, Rumah, Toko, Bank)
    ├── HeroSystem.js       # Karakter Hero click-to-move, pathfinding, & custom senjata
    ├── ZombieSystem.js     # AI zombie, 3D HP bar, & wave scaling hingga 99.999
    ├── EventSystem.js      # 6 Random Event berkala
    ├── EffectsSystem.js    # Partikel 3D & shockwave ring AoE
    ├── SoundFX.js          # WebAudio SFX prosedural
    └── Icons.js            # Ikon vektor SVG custom (tanpa emoji)
```

## Cara Menjalankan & Deploy

```bash
# Install dependencies
npm install

# Jalankan server lokal
npm run dev

# Build untuk produksi (Vercel)
npm run build
```

---

## Roadmap Pengembangan (Jangka Panjang)

### Fase 1: Kualitas Hidup & Persistensi
- [ ] **Auto Save/Load (`localStorage`):** Simpan otomatis posisi tembok, turret, bangunan ekonomi, gold, dan wave terakhir.
- [ ] **Mini-Map Radar 2D:** Radar interaktif di pojok layar untuk memantau arah serbuan zombie di map `130x130`.
- [ ] **Floating Combat Text:** Angka damage (`-45`), gold (`+12`), dan status *crit/slow* melayang di atas unit.
- [ ] **Upgrade Bangunan Ekonomi:** Farm, Rumah, Toko, dan Bank bisa di-upgrade ke Lv.2–Lv.5.

### Fase 2: Hero Progression & Mekanik Pertahanan Lanjutan
- [ ] **Skill Aktif Hero:** *Air Strike* (bom karpet area), *EMP Blast* (stun zombie), dan *Overdrive* (tembak 2x lebih cepat).
- [ ] **Leveling & Talent Tree Hero:** XP dari membunuh zombie untuk membuka pasif seperti *Lifesteal*, *Piercing*, atau *Move Speed*.
- [ ] **Wall Gate (Pintu Gerbang):** Segmen tembok khusus yang bisa dilewati Hero namun tetap menahan zombie.
- [ ] **Barbed Wire & Landmine:** Jebakan tanah murah di depan tembok untuk memperlambat dan melukai gelombang awal.

### Fase 3: Ekspansi Zombie & Cuaca Dinamis
- [ ] **Zombie Ranged & Flyer:** *Spitter* menembakkan proyektil asam jarak jauh dan *Bat/Drone Zombie* yang bisa terbang melewati tembok rendah.
- [ ] **Boss Mechanics:** Boss memiliki skill khusus (memanggil minion, *charge* menghancurkan tembok, atau aura penyembuh).
- [ ] **Siklus Siang–Malam & Cuaca:** Kabut malam, hujan deras, dan badai petir yang memengaruhi jarak pandang serta kecepatan gerak zombie.

### Fase 4: Optimasi Performa & Endgame (Wave 1000 – 99.999)
- [ ] **GPU Instancing (`InstancedMesh`):** Merender ribuan zombie dan proyektil sekaligus pada 60 FPS stabil.
- [ ] **Mega-Turret & Orbital Strike:** Senjata super yang terbuka setelah melewati Wave 500 dan Wave 1000.
- [ ] **Sistem Prestige / Rebirth:** Reset wave untuk mendapatkan *Relic* permanen (`+25% Gold & Damage`).

### Fase 5: Online, Sosial & Kompetitif
- [ ] **Global Leaderboard:** Papan peringkat rekor Wave tertinggi (terintegrasi REST API Laravel / Supabase).
- [ ] **Achievement & Badge System:** Penghargaan untuk milestone tertentu (Wave 50, 100, 500, 1000, 9999, tanpa tembok hancur, dll).
- [ ] **Custom Map & Sandbox Mode:** Editor map bebas untuk mengatur jumlah jalur jalan, posisi Resource Core, dan gelombang zombie kustom.

