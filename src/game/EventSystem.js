/**
 * Manages 6 distinct Random Events with titles, descriptions, and visual themes.
 */
export class EventSystem {
  constructor() {
    this.timer = 15;
    this.activeEvent = null;
    this.eventDuration = 0;
  }

  update(dt, waveActive, callbacks) {
    if (this.activeEvent) {
      this.eventDuration -= dt;
      if (this.eventDuration <= 0) {
        this.activeEvent = null;
        callbacks.onEventEnd();
      }
      return;
    }

    if (!waveActive) return;

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 16 + Math.random() * 10;
      const events = [
        {
          title: 'Supply Drop',
          desc: '+75 Gold langsung masuk ke kas pertahanan.',
          icon: 'gold',
          dur: 4.5,
          run: () => callbacks.onGold(75)
        },
        {
          title: 'Frost Storm',
          desc: 'Badai es memperlambat semua zombie selama 6 detik.',
          icon: 'frost',
          dur: 6,
          run: () => callbacks.onFrostStorm()
        },
        {
          title: 'Core Overcharge',
          desc: 'Resource Core memulihkan +100 HP secara instan.',
          icon: 'core',
          dur: 4.5,
          run: () => callbacks.onHealCore(100)
        },
        {
          title: 'Gold Rush',
          desc: 'Tambang emas berlimpah! +120 Gold bonus.',
          icon: 'gold',
          dur: 4.5,
          run: () => callbacks.onGold(120)
        },
        {
          title: 'Wall Reinforce',
          desc: 'Semua tembok diperkuat & dipulihkan +40% HP.',
          icon: 'wall',
          dur: 4.5,
          run: () => callbacks.onReinforceWalls()
        },
        {
          title: 'Laser Surge',
          desc: 'Energi tinggi menghanguskan zombie di sekitar Core.',
          icon: 'laser',
          dur: 4.5,
          run: () => callbacks.onLaserSurge()
        }
      ];

      const chosen = events[Math.floor(Math.random() * events.length)];
      this.activeEvent = chosen;
      this.eventDuration = chosen.dur;
      chosen.run();
      callbacks.onEventStart(chosen);
    }
  }
}
