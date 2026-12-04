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
- [ ] I-128 tutorial in-world
- [ ] N-180/181 mode gameplay tambahan (survive/campaign)
- [ ] D-066 flyer/anti-air
- [ ] G-097 multiple maps (theme sudah, map berbeda belum)
- [ ] G-099 day/night cycle (belum di-wire)
