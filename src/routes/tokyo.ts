export default [
  { kind: 'rail', color: 0x34568c, speed: 15, delay: 1, gap: 28, lane: 0, label: 'Rame bleue d’Ikebukuro' },
  { kind: 'plane', color: 0xffedf7, speed: 2, delay: 7, gap: 46, lane: 1, label: 'Avion au-dessus des tours' },
  { kind: 'walk', color: 0xf95fbc, speed: 1.25, delay: 3, gap: 42, lane: 2, label: 'Passante en veste rose sur la coursive' },
  { kind: 'walk', color: 0x38c9d9, speed: 1.45, delay: 9, gap: 39, lane: 3, label: 'Passant en veste turquoise sur la coursive' },
] as const
