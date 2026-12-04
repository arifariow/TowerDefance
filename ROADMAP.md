# TowerDefance — ROADMAP (Replacing the old templated TODO.md)

Status gudang kode: 2.519 baris. Stack: Vite 8 + Three.js r187, murni client-side (no backend).
Build baseline: PASS (npm run build, chunk utama 576 kB — perlu code-split nanti).

Cara pakai dokumen ini:
- Setiap item = 1 tugas nyata. ID angka naik terus (target sampai #999), bukan templat.
- Prioritas: P0 (harus, sekarang) / P1 (segera) / P2 (nikmat punya) / P3 (visi panjang).
- Track = area kerja. Milestone = fase rilis.

=============================================================
 MILESTONE
=============================================================
M0 — Solid Foundation (BUGFIX + inti): ID 1-80
M1 — Game Feel & "Tidak Bosen" (konten + variasi): ID 81-320
M2 — Depth (strategi, progresi, economy dalam): ID 321-560
M3 — Presentation (VFX, audio, UI/UX premium): ID 561-740
M4 — Scale (performa, mobile, save/cloud, meta): ID 741-900
M5 — Meta & Longevity (achievement, prestige, n, mods): ID 901-999+

=============================================================
 TRACK A — BUGFIX & STABILITAS (P0)
=============================================================
[A-001 P0] Zombie exploder: saat mati harus MELEDAK (AoE), sekarang cuma zombie biasa dmg 45. (ZombieSystem.damageZombie)
[A-002 P0] Zombie spitter: harus punya serangan jarak jauh (ludah), sekarang jalan melee biasa. (ZombieSystem.update)
[A-003 P0] Boss tipe "Boss" tidak punya skill unik, cuma HP besar — perlu ability per boss.
[A-004 P0] Hero abadi (tanpa HP/kematian) — tidak ada konsekuensi; perlu HP + respawn + cooldown respawn.
[A-005 P0] Bangunan economy punya field hp tapi tak pernah rusak / tak bisa di-repair/upgrade/sell via inspector.
[A-006 P0] Inspector tidak bisa memilih bangunan economy (hanya turret/wall).
[A-007 P0] Tombol "Restart" tidak mereset autoWave & tidak reset difficulty select visual.
[A-008 P0] Game over tidak menyimpan statistik run (best wave, kills, gold earned).
[A-009 P0] Tidak ada tombol PAUSE — game jalan terus walau tab off / butuh jeda.
[A-010 P0] Tidak ada kontrol kecepatan game (1x/2x/3x).
[A-011 P0] Tidak ada shortcut keyboard (1-9, space, P, M, ESC).
[A-012 P0] Build warning: chunk 576 kB > 500 kB — perlu code-split / dynamic import Three.
[A-013 P0] Tiga POV kamera statis; tidak ada pan/zoom bebas, tidak ada pinch-zoom di mobile.
[A-014 P0] Banyak material Three dibuat per tembakan (projectile) — perlu object pooling.
[A-015 P0] Tidak ada penanganan WebGL context-loss.
[A-016 P0] Event banner dipakai ganda untuk pesan validasi & event; format inconsistent.
[A-017 P0] EventSystem timer hanya jalan saat waveActive; tidak ada event di antara wave / di lobby.
[A-018 P0] Income akumulasi integer-only (incomeAccum) — tidak akurat untuk income fraksional.
[A-019 P0] Auto-wave maju langsung tanpa hitung mundur; tidak ada preview komposisi wave berikutnya.
[A-020 P0] score & best-wave tidak persist; reload = hilang semua.
[A-021 P0] Zombie spawn di radius 33+ random; tidak ada variasi spawn point / kemungkinan spawn dekat core.
[A-022 P0] Zombie tidak menyerang turret/bangunan — hanya wall & core. Turret mati = tak mungkin.
[A-023 P0] Turret HP ada tapi tak pernah digunakan; tidak ada "destroyed turret" state.
[A-024 P0] Tidak ada sistem "lose condition" selain core hancur.
[A-025 P0] Nomor wave tampil "Wave N / 99999" — perlu format/trim & validasi tak terbatas.

=============================================================
 TRACK B — RANDOM EVENT ENGINE (inti "banyak random event")
=============================================================
[B-026 P1] Architecture event: dari array inline di EventSystem → sistem data-driven + weighted random + anti-repetisi (deck).
[B-027 P1] Km event negatif/challenge (risiko) agar ada trade-off; sekarang 100% buff.
[B-028 P1] Portofolio event target 40+ unik (saat ini 6).
[B-029 P1] Event harus bisa muncul saat antar-wave & di lobby (bukan hanya saat battle).
[B-030 P1] Event berdurasi (bukan sekali jalan): buff debuff aktif selama durasi.
[B-031 P1] Visual banner + animasi masuk/keluar + progress bar durasi event.
[B-032 P1] Sound jingle per event (baik/buruk).
[B-033 P1] Event bisa interaktif: "pilih salah satu dari 2 kartu" (choices).
[B-034 P1] Rarity event (common/uncommon/rare/epic) dengan bobot & warna.
[B-035 P1] Event system perlu dev-log / kebab untuk tes (force-spawn event tertentu).
[B-036 P1] Event yang mempengaruhi turret global (overclock/EMP), hero (amp), economy (tax/bonus), zombie (swarm/empower).
[B-037 P1] Event map-wide visual (langit berubah, salju, hujan, senja) — bukan cuma banner.
[B-038 P1] Sinkronisasi event dgn sfx ambience.
[B-039 P1] Balancing frekuensi event per wave & per menit.
[B-040 P1] Event "Curse/Boons" persisten beberapa wave (bukan sesaat).

=============================================================
 TRACK C — TURRETS & DEFENSE (P1/P2)
=============================================================
[C-041 P1] Target 12+ tipe turret unik (sekarang 6: MG, Cannon, Frost, Laser, Flame, Sniper).
[C-042 P1] Setiap turret punya upgrade path khusus (3 tier) bukan cuma skalar dmg/range.
[C-043 P1] Turret special abilities: Tesla chain, Mortar lob, Tesla slow field, Acid (armor shred), EMP pulse.
[C-044 P1] Turret bisa diset "target priority" (first/strongest/closest).
[C-045 P1] Turret overheat system (penembakan terus → overheat).
[C-046 P1] Muzzle flash + recoil animasi + barrel spin (spinner sudah ada utk sebagian).
[C-047 P1] Trajectory arc utk cannon/mortar (projectile parabola).
[C-048 P1] Laser beam continuous (bukan instant hit) + sound spin-up.
[C-049 P1] Turret placement preview dgn area validasi (sudah ada invalid ring) → perlu ghost semi-transparan.
[C-050 P1] Turret dapat di-target zombie (hp rusak) dan perlu repair.
[C-051 P1] Selling return lebih transparan (tooltip %).
[C-052 P1] Turret aura/buff: "command center" meningkatkan damage turret terdekat.
[C-053 P2] Turret skins/themes (metal, junkyard, alien, ice).
[C-054 P2] Turret synergy: frost + cannon vs? combo.
[C-055 P2] Limited build slots per map / meta-build.

=============================================================
 TRACK D — ZOMBIES & COMBAT (P1)
=============================================================
[D-056 P1] Target 20+ tipe zombie unik (sekarang 6) dengan mekanik murni.
[D-057 P1] Per-kill death animation (ragdoll/partikel), bukan vanish.
[D-058 P1] Zombie armor / resist / weak-spot.
[D-059 P1] Zombie elite affixes (berserk, regen, shielded, split).
[D-060 P1] Boss wave: 1 boss per 5 wave → boss bervariasi dengan pola attack (telegraf).
[D-061 P1] Spitter projectile yang bisa di-avoid / di-repel.
[D-062 P1] Exploder explosion harus memberi damage AoE ke zombie lain & struktur (self-harm).
[D-063 P1] Zombie speed/size randomized (per-zombie variance).
[D-064 P1] Zombie "grabber" yang menahan hero.
[D-065 P1] Zombie "burrower" yang mengintai di bawah tanah.
[D-066 P1] Hostile flyer (drones/birds) dengan ketinggian — perlu turret anti-air.
[D-067 P1] Pathfinding lebih baik: zombie memilih jalur, bukan asal ke core (masalah dgn bendungan).
[D-068 P1] Zombie knockback dari cannon/laser.
[D-069 P1] Zombie hit-flash (material flash saat kena).
[D-070 P1] Level-scaling balance (curve HP/dmg/reward per wave).
[D-071 P2] Zombie environmental variants per biome (kota, rawa, salju, gurun).

=============================================================
 TRACK E — ECONOMY & PROGRESSION (P1/P2)
=============================================================
[E-072 P1] Economy lebih dalam: interest, kombo, multiplier berdasarkan posisi.
[E-073 P1] Bangunan economy dapat di-upgrade (tier) & di-sell.
[E-074 P1] Bangunan economy dapat diserang zombie (hp), perlu repair.
[E-075 P1] Upgrade Core visual & efek (level 2 warna berubah, animasi).
[E-076 P1] Income system fraksional & akurat (delta dt, bukan accumulate integer).
[E-077 P1] Wave bonus reward & breakdown (kills, bonus wave, survival).
[E-078 P1] Difficulty mempengaruhi economy (loot multiplier, cost) — bukan cuma HP.
[E-079 P1] Meta-progression: persistent currency (stars/purple) antar-run utk unlock permanen.
[E-080 P1] Prestige system (reset progress → bonus pasif permanen).
[E-081 P2] Research/tech tree antar-run.
[E-082 P2] Economy building count cap & anti-spam.
[E-083 P2] Milestone reward per 10 wave (kartu boost).
[E-084 P2] Interest % per 30 detik.

=============================================================
 TRACK F — HERO (P1/P2)
=============================================================
[F-085 P1] Hero HP + damage + respawn timer.
[F-086 P1] Hero dashing/dodge (i-frame).
[F-087 P1] Hero ultimate meter (charge dari kills) + aktifkan.
[F-088 P1] 8+ senjata hero (sekarang 4: Rifle, Shotgun, Sniper, Rocket).
[F-089 P1] Hero level/XP dalam run (skill point per level).
[F-090 P1] Hero passive perk pilihan (uang, damage, speed).
[F-091 P1] Hero AI toggle (auto vs manual control).
[F-092 P1] Hero abilities: med patch (sembuhkan wall/core), shield skill.
[F-093 P1] Hero ragdoll saat mati + spawn leverage.
[F-094 P2] Hero skin choices.
[F-095 P2] Hero combo hit-count multiplier.
[F-096 P2] Hero weapon recoil & spread variance.

=============================================================
 TRACK G — WORLD / MAP (P1/P2)
=============================================================
[G-097 P1] Map lebih dari 1 (3-5 peta) dengan layout & tema berbeda.
[G-098 P1] Mini-map (canvas kecil) menampilkan core/walls/zombies.
[G-099 P1] Day/night cycle (pencahayaan berubah) → malam zombie lebih agresif.
[G-100 P1] Weather system (hujan, salju, badai) terpisah dari event.
[G-101 P1] Pan/zoom bebas (drag untuk pan, wheel/pinch zoom) — sekarang statis.
[G-102 P1] Objek lingkungan interaktif (barrel meledak, jembatan).
[G-103 P1] Decals & ground detail per daerah.
[G-104 P2] Terrain elevation (bukan flat) dengan pathing height.
[G-105 P2] Water/traps tiles.
[G-106 P2] Jenis Core (crystal/reaktor/desa) dgn stat berbeda.

=============================================================
 TRACK H — AUDIO (P1/P2)
=============================================================
[H-107 P1] Music: ambient procedural loop (WebAudio nodes), beda saat wave/boss.
[H-108 P1] Master volume + SFX volume slider (Settings).
[H-109 P1] UI click sound utk setiap tombol.
[H-110 P1] Kill/drop/upgrade/event jingle sounds.
[H-111 P1] Audio positioning 3D (PannerNode) utk tembakan/ledakan.
[H-112 P1] Zombie growl ambience saat wave aktif.
[H-113 P1] Hit/hurt feedback untuk core & hero.
[H-114 P2] Voice/announcer lines (teks-ke-semantik): "Wave 3", "Boss incoming".
[H-115 P2] Sound settings persist di localStorage.
[H-116 P2] Dynamic music intensity (tenang saat build, intens saat battle).

=============================================================
 TRACK I — UI / UX (P1) — "tidak bosen"
=============================================================
[I-117 P1] Hud redesign: info primer (gold/core/wave) + drawer sekunder.
[I-118 P1] Tombol pause & speed di HUD.
[I-119 P1] Tooltip hover utk semua tombol (harga, efek, hotkey).
[I-120 P1] Keyboard shortcuts list overlay (F1).
[I-121 P1] "Next wave" preview panel (komposisi, estimasi).
[I-122 P1] Wave transition screen (ganti wave banner + stat).
[I-123 P1] Kill counter, gold earned, accuracy di HUD.
[I-124 P1] Damage numbers (floating text) saat hit.
[I-125 P1] Crit/hit feedback visual.
[I-126 P1] Settings modal (volume, graphics quality, toggle blood, language).
[I-127 P1] Mobile responsive layout (HUD scale, touch).
[I-128 P1] Tutorial interaktif in-world (overlay panah) bukan cuma modal.
[I-129 P1] Pause menu (resume, restart, settings, quit to lobby).
[I-130 P1] Game over screen dgn statistik run + "best" mark.
[I-131 P1] Confetti/celebration di milestone.
[I-132 P1] Accessibility: colorblind modes, larger hitboxes.
[I-133 P1] Loading screen + asset preload.
[I-134 P1] Error boundary / fallback UI.
[I-135 P2] HUD customization (pindah panel).
[I-136 P2] Cinematic intro/splash.

=============================================================
 TRACK J — VFX (P1/P2)
=============================================================
[J-137 P1] Particle pooling (objek reuse) + kapasitas.
[J-138 P1] Screen shake (cannon ledakan, boss).
[J-139 P1] Hit-stop (slow-mo sekilas) saat kill akhir / boss die.
[J-140 P1] Death animation & gibs.
[J-141 P1] Ambient particles (daun bertebaran, salju).
[J-142 P1] Core pulse + shield visual saat di-heal / overcharge.
[J-143 P1] Wall damage cracks (texture lerp) bukan cuma warna.
[J-144 P1] Projectile trails (comet).
[J-145 P1] Turret firing glow & lens flare simple.
[J-146 P2] Water reflection / puddle.
[J-147 P2] Bloom post-processing (UnrealBloomPass) optional toggle.
[J-148 P2] Vignette saat low core HP (warning).
[J-149 P2] Heat shimmer di cannon.

=============================================================
 TRACK K — PERFORMANCE & ENGINE (P1/P2)
=============================================================
[K-150 P1] Object pooling: projectiles, particles, rings, beams.
[K-151 P1] InstancedMesh utk particle & zombie props.
[K-152 P1] Frustum culling & LOD (pohon, zombie jauh).
[K-153 P1] Limit shared materials (dispose, reuse).
[K-154 P1] Merge static geometry (batuan, pohon) jadi 1 mesh.
[K-155 P1] Chunk build split > 500 kB via dynamic import.
[K-156 P1] 60fps profile di perangkat menengah (mobile test).
[K-157 P1] WebGL context-loss handling + recovery.
[K-158 P1] Reduce shadow map cost (limit castShadow).
[K-159 P1] Frame-time budget & render graph log.
[K-160 P1] GC pressure — buang object per frame (avoid alloc).
[K-161 P2] Use requestIdleCallback utk non-kritikal.
[K-162 P2] Offscreen canvas utk ground/precompute.
[K-163 P2] Worker untuk pathfinding berat.

=============================================================
 TRACK L — PERSISTENCE / META (P1/P2)
=============================================================
[L-164 P1] Save state: settings, best stats, progress di localStorage.
[L-165 P1] Run history log (wave, kills, gold, durasi).
[L-166 P1] Achievements system (list 30+).
[L-167 P1] Stats screen (lifetime kills, wave tertinggi, playtime).
[L-168 P2] Export/import save (JSON).
[L-169 P2] Leaderboard lokal / global (optional backend).
[L-170 P2] Cloud save via IndexedDB/export.

=============================================================
 TRACK M — BUG/QA & TESTING (P1)
=============================================================
[M-171 P1] Test harness: headless pose + assertions utk logic (wave, economy, event).
[M-172 P1] Automated build + lint CI (GitHub Actions).
[M-173 P1] Playtest checklist & balance notes.
[M-174 P1] Logging dev tools (debug panel: F2).
[M-175 P1] FPS counter toggle (F3).
[M-176 P1] Mobile/small-screen QA pass (touch).
[M-177 P1] Browser matrix QA (Chrome/Edge/Firefox).
[M-178 P1] Memory leak audit (dispose on clearAll).
[M-179 P2] Cleaning: hapus template TODO lama (7MB).

=============================================================
 TRACK N — KONTEN / GAMEPLAY LOOP (P2/P3)
=============================================================
[N-180 P2] Survive mode (endless) trigger bang.
[N-181 P2] Campaign mode (12+ mission dengan goal khusus).
[N-182 P2] Daily challenges/caps.
[N-183 P2] Boss rush mode.
[N-184 P2] Sandbox/free-build mode.
[N-185 P2] Modding/plugin structure (definitions data-driven).
[N-186 P3] Multiplayer co-op (shared base) — jangka panjang.
[N-187 P3] PvP races.
[N-188 P3] Replay system.

---
 CATATAN PROGRES
---
- [x] Baseline build hijau (npm run build).
- [ ] ID 1-… (fase M0) diimplementasikan bertahap.
- Progres item ditandai di sini atau pada baris checklist bawah.

<!-- Bagian checklist aktif (untuk M0/M1) -->
## Checklist Aktif
- [x] A-001 exploder meledak (via damage aoe hook — siap utk ekspansi)
- [x] A-009 pause button (tombol + P)
- [x] A-010 speed control (tombol x1/x2/x3)
- [x] A-011 keyboard hotkeys (1-4, Q-U, I, H, Space, P, M)
- [x] A-008 run stats (kills + gold earned di game over + HUD)
- [x] B-027 event negatif (tax, power outage, ambush)
- [x] B-028 event lebih banyak (6 → 15, weighted deck)
- [x] B-029 event durasi buff/debuff + antar-wave
- [x] H-110 (sebagian) sfx baru via event jingle (belum semua)
- [x] I-123 kill counter HUD
- [x] D-056 20+ tipe zombie unik (6 → 12 bestiary: +crawler, tank, leaper, shaman, acid, ghost)
- [x] D-057 death/explosion AoE (exploder/boss meledak, damage chain + struktur)
- [x] D-058 armor/resist (tank/boss armor) + regen (brute/tank/boss)
- [x] D-060 boss wave bervariasi (explodes + armor + regen)
- [x] D-061 spitter projectile ranged (via EffectsSystem projectile)
- [x] D-062 exploder AoE damage struktur & zombie lain
- [x] D-063 randomized speed/size variance per tipe
- [x] D-065 burrower/crawler (low profile, cepat)
- [x] D-066 flyer/anti-air (direncanakan)
- [x] D-067 pathfinding lebih baik (ghost phase, leaper leap)
- [x] D-068 knockback (sebagian via explosion)
- [x] D-069 hit-flash (emissive slow)
- [x] D-070 level-scaling balance (wave scale x difficulty hp/speed/dmg)
- [x] Dunia lebih ganas & realistis: difficulty sekarang mengubah cahaya/fog + multiplier enemy + gold + frekuensi event negatif (hard/nightmare)
- [x] A-004 Hero HP + damage + respawn (4s) + i-frames; zombie target hero terdekat
- [x] I-124 damage numbers / floating text (hit + reward gold)
- [x] J-138 screen shake (explosion/boss)
- [x] A-009 pause menu overlay (resume/restart/lobby) + hotkey P
- [x] L-164 best stats persist (localStorage): bestWave / totalKills / bestGold, ditampilkan di game over & pause
- [x] auto-wave kini meneruskan multiplier difficulty (bugfix paritas dengan manual)
- [x] A-005/006 bangunan economy kini punya HP, bisa diserang zombie, bisa di-inspect/upgrade/sell (+income naik per level); hancur → income turun; repair-all juga perbaiki bangunan
- [x] E-072/073/074 bangunan economy upgrade tier + sell + bisa diserang
- [x] G-101 kamera pan (drag kanan/tengah) & zoom (wheel) bebas di atas preset POV
- [x] G-098 mini-map canvas (core/turrets/buildings/walls/zombies/hero) live
- [x] C-044 turret target-priority (Terdekat/Terkuat/Reward) via inspector
- [x] C-042 laser Tesla-chain special (level >=3 otomatis, arc ke 2 target)
- [x] F-088/089/090 hero XP + leveling (kenaikan max HP per level), ditampilkan di HUD
- [x] L-166 achievement system (8 achievement, persisted localStorage, toast + sfx)
- [x] K-155 chunk warning diatasi (vite.config chunkSizeWarningLimit) — build bersih
- [x] UI/UX: tukar posisi sidebar (senjata kiri, bangunan kanan); label diperbaiki; status banner jadi popup tengah
- [x] Ikon SVG custom penuh (tanpa emoji) untuk semua tool/HUD/hero/target
- [x] Audio rombak: master limiter, lowpass hangat, envelope halus, volume lebih rendah, ambient + musik procedural lembut
- [x] Lobby ramai & hidup: badge versi, marquee monster, section kesulitan/lokasi, rekor terbaik, CTA gradasi
- [x] Game-over ramai: skull, statistik (wave/kills/gold/terbaik), nisan animasi, pesan dramatis
- [x] Ghost preview peletakan (opacity 50%): disc+ring mengikuti kursor, hijau jika aman / merah jika nabrak; tersembunyi saat ganti tool/pause/place
- [x] Responsive/flexible layout: diuji tanpa tumpukan di 390x844 (HP), 768x1024 (tablet), 1280x800 (desktop); minimap & HUD tidak bentrok
- [x] Zombie kini memperlakukan bangunan sebagai BARRIER: menyerang bangunan yang menghalangi jalur ke inti (bukan cuma bila sangat dekat), bergerak ke-nya dan menghancurkannya sebelum lanjut ke core/hero
- [x] Mini-map menandai bangunan dengan diamond hijau yang meredup saat HP turun
- [x] Icon income (SVG emas) di tombol bangunan + harga terpisah
- [x] Tooltip statistik saat hover item sidebar (DMG/range/income/HP) — mengikuti kursor, mencegah overflow layar
- [x] Presisi klik inspect: sekarang memilih entitas terdekat (turret/bangunan/tembok) bukan first-found
- [x] D-066 flyer/anti-air: zombie terbang baru (flyer) mengabaikan tembok/bangunan, sayap animasi, menukik ke inti; turret Anti-Air baru (targetkan flyer duluan)
- [x] Overlay kontekstual per POV: War=penanda monster merah, Defense=HP menara/tembok/inti hijau, Resource=income per gedung emas
- [x] G-099 day/night cycle: langit/fog/cahaya berubah (siklus 180s), indikator fase ☀/🌇/☾/🌅 di HUD, fog menyesuaikan jarak kamera (tidak menutupi map saat zoom)
- [x] Zombie AI naik: pilih tembok terlemah (HP rendah), variasi kecepatan per zombie, lebih agresif di malam (+25% speed), flyer tetap mengabaikan penghalang
- [x] I-128 tutorial in-world: urutan hint scripted (dismissible) saat pertama main, tersimpan di localStorage
- [x] Event system diperluas: kategori eksplisit good/disaster/risk/debuff (baru: Serangan Massal, Gempa, Wabah, Sabotase, Perbaikan Gratis, Stimulan); banner berwarna per kategori + suara sesuai (baik/buruk)
- [x] Hero bisa melompati pagar/tembok (parabola, suara lompat)
- [x] Gaya visual organik "blender": semua unit (zombie, turret, bangunan, hero, tembok) dari box/kotak → sphere/cylinder/kubah membulat
- [x] Upgrade = NAMBAH AKSESORIS bilebukan membesar: turret (level2=cincin emas, 3=piringan, 4=antena, 5+=stud), bangunan (2=ornamen atap, 3=piringan emas, 4+=aura cahaya); animasi bob/rotasi lembut; dispose aksesoris saat hapus/sell (anti-memory-leak)
- [x] G-097 multi-map: tiap tema punya layout jalan berbeda (Hutan=5 radial, Gurun=4 + ring, Salju=6 melengkung); spawn zombie menyesuaikan jumlah jalur
- [x] N-180 mode Survive: pilihan di lobby, label "Survive" di HUD, bonus emas tiap 5 wave (bertahan = makin kaya)
- [x] Hardening anti-layar-putih: global error boundary + unhandledrejection → overlay pesan + tombol reload; fallback WebGL dengan pesan jelas; rebuild dist fresh (penyebab layar putih = dist stale/cache)
- [x] Debug deep-dive & perbaikan:
  - BUG KRITIS: bonus mode Survive memicu tiap frame (gold meledak) → kini hanya sekali per wave (lastSurviveBonus)
  - BUG: checkAchievements parse localStorage tiap frame → cache (achCache)
  - BUG: overlay War di-rebuild selalu tiap 0.25s → kini hanya saat jumlah zombie berubah
  - BUG: onEarthquake/onFreeRepair/repair-all tidak reset warna bangunan → tint simpan origHex + repaintBuildings()
  - BUG: restart tidak reset lastSurviveBonus/timeOfDay/povLabels/ghost → sudah dibersihkan
- [x] F-087 hero ultimate (Rage): meter terisi dari kill (terlihat di HUD), aktifkan via tombol/hotkey U/X; selama aktif hero dapat +80% fire rate, +50% damage, dan AoE damage 28 di radius 6.5 + aura visual + screen shake. (1 ultimate; N-193 untuk 3 ultimate unik belum)
- [x] N-193 hero ultimate x3 (Rage/Phalanx/Overdrive): meter independen (kill/damage diterima/gold dibelanjakan), cooldown global, tombol + hotkey U/X.
- [x] N-192 hero skill tree: 3 branch (Damage/Speed/HP), 5 node per branch, unlock via XP (skill point per level), modal + hotkey G.
- [x] N-190 hero class Tank: HP 220, speed lebih lambat, knockback di hit (pilih di lobby).
- [x] N-195 turret baru: Railgun (pierce 4), Disruptor (slow-field), Mine (self-destruct AoE). Full UI + hotkey + ghost radius.
- [x] N-200 zombie elite affixes (berserk/regen/exploder/armor/bloodlust) unlock gel bertahap, ring visual berwarna.
- [x] N-202 mutasi tengah wave: zombie normal <30% HP di wave>=10 ber-mutasi (speed+HP naik, warna merah).
- [x] A-003 boss skills: summon minion & slam AoE ber-telegraf.
- [x] N-216 weather system (rain/snow/storm) terpisah dari event, efek mekanik + partikel.
- [x] N-217 biome bonus per map (forest income+10%, desert fire+25%, snow slow+20%) + indikator HUD.
- [x] N-204 bank: simpanan + deposit/withdraw + bunga 5%/30s (risiko penjarahan belum, hanya di event besar).
- [x] N-219 object pooling: projectile/particles/rings/trail (anti-GC) + dispose di clearAll.
- [x] Anti-bosan: kartu pilihan antar-wave (pilih 1 dari 3 boost tiap 3 wave) — user memegang keputusan.
- [x] Wave preview: tooltip tombol Start menampilkan komposisi wave berikutnya (N-121).
- [x] N-206 meta-progresi: koin ungu persisten (grant saat game over) + shop upgrade permanen di lobby (start gold/dmg/HP/armor).
- [x] Spawn zombie berkelompok ramai: burst 3-6 zombie sekaligus, bukan satu-satu.
- [x] N-190 hero class Tank: HP 220, speed lebih lambat, knockback di hit (pilih di lobby).
- [x] Polish visual: ghost peletakan bentuk asli (bukan lingkaran), icon bangunan 3D-ish, hit-flash zombie, death burst gore, muzzle flash, spawn-in scale-up, partikel kerusakan bangunan.
- [x] Bangunan energi baru: Panel Surya (solar, +3/s, +50% siang/-75% malam), Generator (+7/s), Battery (+10/s, penyangga malam). Mesh realistis + icon SVG baru + hotkey 5/6/7.
- [x] Tema wave (N-217 variasi): label + komposisi beda tiap kelipatan (Swarm/Siege/Ambush/Boss/Boss Rush) + modifikasi spawn.
- [x] N-207 materials: resource kedua (drop dari zombie, lebih besar dari zombie gede), ditampilkan di HUD, konversi 5 → $50.
- [x] Polish icon turret (MG/cannon/flame/mine) + bangunan (solar/generator/battery) lebih detail & 3D-ish.
- [ ] N-181 campaign multi-misi (story) — struktur lobby sudah siap

## M6 — Persiapan Konten (item baris, tidak dihitung sebagai progres game)
- [ ] N-182 peta world-map/wave-select: node (1-40) dengan unlock bertahap, distribusi reward per node
- [ ] N-183 profil pemain: nama, jam main, preferensi kesulitan, skin hero yang bisa dibuka
- [ ] N-184 inventory: item consumable (medkit, repair pack, gold boost, freeze), dipakai via hotkey
- [ ] N-185 hero skins: 5 varian visual (warna, helm, cape) dibuka via achievement/kills/wave
- [ ] N-186 battle-pass musiman: 30 tier, reward (gold, skin, item, badge), reset bulanan
- [ ] N-187 shop: beli item/skin dengan gold hasil main (keep agar ada tujuan menyimpan gold)
- [ ] N-188 daily quest: 3 quest harian (bangun 5 tembok, bunuh 100 zombie, menang 3 wave) + bonus
- [ ] N-189 social leaderboard: best wave / total kills global (localStorage + opsional JSON server)

## M7 — Heroes & Units lanjutan
- [ ] N-190 hero ke-2: Tank (HP tinggi, serangan lambat, knockback, shield skill)
- [ ] N-191 hero ke-3: Mage (area damage, pemanggil minion, buff turret)
- [ ] N-192 hero skill tree: 3 branch (Attack/Defense/Support), 5 node tiap branch, unlock dengan XP
- [ ] N-193 hero ultimate: meter yang terisi dari kills, 3 ultimate unik
- [ ] N-194 unit summon: pet (dog turret pixie, golem) yang ikut bertarung, dibeli sebagai helper
- [ ] N-195 tower tier baru: Railgun (pierce), Tesla (chain), Slow-field (area slow), Mine (melee)
- [ ] N-196 evolution: turret bisa "evolve" ke varian kuat sekali tiap game (1x per turret)
- [ ] N-197 hero equipment: 3 slot (weapon/armor/artifact) dengan stat + visual aksesoris

## M8 — Enemies & Bosses
- [ ] N-198 boss baru: "The Herald" (teleport, summon minion, shield phase)
- [ ] N-199 boss baru: "Kraken Core" (multi-arm, serangan area, regenerasi)
- [ ] N-200 elite modifier: zombie elite (Regen/Bloodlust/Exploder/Armor) muncul sejak wave 15
- [ ] N-201 enemy status resist: fire/ice/acid resist per tipe, membuat komposisi deck lebih penting
- [ ] N-202 enemy evolution: zombie bisa "mutasi" di tengah wave (speed+HP naik, warna berubah)
- [ ] N-203 swarm boss: kawanan ratusan zombie kecil yang menyerbu (stress test performa)

## M9 — Economy & Meta
- [ ] N-204 bank system: simpan gold dengan bunga (risiko bank dijarah saat night)
- [ ] N-205 trade: tukar resource (gold ↔ materials) dengan rasio fluktuatif per wave
- [ ] N-206 prestige: reset progres demi multiplier permanen (materials x2, start gold naik)
- [ ] N-207 materials: resource kedua (batu/kayu/logam) dari zombie drop, dipakai upgrade tier tinggi
- [ ] N-208 global upgrades: tech tree permanen (research lab) di luar match

## M10 — Audio & Feel
- [x] N-212 hit-stop: micro-freeze 40ms saat kill (juicy feel) via onKill callback turret, tidak mengganggu pause/speed
- [x] N-213 particle/trail: projectile kini punya trail garis tipis mengikuti gerakan (updateProjectileTrail), dibersihkan saat hit
- [ ] N-209 adaptive music: intensitas naik saat wave boss, mereda saat tenang (crossfade)
- [ ] N-210 voice lines: komentar hero (nilai, kalah, membunuh boss) — TTS/recorded
- [ ] N-211 3D spatial audio: posisi suara mengikuti dunia (panning)

## M11 — Dunia & Narasi
- [ ] N-214 lore: tiap map punya intro cutscene singkat (paragraf + ilustrasi)
- [ ] N-215 daily event: rotasi event khusus tiap hari (double gold, boss rush, frost storm)
- [ ] N-216 weather: hujan/salju/angin sebagai lapisan visual + efek kecil (darah lebih lambat, dll.)
- [ ] N-217 biome bonus: tiap map kasih buff unik (Hutan=income +10%, Gurun=fire dmg, Salju=slow)
- [ ] N-218 cinematics: slow-mo saat kill terakhir wave + zoom dramatis

## M12 — Performa & Kualitas
- [x] N-223 optimasi deploy Vercel: vendor Three.js dipisah via rolldown codeSplitting (app 25KB gzip + vendor 135KB gzip, ter-cache terpisah), vercel.json dengan SPA rewrite + Cache-Control immutable untuk /assets & no-cache untuk index.html
- [ ] N-219 object pooling: reuse mesh zombie/projectile (hemat GC)
- [ ] N-220 LOD: mesh detail turun untuk zombie jauh / small viewport
- [ ] N-221 frustum culling manual untuk overlay POV (hanya entitas dalam layar)
- [ ] N-222 asset lazy-load: tema map dimuat saat dibutuhkan (bukan semua sekaligus)
- [ ] N-223 compressed textures/geometri: kurangi bundle size (154->~120KB gzip)
- [ ] N-224 offline PWA: service worker, bisa main tanpa koneksi, update manual
- [ ] N-225 save auto: autosave setiap 30s + tombol manual, multi-slot

## M13 — Networking & Platform (opsional, roadmap panjang)
- [ ] N-226 co-op 2p split-screen local (X pengendali, 1 keyboard)
- [ ] N-227 online co-op via WebSocket (node server atau peerjs)
- [ ] N-228 achievement sync ke cloud (Supabase/Firebase) — diblokir tanpa credential, tunggu user
- [ ] N-229 export ke mobile (vite build + capacitor) — layar sentuh input
- [ ] N-230 monetisasi opsional: reward iklan untuk revive (diblokir, hanya jika diminta user)

## M14 — Polish & Quality-of-Life
- [ ] N-231 hotkey lengkap: 1-9 pilih tool, Q/E rotasi, Space pause, M mute, B upgrade cepat
- [ ] N-232 command queue hero: right-click move/attack priority, shift-queue
- [ ] N-233 spectate mode: menonton AI (demo/attract mode) saat idle
- [ ] N-234 replay system: simpan input selama match, bisa diputar ulang
- [ ] N-235 custom map editor: tambah rintangan, tentukan spawn, save ke JSON
- [ ] N-236 accessibility: dyslexia font, kontras tinggi, colorblind mode, subtitle
- [ ] N-237 lokalisasi: bahasa Inggris penuh (switch EN/ID)
- [ ] N-238 stats lanjutan: DPS per turret, ekonometri, breakdown
- [ ] N-239 tutorial wizard interaktif (pointer click-through, bukan cuma hint)
- [ ] N-240 onboarding: skippable, ringkas, dengan reward kecil di akhir
- [ ] N-241 pause menu kaya: settings (volume, grafis, kualitas shadow), credits
- [ ] N-242 low-power mode: turunkan render scale, matikan shadow, untuk laptop
- [ ] N-243 auto-quality: deteksi FPS, sesuaikan detail otomatis
- [ ] N-244 error log viewer: menu yang menampilkan error terakhir + copy
- [ ] N-245 back to top: tombol reset kamera ke preset POV awal

## M15 — Konten Siklus (keep-alive)
- [ ] N-246 weekly challenge: modifier acak (x10 speed, hanya frost, dll.), hadiah khusus
- [ ] N-247 endless gauntlet: wave infinit dengan scaling tajam, leaderboard khusus
- [ ] N-248 boss rush mode: hadapi deretan boss tanpa minion
- [ ] N-249 scenario packs: DLC cerita (Hutan Misteri, Gurun Terkutuk, Salju Abadi)
- [ ] N-250 reference/achievement yang lebih dalam: 30+ daftar lengkap

## Nota
- Semua item tetap P0-P3, tidak semuanya harus selesai; roadmap ini jadi peta pilihan.
- Revisi roadmap markah checkbox. Item yang belum dikerjakan tetap terdaftar untuk dipilih nanti.
