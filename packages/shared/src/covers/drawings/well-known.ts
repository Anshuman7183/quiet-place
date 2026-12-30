import type { Style } from './style'
import {
  askingPipe,
  balcony,
  batAndCoffin,
  rabbitWatch,
  sewnLightning,
  stairsToDoor,
  twoProfiles,
  whaleTail,
} from './well-known-1'
import {
  beetleInBed,
  behindWallpaper,
  columnCandle,
  fourCoats,
  gingerbreadHouse,
  islandPrison,
  kingAndFox,
  twoCities,
} from './well-known-2'
import {
  cabinAtPond,
  clawAndShip,
  clockSpiral,
  lampBoat,
  skullIsland,
  sunBehindVeil,
  threeLegs,
  windowInItaly,
} from './well-known-3'

export type WellKnown = {
  book: string // only for people who read this file
  ids: readonly number[] // every edition in the catalogue
  look: Style
}

/** Books that have a drawing of their own. */
export const WELL_KNOWN: readonly WellKnown[] = [
  {
    book: 'Pride and Prejudice',
    ids: [1342, 42671],
    look: {
      font: 'bodoni',
      size: 15.5,
      colours: [
        ['#f7cfc8', '#5b1230', '#cf3a58', '#f7cfc8'],
        ['#5c1a38', '#ffe6df', '#f08a94', '#5c1a38'],
      ],
      drawings: [twoProfiles],
      shuffle: 2,
    },
  },
  {
    book: 'Frankenstein',
    ids: [84, 41445, 42324, 62404, 62405, 62406],
    look: {
      font: 'grenze',
      size: 20,
      colours: [
        ['#1d4644', '#f0f6e2', '#e8f04e', '#3d706b'],
        ['#3c2c66', '#f5ecff', '#ffd84a', '#62509a'],
      ],
      drawings: [sewnLightning],
      shuffle: 3,
    },
  },
  {
    book: 'Moby Dick',
    ids: [2701, 15, 2489],
    look: {
      font: 'alfa',
      size: 18,
      colours: [
        ['#bfe3e0', '#0d2b3e', '#ef6a4c', '#1f8096'],
        ['#f4b63f', '#0d2b3e', '#fff0c4', '#0f6577'],
      ],
      drawings: [whaleTail],
      shuffle: 2,
    },
  },
  {
    book: "Alice's Adventures in Wonderland",
    ids: [11, 19033, 928, 28885, 28371, 55456, 1008811130],
    look: {
      font: 'baloo',
      size: 15,
      colours: [
        ['#c92a74', '#ffffff', '#ffd23f', '#3a1454'],
        ['#1d62bd', '#ffffff', '#ffd23f', '#b3204c'],
      ],
      drawings: [rabbitWatch],
      shuffle: 1,
    },
  },
  {
    book: 'The Adventures of Sherlock Holmes',
    ids: [1661, 48320, 1001518128],
    look: {
      font: 'abril',
      size: 15.5,
      colours: [
        ['#e5ab2d', '#1d1410', '#fff6dc', '#8a4b16'],
        ['#2f5d4a', '#fff6dc', '#e9dcb4', '#c98a2e'],
      ],
      drawings: [askingPipe],
      shuffle: 5,
    },
  },
  {
    book: 'Romeo and Juliet',
    ids: [1513, 1112, 1777, 2261, 47960, 15643, 49880, 6996, 7232],
    look: {
      font: 'limelight',
      size: 15,
      colours: [
        ['#4a2a8a', '#fff1e6', '#ffc95c', '#211046'],
        ['#1f6a80', '#fff6e6', '#ffc95c', '#0b2c3b'],
      ],
      drawings: [balcony],
    },
  },
  {
    book: 'Dracula',
    ids: [345, 45839],
    look: {
      font: 'bodoni',
      size: 17,
      capitals: true,
      colours: [
        ['#9a1426', '#fff0e0', '#f4e4c8', '#5f0a18'],
        ['#e6dcc6', '#1d0f12', '#c4202f', '#a89c84'],
      ],
      drawings: [batAndCoffin],
      shuffle: 7,
    },
  },
  {
    book: 'Crime and Punishment',
    ids: [2554, 45263],
    look: {
      font: 'oswald',
      size: 16,
      capitals: true,
      colours: [
        ['#d8d0b8', '#1b1a17', '#f6bb25', '#6f7a78'],
        ['#33474f', '#f6ecd4', '#f7b52c', '#5b7580'],
      ],
      drawings: [stairsToDoor],
    },
  },
  {
    book: 'Metamorphosis',
    ids: [5200, 22367],
    look: {
      font: 'josefin',
      size: 14,
      colours: [
        ['#9cc466', '#23210f', '#4a2413', '#d8542c'],
        ['#f0a07c', '#2b1626', '#3b2140', '#2f7f86'],
      ],
      drawings: [beetleInBed],
    },
  },
  {
    book: 'Meditations',
    ids: [2680, 15877, 55317, 6920, 1001317164, 1001317207, 1024967727],
    look: {
      font: 'cinzel',
      size: 13,
      colours: [
        ['#b04c29', '#fff3e0', '#fbe9cd', '#ffb52e'],
        ['#dbe4d8', '#20312c', '#3f6b5e', '#e5792b'],
      ],
      drawings: [columnCandle],
      shuffle: 15,
    },
  },
  {
    book: 'The Count of Monte Cristo',
    ids: [1184, 17989, 17990, 17991, 17992, 45448, 65391],
    look: {
      font: 'dmSerif',
      size: 16,
      colours: [
        ['#133560', '#f5efdc', '#ffdc8c', '#235c94'],
        ['#0c5b57', '#f2f6e4', '#ffe09a', '#1a8780'],
      ],
      drawings: [islandPrison],
      shuffle: 5,
    },
  },
  {
    book: 'The Yellow Wallpaper',
    ids: [1952],
    look: {
      font: 'playfair',
      size: 16,
      colours: [['#f4c92f', '#3a2408', '#c98a14', '#fff6dc']],
      drawings: [behindWallpaper],
    },
  },
  {
    book: 'A Tale of Two Cities',
    ids: [98],
    look: {
      font: 'rozha',
      size: 16,
      colours: [['#d5dde8', '#16243f', '#ee5a42', '#2a4570']],
      drawings: [twoCities],
    },
  },
  {
    book: 'Little Women',
    ids: [37106, 514],
    look: {
      font: 'literata',
      size: 18,
      colours: [
        ['#a4dac5', '#1e2f4d', '#d8404a', '#f0b23a'],
        ['#a92f4d', '#fff1e2', '#f2b84a', '#7fc1c0'],
      ],
      drawings: [fourCoats],
    },
  },
  {
    book: 'The Prince',
    ids: [1232, 57037, 1039296110],
    look: {
      font: 'abril',
      size: 18,
      colours: [
        ['#f09a38', '#2a1230', '#fff5e0', '#b5451a'],
        ['#33489c', '#fff3dc', '#ffd27a', '#18245a'],
      ],
      drawings: [kingAndFox],
      shuffle: 5,
    },
  },
  {
    book: "Grimms' Fairy Tales",
    ids: [
      2591, 11027, 19068, 52521, 5314, 40088, 60706, 77905, 1000045361,
      1000045426, 1000412208, 1015052911, 1015227618, 1024960913,
    ],
    look: {
      font: 'almendra',
      size: 18,
      colours: [
        ['#1c5a3c', '#fbf3dd', '#cf7a3e', '#0c3321'],
        ['#4b2a72', '#fbf0e6', '#d9854a', '#28123f'],
      ],
      drawings: [gingerbreadHouse],
      shuffle: 8,
    },
  },
  {
    book: 'Beowulf',
    ids: [
      16328, 981, 20431, 50742, 1003021747, 1015479112, 1015822759, 1015823903,
      1016087013, 1016087172, 1016466444, 1016733763, 1016874012, 1019805534,
    ],
    look: {
      font: 'grenze',
      size: 23,
      colours: [
        ['#3f6880', '#f8f2df', '#ee6238', '#13242f'],
        ['#dccb9f', '#2a1a12', '#c23a1f', '#2d504a'],
      ],
      drawings: [clawAndShip],
      shuffle: 4,
    },
  },
  {
    book: 'Walden',
    ids: [205, 1000055649],
    look: {
      font: 'marcellus',
      size: 20,
      colours: [
        ['#e6edc0', '#1c3a2a', '#ec8234', '#4f8a5b'],
        ['#f8d0b4', '#2b2a4a', '#e0503a', '#6178a8'],
      ],
      drawings: [cabinAtPond],
      shuffle: 5,
    },
  },
  {
    book: 'The Souls of Black Folk',
    ids: [408],
    look: {
      font: 'rozha',
      size: 15,
      colours: [['#432318', '#fdf0d8', '#f7a823', '#8a4524']],
      drawings: [sunBehindVeil],
    },
  },
  {
    book: 'The Time Machine',
    ids: [35],
    look: {
      font: 'michroma',
      size: 12,
      colours: [['#3a2bbd', '#fff3d6', '#ffb73a', '#7c6cf2']],
      drawings: [clockSpiral],
    },
  },
  {
    book: 'A Room with a View',
    ids: [2641],
    look: {
      font: 'playfair',
      size: 17,
      colours: [['#f6a98d', '#45201c', '#cc4a2c', '#1f7a72']],
      drawings: [windowInItaly],
    },
  },
  {
    book: 'Treasure Island',
    ids: [120, 27780, 49424, 76225],
    look: {
      font: 'bangers',
      size: 20,
      colours: [
        ['#25aaa1', '#0b2326', '#f8e2a8', '#14594d'],
        ['#175079', '#fff3d6', '#f5d384', '#12865f'],
      ],
      drawings: [skullIsland],
    },
  },
  {
    book: 'Gitanjali',
    ids: [7164, 65541, 1000308896],
    look: {
      font: 'cormorant',
      size: 21,
      colours: [
        ['#cfb8ea', '#33184f', '#f58322', '#7d5bb0'],
        ['#14364d', '#fdf0d8', '#ffa63d', '#2c6480'],
      ],
      drawings: [lampBoat],
    },
  },
  {
    book: 'The War of the Worlds',
    ids: [36, 60656],
    look: {
      font: 'oswald',
      size: 17,
      capitals: true,
      colours: [
        ['#e65336', '#1d0d0c', '#ffe88f', '#a82f1a'],
        ['#17464a', '#e9fbe6', '#a8f56a', '#0b2629'],
      ],
      drawings: [threeLegs],
      shuffle: 7,
    },
  },
]
