import {
  at,
  box,
  circle,
  dot,
  fill,
  line,
  moving,
  oval,
  polygon,
  repeat,
} from '../shapes'
import type { Drawing } from './style'

const BLACK = '#15110f'
const ROSE = '#ee4a63'

/** Two people who look away from each other, back to back. */
export const twoProfiles: Drawing = {
  top: 132,
  draw: ([back, ink, main], random) => {
    const curl = 176 + random() * 8
    return [
      moving(
        { seconds: 3.2, to: { turn: 4 }, around: [150, 300] },
        fill(
          ink,
          'M114 216Q102 198 104 174Q106 150 122 144Q132 134 146 138Q164 136 170 150Q172 156 167 162L168 174L179 191Q179 195 172 195L174 200L170 203L173 207L170 211Q175 221 164 225L148 222V242Q180 250 192 266Q200 280 202 304H98V266Q104 250 116 244Z',
        ),
        line(back, 2.6, 'M168 160Q152 160 150 174Q150 190 142 198'),
        line(back, 2.6, 'M136 176q-10 -5 -11 4t8 10'),
        fill(back, 'M110 217Q132 226 150 219L157 240Q134 252 110 243Z'),
        line(ink, 2.4, 'M112 231Q134 239 154 230'),
      ),
      moving(
        { seconds: 3.2, to: { turn: -4 }, around: [50, 300] },
        fill(
          main,
          'M60 150Q42 152 40 168L39 180L30 194Q30 198 37 198L36 203Q33 205 36 208Q34 211 37 213Q35 224 46 225L60 222Q62 238 54 248Q22 256 10 276Q4 288 2 304H102V268Q100 252 82 246Q78 234 82 220Q94 204 92 182Q88 150 60 150Z',
          circle(84, 160, 16),
        ),
        line(back, 3.5, 'M56 151Q74 160 84 182M41 170Q58 164 66 178T90 200'),
        line(back, 5, dot(58, curl), dot(61, curl + 9), dot(58, curl + 18)),
      ),
    ]
  },
}

/** Lightning strikes a castle. The flash is sewn together like a wound. */
export const sewnLightning: Drawing = {
  top: 116,
  draw: ([, ink, main, second], random) => {
    const corners = [
      [146, 146],
      [80, 184],
      [130, 202],
      [70, 244],
    ] as const
    const stitches = corners.slice(1).flatMap(([x, y], index) => {
      const [fromX, fromY] = corners[index] ?? [x, y]
      const angle = (Math.atan2(y - fromY, x - fromX) * 180) / Math.PI
      return (index === 0 ? [0.42, 0.74] : [0.35, 0.68]).map((part) => {
        const middle = [
          fromX + (x - fromX) * part,
          fromY + (y - fromY) * part,
        ] as const
        return `M${at(...middle, angle, 10)}L${at(...middle, angle + 180, 10)}`
      })
    })
    const lit = random() * 3
    return [
      moving(
        { seconds: 1.3, from: { opacity: 1 }, to: { opacity: 0.5 } },
        line(
          main,
          9,
          `M${corners.map((corner) => corner.join(' ')).join('L')}`,
        ),
      ),
      line(ink, 3.4, ...stitches),
      moving(
        { seconds: 6, to: { x: -16 } },
        fill(
          second,
          circle(86, 142, 15),
          circle(112, 136, 19),
          circle(144, 134, 17),
          circle(172, 142, 15),
          box(86, 140, 86, 17),
        ),
      ),
      fill(
        BLACK,
        'M0 300V292Q50 272 104 274T200 288V300Z',
        'M58 282V252h-4v-12h8v5h5v-5h8v5h5v-5h8v12h-4V282Z',
        'M82 282V262h6v-5h7v5h7v-5h7v5h7v-5h7V282Z',
        'M120 284V248L135 214L150 248V286Z',
      ),
      fill(
        main,
        box(67, 260, 7, 10),
        lit < 1 ? box(131, 250, 7, 10) : box(131, 264, 7, 10),
      ),
    ]
  },
}

/** A whale's tail over the waves, and a very small boat. */
export const whaleTail: Drawing = {
  top: 140,
  draw: ([, ink, main, second], random) => {
    const swell = (x: number, y: number) =>
      `M${x} ${y}q16 -13 32 0${'t32 0'.repeat(8)}V310H${x}Z`
    const boat = 158 + random() * 10
    return [
      fill(main, circle(100, 197, 55)),
      moving(
        { seconds: 3, to: { x: -18 } },
        {
          ...fill(second, swell(-20, 246)),
          opacity: 0.6,
        },
      ),
      moving(
        {
          seconds: 3,
          from: { y: -2 },
          to: { y: 13, turn: 5 },
          around: [100, 290],
        },
        fill(
          ink,
          'M88 292C95 262 94 240 84 222C64 212 32 200 16 152C46 142 86 154 100 184C114 154 154 142 184 152C168 200 136 212 116 222C106 240 105 262 112 292Z',
        ),
      ),
      moving(
        {
          seconds: 2,
          from: { turn: -6 },
          to: { turn: 7 },
          around: [boat, 250],
        },
        fill(ink, `M${boat - 13} 244h26q-3 9 -13 9t-13 -9Z`),
        line(ink, 1.8, `M${boat - 1} 244v-13M${boat - 6} 240l-7 14`),
        fill(ink, circle(boat - 1, 230, 2.6)),
      ),
      moving({ seconds: 2.4, to: { x: 20 } }, fill(second, swell(-50, 266))),
    ]
  },
}

/** The watch of the white rabbit, with his ears behind it. */
export const rabbitWatch: Drawing = {
  top: 128,
  draw: ([back, ink, main, second], random) => {
    const [x, y] = [100, 232]
    const hour = Math.floor(random() * 12) * 30
    const ear = (side: 1 | -1) =>
      moving(
        {
          seconds: side === 1 ? 1.6 : 2.3,
          from: { turn: side * 2 },
          to: { turn: side * 13 },
          around: [x + side * 14, 190],
        },
        fill(ink, oval(x + side * 21, 168, 13, 36, side * 8)),
        {
          ...fill(back, oval(x + side * 21, 170, 6, 26, side * 8)),
          opacity: 0.5,
        },
      )
    return [
      line(main, 4, `M${x + 8} 184C150 150 196 190 178 230S150 290 212 296`),
      moving(
        { seconds: 2, from: { turn: -4 }, to: { turn: 5 }, around: [x, 300] },
        ear(-1),
        ear(1),
        fill(main, box(x - 6, 174, 12, 12), circle(x, y, 51)),
        fill(ink, circle(x, y, 42)),
        line(
          second,
          4.5,
          repeat(12, (index) => `M${at(x, y, index * 30, 35)}h0`),
        ),
        moving(
          { seconds: 4, to: { turn: 60 }, around: [x, y] },
          line(second, 4, `M${x} ${y}L${at(x, y, hour, 27)}`),
        ),
        line(second, 6, `M${x} ${y}L${at(x, y, hour + 120, 17)}`),
        fill(main, circle(x, y, 4)),
      ),
    ]
  },
}

/** The smoke of a pipe asks a question. */
export const askingPipe: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const ring = 150 + random() * 14
    return [
      moving(
        {
          seconds: 2.6,
          from: { y: 3, turn: -3 },
          to: { y: -4, turn: 5, grow: 1.02 },
          around: [66, 222],
        },
        line(main, 15, 'M40 174Q38 146 66 146T94 172Q94 186 80 194T66 218'),
      ),
      moving(
        {
          seconds: 2.6,
          from: { opacity: 0.9 },
          to: { y: -8, x: 6, opacity: 0.3 },
        },
        line(main, 4, circle(ring, 176, 11), circle(ring - 22, 200, 6)),
      ),
      fill(
        ink,
        'M38 236H94L92 256Q104 262 122 250Q138 238 146 222Q152 212 164 210L184 206Q190 206 190 212T184 219L170 222Q160 224 156 234Q146 260 126 274Q104 290 74 288Q42 286 38 236Z',
      ),
      fill(second, box(35, 232, 62, 9)),
      moving(
        { seconds: 1.4, from: { opacity: 1 }, to: { opacity: 0.55 } },
        fill('#e8431f', 'M48 232q4 -10 12 -6q6 -9 13 -1q9 -3 11 7Z'),
      ),
    ]
  },
}

/** A balcony in the moonlight, a ladder of rope and a rose. */
export const balcony: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const moon = 66 + random() * 14
    return [
      fill(ink, circle(moon, 188, 46)),
      fill(second, box(136, 132, 64, 168)),
      fill(main, 'M150 226V180q0 -20 19 -20t19 20V226Z'),
      line(second, 2.5, 'M169 160V226M150 192H188'),
      moving(
        {
          seconds: 2.8,
          from: { turn: -2 },
          to: { turn: 4 },
          around: [84, 226],
        },
        line(
          second,
          3.4,
          'M74 226V306M96 226V306',
          repeat(5, (index) => `M74 ${242 + index * 14}H96`),
        ),
      ),
      fill(second, box(60, 224, 140, 10), box(66, 194, 134, 6)),
      line(
        second,
        5,
        repeat(9, (index) => `M${70 + index * 15} 198V226`),
      ),
      moving(
        {
          seconds: 2.4,
          from: { turn: -3 },
          to: { turn: 5 },
          around: [118, 194],
        },
        line('#3f8f5b', 3, 'M118 196Q108 184 112 172'),
        fill('#3f8f5b', 'M112 184q-14 2 -16 -8q12 -2 16 8Z'),
        fill(ROSE, circle(113, 164, 13)),
        line('#a81e3c', 2.4, 'M113 164q4 -5 -1 -7t-8 5t4 10t13 -4t0 -11'),
      ),
    ]
  },
}

/** A bat over a coffin, in front of the moon. */
export const batAndCoffin: Drawing = {
  top: 128,
  draw: ([, , main, second], random) => {
    const hill = 276 + random() * 6
    return [
      fill(main, circle(100, 186, 55)),
      fill(
        second,
        `M0 300V${hill}Q50 ${hill - 18} 100 ${hill}T200 ${hill}V300Z`,
      ),
      fill(
        BLACK,
        polygon([
          [82, 204],
          [118, 204],
          [136, 232],
          [120, 300],
          [80, 300],
          [64, 232],
        ]),
      ),
      line(main, 3, 'M100 226V268M87 240H113'),
      moving(
        {
          seconds: 1.1,
          from: { y: -4 },
          to: { y: 5, widen: 0.8 },
          around: [100, 176],
        },
        fill(
          BLACK,
          'M100 164L107 152L110 164Q122 160 130 146Q160 146 190 168Q172 168 166 182Q152 172 142 188Q130 178 122 192Q112 188 100 204Q88 188 78 192Q70 178 58 188Q48 172 34 182Q28 168 10 168Q40 146 70 146Q78 160 90 164L93 152Z',
        ),
        fill('#e3263a', circle(95, 172, 2.2), circle(105, 172, 2.2)),
      ),
    ]
  },
}

/** Steep stairs to one open door. The light shows the shadow of an axe. */
export const stairsToDoor: Drawing = {
  top: 132,
  draw: ([, , main, second], random) => {
    const step = (index: number) => 206 + index * 9 + index * index * 1.1
    const wide = (y: number, start: number, growth: number) =>
      start + (y - 206) * growth
    const slab = (y: number, height: number, start: number, growth: number) =>
      polygon([
        [100 - wide(y, start, growth), y],
        [100 + wide(y, start, growth), y],
        [100 + wide(y + height, start, growth), y + height],
        [100 - wide(y + height, start, growth), y + height],
      ])
    return [
      fill(second, slab(206, 96, 44, 0.75)),
      fill(BLACK, box(64, 132, 72, 74)),
      moving(
        { seconds: 1.9, from: { opacity: 1 }, to: { opacity: 0.88 } },
        fill(main, box(76, 142, 48, 64), slab(206, 96, 24, 0.42)),
      ),
      {
        ...fill(
          BLACK,
          repeat(7, (index) => slab(step(index), 3 + index * 0.7, 44, 0.75)),
        ),
        opacity: 0.55,
      },
      moving(
        {
          seconds: 3.4,
          from: { turn: -3 - random() * 2 },
          to: { turn: 5 },
          around: [100, 200],
        },
        line(BLACK, 7, 'M100 196V292'),
        fill(BLACK, 'M96 252H112L114 280H96L70 292Q60 266 70 242Z'),
      ),
    ]
  },
}
