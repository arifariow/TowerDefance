/**
 * EventSystem v2 — data-driven random event deck.
 *
 * Perbaikan vs v1:
 * - Event kini data-driven (definisi flat), bukan array inline di update().
 * - Weighted random + anti-repetisi langsung (deck shuffle kecil).
 * - Event positif, risiko/imbalan, dan negatif (trade-off).
 * - Event berdurasi (buff/debuff aktif selama durasi) dan event instan.
 * - Event bisa muncul saat antar-wave (waveActive false) dengan bobot lebih rendah.
 */

const EVENTS = [
  // ================= EVENT BAIK (good) =================
  { id: 'supply_drop', cat: 'good', kind: 'instant', title: 'Supply Drop', desc: '+75 Gold langsung masuk ke kas pertahanan.', icon: 'gold', dur: 4.5, weight: 13, run: (cb) => cb.onGold(75) },
  { id: 'gold_rush', cat: 'good', kind: 'instant', title: 'Gold Rush', desc: 'Tambang emas berlimpah! +120 Gold bonus.', icon: 'gold', dur: 4.5, weight: 9, run: (cb) => cb.onGold(120) },
  { id: 'core_overcharge', cat: 'good', kind: 'instant', title: 'Core Overcharge', desc: 'Resource Core memulihkan +100 HP secara instan.', icon: 'core', dur: 4.5, weight: 11, run: (cb) => cb.onHealCore(100) },
  { id: 'wall_reinforce', cat: 'good', kind: 'instant', title: 'Wall Reinforce', desc: 'Semua tembok diperkuat & dipulihkan +40% HP.', icon: 'wall', dur: 4.5, weight: 10, run: (cb) => cb.onReinforceWalls() },
  { id: 'frost_storm', cat: 'good', kind: 'instant', title: 'Frost Storm', desc: 'Badai es memperlambat semua zombie selama 6 detik.', icon: 'frost', dur: 6, weight: 12, run: (cb) => cb.onFrostStorm() },
  { id: 'laser_surge', cat: 'good', kind: 'instant', title: 'Laser Surge', desc: 'Energi tinggi menghanguskan zombie di sekitar Core.', icon: 'laser', dur: 4.5, weight: 8, run: (cb) => cb.onLaserSurge() },
  { id: 'double_gold', cat: 'good', kind: 'duration', title: 'Gold Multiplier', desc: 'Semua gold yang didapat x2 selama 12 detik.', icon: 'gold', dur: 12, weight: 8, run: (cb) => cb.onStartBuff('goldMult2', 12) },
  { id: 'turret_overclock', cat: 'good', kind: 'duration', title: 'Turret Overclock', desc: 'Semua turret menembak 35% lebih cepat selama 12 detik.', icon: 'laser', dur: 12, weight: 7, run: (cb) => cb.onStartBuff('turretFireRate', 12) },
  { id: 'hero_fury', cat: 'good', kind: 'duration', title: 'Hero Fury', desc: 'Hero menembak 40% lebih cepat & damage +30% selama 10 detik.', icon: 'war', dur: 10, weight: 6, run: (cb) => cb.onStartBuff('heroFury', 10) },
  { id: 'wall_iron', cat: 'good', kind: 'duration', title: 'Iron Walls', desc: 'Tembok menerima 50% lebih sedikit damage selama 10 detik.', icon: 'wall', dur: 10, weight: 7, run: (cb) => cb.onStartBuff('wallIron', 10) },
  { id: 'free_repair', cat: 'good', kind: 'instant', title: 'Perbaikan Gratis', desc: 'Semua tembok & bangunan diperbaiki penuh.', icon: 'repair', dur: 4.5, weight: 6, run: (cb) => cb.onFreeRepair() },
  { id: 'hero_heal', cat: 'good', kind: 'instant', title: 'Stimulan', desc: 'Hero pulihkan 50 HP.', icon: 'hero', dur: 4.5, weight: 6, run: (cb) => cb.onHealHero(50) },

  // ================= EVENT DISASTER (besar, buruk) =================
  { id: 'mass_ambush', cat: 'disaster', kind: 'instant', title: 'Serangan Massal!', desc: 'Gelombang besar zombie menyerbu dari semua sisi.', icon: 'wave', dur: 5, weight: 6, negative: true, run: (cb) => cb.onMassAmbush() },
  { id: 'earthquake', cat: 'disaster', kind: 'instant', title: 'Gempa Bumi', desc: 'Semua tembok & bangunan rusak -30% HP.', icon: 'wall', dur: 5, weight: 6, negative: true, run: (cb) => cb.onEarthquake() },
  { id: 'plague', cat: 'disaster', kind: 'duration', title: 'Wabah', desc: 'Zombie +50% lebih cepat & +30% damage selama 10 detik.', icon: 'wave', dur: 10, weight: 5, negative: true, run: (cb) => { cb.onStartDebuff('zombieSpeed', 10); cb.onStartDebuff('zombieDmg', 10); } },
  { id: 'sabotage', cat: 'disaster', kind: 'duration', title: 'Sabotase', desc: 'Turret & hero tidak bisa menembak selama 7 detik.', icon: 'laser', dur: 7, weight: 5, negative: true, run: (cb) => cb.onStartDebuff('turretOff', 7) },

  // ================= EVENT RISIKO/IMBALAN =================
  { id: 'gold_frenzy', cat: 'risk', kind: 'duration', title: 'Risky Investment', desc: '+100 Gold SEKARANG, tapi income -50% selama 12 detik.', icon: 'gold', dur: 12, weight: 6, run: (cb) => { cb.onGold(100); cb.onStartDebuff('incomeHalf', 12); } },
  { id: 'bloodlust', cat: 'risk', kind: 'duration', title: 'Bloodlust', desc: 'Damage turret +40% selama 12 detik, tapi zombie juga +25% lebih cepat.', icon: 'laser', dur: 12, weight: 5, run: (cb) => { cb.onStartBuff('turretDmg', 12); cb.onStartDebuff('zombieSpeed', 12); } },

  // ================= EVENT DEBUFF RINGAN =================
  { id: 'emergency', cat: 'debuff', kind: 'instant', title: 'Perlu!', desc: 'Sebuah gelombang kecil zombie muncul mendadak di sisi utara.', icon: 'wave', dur: 4.5, weight: 8, negative: true, run: (cb) => cb.onSpawnAmbush() },
  { id: 'power_outage', cat: 'debuff', kind: 'duration', title: 'Power Outage', desc: 'Turret mati selama 6 detik.', icon: 'core', dur: 6, weight: 6, negative: true, run: (cb) => cb.onStartDebuff('turretOff', 6) },
  { id: 'tax', cat: 'debuff', kind: 'instant', title: 'Pajak Perang', desc: '-50 Gold diambil untuk logistik pertahanan.', icon: 'gold', dur: 4.5, weight: 8, negative: true, run: (cb) => cb.onTax(50) }
];

export class EventSystem {
  constructor() {
    this.timer = 15;
    this.activeEvent = null;
    this.eventDuration = 0;
    // Buff/debuff aktif: id -> sisa detik
    this.activeBuffs = {};
    this.lastEventId = null;
  }

  /**
   * Pilih event secara weighted, hindari langsung mengulang id yang sama.
   * @param {number} negativeBias 0-1: peluang menaikkan bobot event negatif.
   */
  pickEvent(negativeBias = 0) {
    let pool = EVENTS.filter((e) => e.id !== this.lastEventId);
    if (pool.length === 0) pool = EVENTS.slice();

    const weighted = pool.map((e) => {
      let w = e.weight;
      if (e.negative && negativeBias > 0) w *= 1 + negativeBias * 2.5;
      return { e, w };
    });
    const total = weighted.reduce((s, x) => s + x.w, 0);
    let roll = Math.random() * total;
    for (const { e, w } of weighted) {
      roll -= w;
      if (roll <= 0) {
        this.lastEventId = e.id;
        return e;
      }
    }
    return pool[0];
  }

  getBuff(id) {
    return this.activeBuffs[id] && this.activeBuffs[id] > 0;
  }

  buffMultiplier(id, base = 1) {
    return this.getBuff(id) ? base : 1;
  }

  getBuffSeconds(id) {
    return this.activeBuffs[id] || 0;
  }

  update(dt, waveActive, callbacks = {}) {
    // Kemajuan buff/debuff aktif
    for (const k of Object.keys(this.activeBuffs)) {
      this.activeBuffs[k] -= dt;
      if (this.activeBuffs[k] <= 0) delete this.activeBuffs[k];
    }

    if (this.activeEvent) {
      this.eventDuration -= dt;
      if (this.eventDuration <= 0) {
        this.activeEvent = null;
        if (callbacks.onEventEnd) callbacks.onEventEnd();
      }
      return;
    }

    // Timer hanya maju saat wave aktif (sesekali saat antar-wave)
    if (!waveActive && Math.random() > 0.02) return;
    if (!waveActive) this.timer = Math.min(this.timer, 2);

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 16 + Math.random() * 10;
      const chosen = this.pickEvent(callbacks.negativeBias || 0);
      this.activeEvent = chosen;
      this.eventDuration = chosen.dur;
      chosen.run(callbacks);
      if (callbacks.onEventStart) callbacks.onEventStart(chosen);
    }
  }
}
