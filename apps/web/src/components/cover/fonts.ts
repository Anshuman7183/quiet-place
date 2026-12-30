import type { CoverFont } from '@quiet-place/shared'
import {
  Abril_Fatface,
  Alfa_Slab_One,
  Almendra,
  Baloo_2,
  Bangers,
  Bodoni_Moda,
  Cinzel,
  Cormorant_Infant,
  DM_Serif_Display,
  Grenze_Gotisch,
  Josefin_Sans,
  Limelight,
  Marcellus,
  Michroma,
  Noto_Naskh_Arabic,
  Noto_Serif,
  Noto_Serif_Devanagari,
  Noto_Serif_Hebrew,
  Noto_Serif_Kannada,
  Noto_Serif_Malayalam,
  Noto_Serif_Tamil,
  Noto_Serif_Telugu,
  Noto_Serif_Thai,
  Oswald,
  Playfair_Display,
  Rozha_One,
} from 'next/font/google'
import styles from './cover.module.css'

// Only covers import this file, so other pages don't know these fonts. Nothing is
// preloaded: the browser gets a font when a cover on the page uses it, and only
// the part with the letters it needs. Next.js reads these calls while it builds,
// so each one must be written out.
const abril = Abril_Fatface({ weight: '400', preload: false })
const alfa = Alfa_Slab_One({ weight: '400', preload: false })
const almendra = Almendra({ weight: '700', preload: false })
const baloo = Baloo_2({ weight: '800', preload: false })
const bangers = Bangers({ weight: '400', preload: false })
const bodoni = Bodoni_Moda({ weight: '700', preload: false })
const cinzel = Cinzel({ weight: '600', preload: false })
const cormorant = Cormorant_Infant({
  weight: '600',
  style: 'italic',
  preload: false,
})
const dmSerif = DM_Serif_Display({ weight: '400', preload: false })
const grenze = Grenze_Gotisch({ weight: '700', preload: false })
const josefin = Josefin_Sans({ weight: '700', preload: false })
const limelight = Limelight({ weight: '400', preload: false })
const marcellus = Marcellus({ weight: '400', preload: false })
const michroma = Michroma({ weight: '400', preload: false })
const notoSerif = Noto_Serif({ weight: '600', preload: false })
const oswald = Oswald({ weight: '600', preload: false })
const playfair = Playfair_Display({
  weight: '700',
  style: 'italic',
  preload: false,
})
const rozha = Rozha_One({ weight: '400', preload: false })

const tamil = Noto_Serif_Tamil({ weight: '700', preload: false })
const telugu = Noto_Serif_Telugu({ weight: '700', preload: false })
const kannada = Noto_Serif_Kannada({ weight: '700', preload: false })
const malayalam = Noto_Serif_Malayalam({ weight: '700', preload: false })
const devanagari = Noto_Serif_Devanagari({ weight: '700', preload: false })
const arabic = Noto_Naskh_Arabic({ weight: '700', preload: false })
const hebrew = Noto_Serif_Hebrew({ weight: '700', preload: false })
const thai = Noto_Serif_Thai({ weight: '700', preload: false })

/** The class that sets the font of a title, with its weight and style. */
export const FONT_CLASSES: Record<CoverFont, string | undefined> = {
  abril: abril.className,
  alfa: alfa.className,
  almendra: almendra.className,
  baloo: baloo.className,
  bangers: bangers.className,
  bodoni: bodoni.className,
  cinzel: cinzel.className,
  cormorant: cormorant.className,
  dmSerif: dmSerif.className,
  grenze: grenze.className,
  josefin: josefin.className,
  limelight: limelight.className,
  marcellus: marcellus.className,
  michroma: michroma.className,
  notoSerif: notoSerif.className,
  oswald: oswald.className,
  playfair: playfair.className,
  rozha: rozha.className,
  // The two fonts of the whole site.
  instrument: styles.instrument,
  literata: styles.literata,

  tamil: tamil.className,
  telugu: telugu.className,
  kannada: kannada.className,
  malayalam: malayalam.className,
  devanagari: devanagari.className,
  arabic: arabic.className,
  hebrew: hebrew.className,
  thai: thai.className,
  // A font with all Chinese letters is too big for the web. Every system has one.
  chinese: styles.chinese,
}
