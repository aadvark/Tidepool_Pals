import type { Level } from './engine'
import { MORE } from './levels-more'
import tuning from './tuning.json'
// Pals: 0 Twinkle, 1 Wobble, 2 Coco, 3 Puff, 4 Shelly, 5 Bloop
const full = (rows = 8) => Array(rows).fill('.......')
export const LEVELS: Level[] = [
  { name: 'First splash', map: full(7), pals: [0, 1, 2, 3], goals: { 0: 36 }, tip: 'Swap two pals to line up three the same.',
    setup: [[3, 2, 0], [3, 3, 1], [3, 4, 0], [2, 3, 0]], teach: [[2, 3], [3, 3]] },
  { name: 'Two of a kind', map: full(7), pals: [0, 1, 2, 3], goals: { 1: 36, 3: 36 }, tip: 'Collect both kinds before your moves run out.' },
  { name: 'Making waves', map: full(), pals: [1, 2, 3, 4, 5], goals: { wave: 4, 5: 24 }, tip: 'Line up four to make a Wave. Match it to clear a whole line.',
    setup: [[4, 1, 5], [4, 2, 5], [4, 3, 2], [4, 4, 5], [3, 3, 5]], teach: [[3, 3], [4, 3]] },
  { name: 'Morning tide', map: full(), pals: [0, 1, 2, 4, 5], goals: { 2: 26, 4: 26 } },
  { name: 'Busy beach', map: full(), pals: [0, 1, 2, 3, 5], goals: { 0: 26, 3: 26, 5: 26 }, tip: 'Three goals this time. Waves help a lot.' },
  { name: 'Buried treasure', map: ['.......', '.......', '.......', '..sss..', '..sss..', '..sss..', '.......', '.......'], pals: [0, 1, 2, 3, 4], goals: { 4: 24 }, tip: 'Match on top of sand to dig it out.',
    setup: [[4, 2, 4], [4, 3, 1], [4, 4, 4], [3, 3, 4]], teach: [[3, 3], [4, 3]] },
  { name: 'Big splash', map: full(), pals: [0, 1, 2, 3, 5], goals: { splash: 3, 1: 24 }, tip: 'An L or T shape makes a Splash. It clears everything around it.',
    setup: [[4, 1, 1], [4, 2, 1], [4, 3, 0], [3, 3, 1], [5, 3, 1], [6, 3, 1]], teach: [[3, 3], [4, 3]] },
  { name: 'Sandy corners', map: ['ss...ss', 's.....s', '.......', '.......', '.......', '.......', 's.....s', 'ss...ss'], pals: [0, 2, 3, 4], goals: { 3: 30 }, tip: 'Corners are hard to reach. Waves get there easily.' },
  { name: 'Rainbow pearl', map: full(), pals: [0, 1, 2, 3, 5], goals: { pearl: 1, 0: 34, 5: 24 }, tip: 'Line up five for a pearl. Swap it with a pal to clear every pal like it.',
    setup: [[4, 1, 0], [4, 2, 0], [4, 3, 3], [4, 4, 0], [4, 5, 0], [3, 3, 0]], teach: [[3, 3], [4, 3]] },
  { name: "Pip's sandcastle", map: ['.......', 's..s..s', 's..s..s', 'sssssss', '.sssss.', '.ss.ss.', '.ss.ss.', '.......'], pals: [0, 1, 2, 4, 5], goals: {}, tip: 'Boss level! Knock down the whole castle.' },
  { name: 'Round pool', map: ['##...##', '#.....#', '.......', '.......', '.......', '.......', '#.....#', '##...##'], pals: [1, 2, 3, 4, 5], goals: { 1: 22, 5: 22 }, tip: 'New shape! Pools are not always square.' },
  { name: 'Two islands', map: ['...#...', '...#...', '...#...', '.......', '.......', '...#...', 's..#..s', 'ss.#.ss'], pals: [0, 2, 3, 4], goals: { 2: 24 } },
  { name: 'Deep sand', map: ['.......', '.......', '.......', '..ddd..', '..ddd..', '.......', '.......', '.......'], pals: [0, 1, 3, 4, 5], goals: { 4: 28 }, tip: 'Dark sand is deep. Match on it twice.' },
  { name: 'Wave rider', map: ['#.....#', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'], pals: [0, 1, 2, 3, 5], goals: { wave: 7 }, tip: 'Make five Waves. Look for four in a line.' },
  { name: 'Starfish bay', map: ['...#...', '..sss..', '.sssss.', '#sssss#', '#sssss#', '.ss.ss.', '.s...s.', '.......'], pals: [0, 1, 3, 4, 5], goals: { 0: 24 } },
  { name: 'Better together', map: full(), pals: [0, 1, 2, 3, 4], goals: { 2: 32, 3: 32 }, tip: 'Swap two power pals together for a giant blast.',
    setup: [[4, 3, 1, 'h'], [4, 4, 3, 'b']], teach: [[4, 3], [4, 4]] },
  { name: 'Hidden lagoon', map: ['.......', '.......', '..#.#..', '.......', '.......', '..#.#..', '.......', 'sssssss'], pals: [0, 2, 3, 5], goals: { 5: 30 } },
  { name: 'Turtle crossing', map: ['#.....#', '.......', '.......', 'ddddddd', '.......', '.......', '.......', '#.....#'], pals: [0, 1, 2, 3, 4], goals: { 4: 30 } },
  { name: 'Splash party', map: full(), pals: [0, 1, 2, 3, 5], goals: { splash: 3, 0: 24, 5: 24 }, tip: 'Three Splashes. Hunt for L and T shapes.' },
  { name: 'The great dig', map: ['#.....#', '.......', '..sss..', '.sddds.', '.sddds.', '.sddds.', '..sss..', '#.....#'], pals: [0, 1, 2, 3, 4, 5], goals: {}, tip: 'The last big dig before the Kelp Garden!' },
  ...MORE,
]
/** [moves, moves left for 2 stars, moves left for 3 stars], written by `npm run tune` */
export const TUNING = tuning as [number, number, number][]
