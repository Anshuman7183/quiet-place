import {
  box,
  circle,
  dot,
  fill,
  leaf,
  line,
  moving,
  oval,
  repeat,
} from '../shapes'
import type { Drawing } from './style'

const WHITE = '#fffaf0'
const ROSE = '#ee4a63'
const PLUM = '#7a4a86'

/** Somebody wakes up as a beetle and lies on his back in bed. */
export const beetleInBed: Drawing = {
  top: 132,
  draw: ([back, ink, main, second], random) => {
    const leg = (side: 1 | -1, y: number, seconds: number) =>
      moving(
        {
          seconds,
          from: { turn: side * -7 },
          to: { turn: side * 9 },
          around: [100 + side * 24, y],
        },
        line(
          main,
          5,
          `M${100 + side * 22} ${y}l${side * 18} -13l${side * 15} 9l${side * 5} 9`,
        ),
      )
    return [
      fill(ink, 'M36 300V146q0 -14 14 -14H150q14 0 14 14V300Z'),
      fill(WHITE, box(46, 148, 108, 152)),
      line(
        back,
        3,
        'M62 156H138q8 0 8 8V184q0 8 -8 8H62q-8 0 -8 -8V164q0 -8 8 -8Z',
      ),
      moving(
        {
          seconds: 0.9,
          from: { turn: -5 },
          to: { turn: 7 },
          around: [100, 176],
        },
        line(main, 3, 'M94 170Q88 154 74 158M106 170Q112 154 126 158'),
      ),
      leg(-1, 214, 0.7),
      leg(1, 214, 0.9),
      leg(-1, 236, 0.8),
      leg(1, 236, 0.6),
      fill(main, circle(100, 180, 15), oval(100, 230, 29, 46)),
      line(
        back,
        2.6,
        repeat(
          4,
          (index) =>
            `M${78 - index} ${204 + index * 13}Q100 ${212 + index * 13} ${122 + index} ${204 + index * 13}`,
        ),
      ),
      line(WHITE, 4, dot(94, 176), dot(106, 176)),
      moving(
        { seconds: 3, to: { y: 5 } },
        fill(
          second,
          `M36 ${258 + random() * 6}Q70 246 104 258T164 252V312H36Z`,
        ),
      ),
    ]
  },
}

/** A Roman column that burns like a candle. */
export const columnCandle: Drawing = {
  top: 130,
  draw: ([back, , main, second], random) => [
    moving(
      { seconds: 2.4, from: { opacity: 0.16 }, to: { opacity: 0.3 } },
      fill(second, circle(100, 174, 44)),
    ),
    moving(
      {
        seconds: 1.3,
        from: { turn: -3 },
        to: { turn: 4, grow: 0.93 },
        around: [100, 196],
      },
      fill(second, leaf(100, 198, random() * 6 - 3, 58, 18)),
      fill(main, leaf(100, 198, 0, 30, 9)),
    ),
    fill(
      main,
      box(58, 198, 84, 10),
      'M64 208H136L126 222H74Z',
      circle(64, 212, 11),
      circle(136, 212, 11),
      box(74, 226, 52, 74),
      box(66, 288, 68, 12),
    ),
    line(
      back,
      4,
      repeat(4, (index) => `M${82 + index * 12} 236V280`),
      dot(64, 212),
      dot(136, 212),
    ),
  ],
}

/** A prison on an island, and somebody swims away through the moonlight. */
export const islandPrison: Drawing = {
  top: 132,
  draw: ([, ink, main, second], random) => {
    const swimmer = 250 + random() * 18
    const dark = '#07111f'
    return [
      fill(main, circle(62, 174, 34)),
      fill(second, box(0, 226, 200, 74)),
      moving(
        { seconds: 1.7, from: { x: -4 }, to: { x: 5 } },
        line(
          main,
          4,
          'M34 233H92M46 243H78M30 253H88M42 263H98M24 273H74M44 283H92M34 293H70',
        ),
      ),
      fill(
        dark,
        'M90 236L104 214L116 206L118 160h-4v-12h8v5h7v-5h8v5h7v-5h8v12h-4V178h6v-5h7v5h7v-5h7v5h5V166h-4v-11h7v5h6v-5h7v5h8V236Z',
      ),
      line(main, 4, 'M133 172V180'),
      moving(
        { seconds: 1.5, from: { x: 3, y: 1 }, to: { x: -5, y: -3 } },
        fill(dark, circle(60, swimmer, 7)),
        line(
          dark,
          5,
          `M70 ${swimmer + 4}Q80 ${swimmer - 16} 91 ${swimmer + 4}`,
        ),
        line(ink, 2.4, `M46 ${swimmer + 8}H100`),
      ),
    ]
  },
}

/** Somebody pulls the stripes of the wallpaper apart and looks out. */
export const behindWallpaper: Drawing = {
  top: 134,
  draw: ([back, ink, main, second], random) => {
    const sprigs = (x: number, start: number) =>
      repeat(
        5,
        (row) =>
          `M${x} ${start + row * 32}q-9 -2 -8 -13q7 3 8 13q1 -10 8 -13q1 11 -8 13`,
      )
    const start = 160 + Math.round(random() * 12)
    // Each side has one straight stripe and one that a hand pulls away.
    const side = (sign: 1 | -1) => {
      const x = (distance: number) => 100 + sign * distance
      const fingers = repeat(
        4,
        (index) => `M${x(42)} ${188 + index * 9}H${x(58)}`,
      )
      return [
        line(back, 20, `M${x(84)} 130V310`),
        fill(main, sprigs(x(84), start)),
        moving(
          { seconds: 2.8, from: { x: sign * -3 }, to: { x: sign * 3 } },
          line(
            back,
            20,
            `M${x(14)} 126Q${x(12)} 154 ${x(36)} 176T${x(40)} 232Q${x(12)} 262 ${x(14)} 312`,
          ),
          line(back, 16, `M${x(52)} 126V160Q${x(66)} 210 ${x(52)} 256V312`),
          line(second, 8, fingers),
        ),
      ]
    }
    return [
      {
        ...line(main, 1.6, 'M16 0V134M58 0V134M100 0V134M142 0V134M184 0V134'),
        opacity: 0.5,
      },
      fill(ink, box(0, 134, 200, 166)),
      moving(
        { seconds: 2.8, from: { y: 1 }, to: { y: -2 } },
        fill(second, leaf(67, 204, 90, 30, 19), leaf(103, 204, 90, 30, 19)),
        moving(
          { seconds: 1.7, from: { x: -4 }, to: { x: 4 } },
          fill(ink, circle(82, 204, 5.6), circle(118, 204, 5.6)),
        ),
      ),
      ...side(-1),
      ...side(1),
      fill(back, box(0, 130, 200, 8)),
    ]
  },
}

/** London and, upside down in the same river, Paris with its guillotine. */
export const twoCities: Drawing = {
  top: 136,
  draw: ([back, ink, main, second], random) => {
    const slit = (x: number) => `M${x} 254V268`
    return [
      fill(second, box(0, 217, 200, 83)),
      fill(
        ink,
        'M0 211V190h12v-10h6v10h10v-12L36 148L44 178V200h12V186h10v12h6V186h6Q80 164 97 160V142h6V160Q120 164 122 186h6V198h8V184h5v-8h5v8h6V194h8V176L170 144L180 176V192h20V211Z',
      ),
      line(
        back,
        2,
        'M78 187H122M86 194V206M95 194V206M105 194V206M114 194V206',
      ),
      moving(
        { seconds: 3.4, from: { x: -3 }, to: { x: 4 } },
        fill(
          main,
          // Notre-Dame, the guillotine and the two towers of the Conciergerie
          'M-6 217V238H8V230H16V276H36V250L45 242L54 250V276H74V228H86V292H81V298H121V292H116V228H126V252L135 284L144 252V238H156V252L165 284L174 252V232H184V242H206V217Z',
        ),
        fill(second, box(92, 228, 18, 64), circle(45, 233, 6)),
        line(second, 3, slit(22), slit(30), slit(60), slit(68)),
        moving(
          { seconds: 3.4, to: { y: -12 } },
          fill(back, 'M92 288H110V260L92 272Z'),
        ),
      ),
      moving(
        { seconds: 2.2, from: { x: -6 }, to: { x: 8 } },
        line(
          second,
          1.8,
          `M12 214H${44 + random() * 20}M84 214H122M140 214H182`,
        ),
      ),
    ]
  },
}

/** The coats and the boots of four sisters. */
export const fourCoats: Drawing = {
  top: 138,
  draw: ([back, ink, main, second], random) => {
    const coats = [
      { x: 28, end: 256, colour: main, trim: second },
      { x: 77, end: 248, colour: ink, trim: back },
      { x: 125, end: 236, colour: second, trim: ink },
      { x: 171, end: 224, colour: PLUM, trim: WHITE },
    ]
    const boot = (x: number, height: number) =>
      `M${x} ${290 - height}h8v${height - 8}q9 0 10 8h-18Z`
    return [
      fill(ink, box(0, 146, 200, 7)),
      line(ink, 9, ...coats.map(({ x }) => dot(x, 146))),
      ...coats.map(({ x, end, colour, trim }, index) => {
        const middle = 170 + (end - 170) * 0.5
        return moving(
          {
            seconds: 2 + index * 0.3,
            from: { turn: -2 },
            to: { turn: 3 },
            around: [x, 150],
          },
          line(
            colour,
            9,
            `M${x - 9} 170L${x - 16} ${middle + 14}M${x + 9} 170L${x + 16} ${middle + 14}`,
          ),
          fill(
            colour,
            `M${x - 6} 156H${x + 6}L${x + 13} 166L${x + 11} ${middle - 8}L${x + 19} ${end}H${x - 19}L${x - 11} ${middle - 8}L${x - 13} 166Z`,
          ),
          line(
            back,
            1.6,
            `M${x - 11} 178L${x - 12} ${middle}M${x + 11} 178L${x + 12} ${middle}`,
          ),
          fill(trim, `M${x} 168l-9 -10l4 -4h10l4 4Z`),
          line(
            trim,
            3.4,
            repeat(3, (row) => dot(x, 178 + (row * (end - 178)) / 4)),
          ),
        )
      }),
      fill(
        ink,
        ...coats.map(({ x }, index) => {
          const start = x - 18 + random() * 4
          const height = 24 - index * 3
          return boot(start, height) + boot(start + 18, height)
        }),
      ),
    ]
  },
}

/** A king of chess who throws the shadow of a fox. */
export const kingAndFox: Drawing = {
  top: 136,
  draw: ([back, , main, second], random) => [
    moving(
      { seconds: 2.4, from: { turn: -4 }, to: { turn: 6 }, around: [118, 282] },
      fill(
        second,
        'M124 286C84 296 76 262 90 238C92 252 100 254 104 246C112 262 116 272 130 272Z',
      ),
    ),
    fill(
      second,
      'M134 138L148 154L162 139L167 160L194 178Q190 186 170 186Q162 194 166 216L172 286H116Q94 262 108 228Q120 198 134 184Q128 160 134 138Z',
    ),
    moving(
      { seconds: 2.4, from: { opacity: 1 }, to: { opacity: 0.4 } },
      fill(back, leaf(150, 170, 60 + random() * 10, 11, 3)),
    ),
    fill(
      main,
      box(52, 144, 8, 24),
      box(45, 151, 22, 7),
      'M34 178Q56 160 78 178L70 206H42Z',
      box(38, 208, 36, 7),
      'M46 218H66Q66 246 78 264H34Q46 246 46 218Z',
      'M30 266H82V274H90V288H22V274H30Z',
    ),
  ],
}

/** The house of gingerbread, and white pebbles that show the way. */
export const gingerbreadHouse: Drawing = {
  top: 132,
  draw: ([back, ink, main, second], random) => {
    const fir = (x: number, y: number, size: number) =>
      repeat(4, (index) => {
        const half = size * (0.45 + index * 0.18)
        const top = y + index * size * 0.62
        return `M${x} ${top}l${half} ${size}h${-2 * half}Z`
      })
    // Some editions have a full moon, some a crescent, and some none.
    const phase = random()
    const moon =
      phase < 0.35
        ? []
        : [
            fill(ink, circle(68, 150, 11)),
            ...(phase < 0.7 ? [fill(back, circle(73, 147, 10))] : []),
          ]
    return [
      moving(
        {
          seconds: 3,
          from: { turn: -1.5 },
          to: { turn: 2 },
          around: [30, 300],
        },
        fill(second, fir(28, 140, 46)),
      ),
      moving(
        {
          seconds: 3.6,
          from: { turn: 1.5 },
          to: { turn: -2 },
          around: [172, 300],
        },
        fill(second, fir(174, 134, 48)),
      ),
      fill(second, 'M0 300V278Q100 256 200 278V300Z'),
      ...moon,
      fill(ROSE, box(122, 168, 11, 30)),
      line(ink, 4, 'M122 176l11 -6M122 188l11 -6'),
      fill(main, box(64, 214, 72, 62), 'M52 222L100 162L148 222Z'),
      line(ink, 9, 'M52 222L100 164L148 222'),
      fill(
        ink,
        repeat(6, (index) => circle(60 + index * 16, 224, 6)),
      ),
      line(ROSE, 7, dot(100, 188), dot(86, 206), dot(114, 206)),
      moving(
        { seconds: 1.6, from: { opacity: 1 }, to: { opacity: 0.6 } },
        fill('#ffd45e', circle(80, 244, 8), circle(120, 244, 8)),
      ),
      fill(second, 'M90 276V256q0 -10 10 -10t10 10V276Z'),
      line(
        ink,
        5,
        repeat(5, (index) =>
          dot(100 + (index % 2 ? 9 : -7) + random() * 5, 279 + index * 4.6),
        ),
      ),
    ]
  },
}
