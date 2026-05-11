export const mechanics = [
  { id: '1', name: 'Davao Engine Works', city: 'Davao City', faults: ['engine_knock', 'belt_squeal', 'normal'] },
  { id: '2', name: 'South Cotabato Brake Center', city: 'Koronadal', faults: ['brake_grind', 'normal'] },
  { id: '3', name: 'GenSan Exhaust & Muffler', city: 'General Santos', faults: ['exhaust_rattle', 'normal'] },
  { id: '4', name: 'Kidapawan Multi-Service Garage', city: 'Kidapawan', faults: ['engine_knock', 'brake_grind', 'belt_squeal', 'exhaust_rattle'] },
  { id: '5', name: 'Polomolok Trike Clinic', city: 'Polomolok', faults: ['belt_squeal', 'engine_knock'] },
];

export function mechanicsForFaults(keys) {
  const set = new Set(keys);
  return mechanics.filter((m) => m.faults.some((f) => set.has(f)));
}
