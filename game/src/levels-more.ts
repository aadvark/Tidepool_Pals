import type { GoalKey, Level, Power } from './engine'
// name | map | pals | goals | tip | fixed pieces (row,column,pal) | lesson swap. '>' and '<' at the start of a row make it a current.
const TEXT = `Kelp curtain|....... ....... ....... ..k.k.. ..k.k.. ..k.k.. ....... .......|12345|2:36|Kelp holds pals still. Match it, or match beside it, to set them free.|4,1,2 4,2,2 4,3,4 4,4,2 3,3,2|3,3>4,3
Green ribbon|....... ....... ....... kkkkkkk ....... ....... ....... .......|01245|0:28|
Twin stalks|.k...k. .k...k. .k...k. .k...k. ....... ....... ....... .......|01345|3:24 5:24|
Seahorse stable|#.....# ....... ..kkk.. ..k.k.. ..kkk.. ....... ....... #.....#|01234|4:26|
Tangled up|k..k..k .k.k.k. ..kkk.. ....... ..kkk.. .k.k.k. k..k..k .......|01235|0:30|A real knot. Start at the bottom so pals keep falling.
Sunny clearing|....... .kk.kk. ....... ....... ....... .kk.kk. ....... .......|1235|1:66 2:66|
Sandy roots|....... ....... ....... ....... .k.k.k. .k.k.k. sssssss sssssss|01245||Free the kelp to reach the sand.
Kelp waves|....... k.....k k.....k ....... ....... k.....k k.....k .......|01234|3:20 wave:5|
Hidden sand|....... ....... ..xxx.. ..xxx.. ..xxx.. ....... ....... .......|02345|5:28|Sand under kelp! Free the pal first, then dig.
Great kelp gate|#.....# ....... kkkkkkk k.....k k.....k kkkkkkk ....... #.....#|01234|2:38|Boss level! Break into the garden.
Lazy drift|....... ....... .k...k. ..k.k.. ...k... ....... ....... .......|0134|0:64 3:64|
Double knots|....... ....... ..K.K.. ....... ..K.K.. ....... ....... .......|01245|1:30|Thick kelp needs two matches.
Garden wall|...#... ...#... k..#..k k.....k k.....k k..#..k ...#... ...#...|12345|4:18|
Splash garden|....... ..k.k.. .k...k. ....... ....... .k...k. ..k.k.. .......|01235|splash:3|
Thick thicket|....... .KKKKK. .K...K. .K...K. .KKKKK. ....... ....... .......|01345|0:26|Splashes cut thick kelp fast.
Meadow swim|##...## #.....# ....... ..kkk.. ....... ....... #.....# ##...##|0235|2:42 5:42|
Seed bed|....... kk...kk kk...kk ....... ....... ..sss.. .sssss. .sssss.|01234|0:26|
Spiral|kkkkkk. .....k. .kkk.k. .k.k.k. .k...k. .kkkkk. ....... .......|02345|4:24|
Weeds and waves|....... .K...K. ....... ..KKK.. ....... .K...K. ....... .......|01235|3:28 wave:3|
Heart of the garden|#.....# .kk.kk. kKKKKKk kKxxxKk .kKxKk. ..kKk.. ...k... #.....#|01234|0:30|The heart of the garden is waiting for you.
Knock knock|....... ....... ....... ....... ....... ..c.c.. ....... .......|01235|3:30|Clams open after two matches beside them.|4,2,3 4,3,1 4,4,3 3,3,3|3,3>4,3
Pearl row|....... ....... ....... .c.c.c. ....... ....... ....... .......|01245|1:30|
Shell steps|c...... .c..... ..c.... ...c... ....c.. .....c. ......c .......|02345|2:20|
Quiet cave|#.....# #.c.c.# ....... ....... ....... ....... #.c.c.# #.....#|01345|0:22 4:22|
Oyster bar|....... ....... .ccccc. ....... ....... .ccccc. ....... .......|01234|0:28|Waves hit every clam in the line.
Open water|....... ....... c.....c ....... ....... c.....c ....... .......|1345|3:62 5:62|
Sleepy corners|c.....c c.....c ....... ....... ....... ....... c.....c c.....c|01235||
Sand and shell|....... ....... ....... ..c.c.. .sssss. .sssss. .sscss. .......|01245|5:30|
Four towers|.c...c. ....... .c...c. ....... .c...c. ....... .c...c. .......|01234|splash:3|
Grotto guard|#.....# ..ccc.. .c...c. .c.d.c. .c...c. ..ccc.. ....... #.....#|01345|0:26|Boss level! Something is buried in the middle.
Easy tide|....... ....... ....... ..ccc.. ....... ....... ....... .......|0124|0:66 4:66|
Weedy shells|....... .k.c.k. ....... .k.c.k. ....... .k.c.k. ....... .......|02345|2:28|
Two chambers|...#... .c.#.c. ...#... ....... ....... ...#... .c.#.c. ...#...|01235|1:12|
Pearl hunt|....... ..c.c.. ....... c.....c ....... ..c.c.. ....... .......|01234|4:12 pearl:1|
Shell fortress|ccccccc c.....c c.....c ....... ....... ....... ....... .......|01345||Break the wall from below.
Calm pool|##...## #.....# ...c... ..c.c.. ...c... ....... #.....# ##...##|1235|1:44 3:44|
Buried shells|....... ....... .sssss. .scscs. .sssss. .scscs. .sssss. .......|01245|2:20|
Chandelier|...c... ..c.c.. .c...c. ....... ....... .k...k. ..k.k.. ...k...|02345|5:24|
Wave crash|c..c..c ....... ....... c..c..c ....... ....... c..c..c .......|01234|wave:6|
The pearl vault|#.....# .ccccc. .cdddc. .cdddc. .cdddc. .ccccc. ....... #.....#|01235|0:24|Boss level! Crack the vault and dig out the pearls.
Bubble trouble|....... ....... ....... ....... ....... ..o.o.. ....... .......|01245|0:30|Pop a bubble every move, or they spread!|4,2,0 4,3,1 4,4,0 3,3,0|3,3>4,3
Rising foam|....... ....... ....... ....... ....... ....... ....... ooo.ooo|01235|2:12|
Moon bubbles|....... ..o.o.. ....... ....... ....... ....... ..o.o.. .......|01345|4:24 5:24|
Foamy corners|o.....o ....... ....... ....... ....... ....... ....... o.....o|02345|3:12|
Bubble bath|....... ....... .ooooo. .ooooo. .ooooo. ....... ....... .......|01234|0:28|Splashes pop plenty at once.
Still night|....... ....... ....... ...o... ....... ....... ....... .......|0135|0:62 1:62|
Foam and sand|....... ....... ....... ..ooo.. .sssss. .sssss. .sssss. .......|01245|2:28|
Night weed|....... k..o..k k.....k k.....k ....... ...o... ....... .......|01235|1:26|
Starry waves|#.....# ....... ..ooo.. ....... ....... ..ooo.. ....... #.....#|01234|wave:5|
Moonrise|##ooo## #.ooo.# ....... ....... ....... .kk.kk. #kk.kk# ##...##|01345|3:26|Boss level! Clear the foam and free the garden.
Gentle glow|....... ....... o.....o ....... ....... ....... ....... .......|1245|4:68 5:68|
Bubble shells|....... ..c.c.. ....... ...o... ....... ..c.c.. ....... .......|01235|2:28|
Split moon|...#... ...#... .o.#.o. ....... ....... .o.#.o. ...#... ...#...|01234|0:14|
Lily pads|....... .oo.oo. ....... ....... ....... .ss.ss. .ss.ss. .......|02345|splash:3|
Foam fortress|ooooooo o.....o ....... ....... ....... c.....c ccccccc .......|01235||
Night swim|##...## #.....# ....... ..o.o.. ....... ....... #.....# ##...##|0134|1:54 3:54|
Tangled foam|....... .k.o.k. .k.o.k. ....... ....... .K...K. .K...K. .......|01245|5:26|
Moon pearl|....... ....... ..ooo.. ..o.o.. ..ooo.. ....... ....... .......|01234|2:12 pearl:1|
Deep foam|....... ....... ..ooo.. ....... ....... .ddddd. .ddddd. .......|01345||
Eye of the moon|#.....# ..ooo.. .okkko. .okdko. .okkko. ..ooo.. ....... #.....#|01235|0:30|Boss level! Work your way to the middle.
Going with the flow|....... ....... ....... ....... >...... ....... ....... .......|01235|3:38|The bright row slides after every move. Plan one step ahead!
Two rivers|....... ....... >...... ....... ....... <...... ....... .......|01245|0:46 4:46|
Drifting sand|....... ....... ..sss.. >...... ..sss.. ....... ....... .......|01234|2:40|
River weed|....... .kk.kk. ....... >...... ....... .kk.kk. ....... .......|02345|5:42|
Rapids|....... >...... ....... <...... ....... >...... ....... .......|01345|0:60 3:60 4:60|
Glow worms|....... ....... ....... ....... ....... ....... <...... .......|0125|1:90 5:90|
Clam river|....... ..c.c.. ....... >...... ....... ..c.c.. ....... .......|01235|1:42|
Undertow|#.....# ....... ....... ....... ..sss.. ..sss.. <...... #.....#|01234|3:34 wave:5|
Bubble stream|....... ..o.o.. ....... >...... ....... ..o.o.. ....... .......|01245|2:40|
Sunken ship|#.....# ....... .ccccc. >...... .ddddd. .ddddd. ....... #.....#|01345|0:48|Boss level! Something shiny is under the wreck.
Slow current|....... ....... >...... ....... ....... ....... ....... .......|0234|2:90 4:90|
Lantern lane|....... k.....k k.....k >...... <...... k.....k k.....k .......|01235|2:50 splash:3|
Crossing|...#... ...#... >...... ....... ....... <...... ...#... ...#...|02345|0:36 5:36|
Pearl stream|....... ....... ....... >...... ....... ....... ....... .......|01234|1:26 pearl:1|
Reef maze|.c.k.c. ....... >...... .k.c.k. ....... <...... .c.k.c. .......|01345|0:56|
Whale song|##...## #.....# ....... >...... ....... ....... #.....# ##...##|0125|2:64 5:78|
Foam river|...o... ....... >...... ..sss.. ..sss.. <...... ....... ...o...|01234|3:50|
Lost lagoon|#kk.kk# .kk.kk. ....... >...... ....... .cc.cc. .ss.ss. #ss.ss#|01245||
Last light|o.....o ....... >...... .KKKKK. .KKKKK. <...... ....... c.....c|01235|0:24|
Heart of the reef|#c...c# .kdddk. .kdddk. >...... <...... .kdddk. .o...o. #c...c#|01234|0:54|The final level. Bring back the light!`
export const MORE: Level[] = TEXT.split('\n').map(line => {
  const [name, map, pals, goals, tip, fixed, lesson] = line.split('|'), rows = map.split(' ')
  const at = (s: string) => s.split(',').map(Number) as [number, number]
  const currents = rows.flatMap((r, i) => (r[0] === '>' ? [[i, 1]] : r[0] === '<' ? [[i, -1]] : []) as [number, 1 | -1][])
  return {
    name, map: rows.map(r => r.replace(/[<>]/, '.')), pals: [...pals].map(Number),
    goals: Object.fromEntries((goals ?? '').split(' ').filter(Boolean).map(g => { const [k, n] = g.split(':'); return [k as GoalKey, +n] })),
    ...(tip ? { tip } : {}), ...(currents.length ? { currents } : {}),
    ...(fixed ? { setup: fixed.split(' ').map(f => f.split(',').map(Number) as [number, number, number, Power?]) } : {}),
    ...(lesson ? { teach: lesson.split('>').map(at) as [[number, number], [number, number]] } : {}),
  }
})
