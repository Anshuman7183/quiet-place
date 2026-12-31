/**
 * 30 questions about 5 books. A phrase of the book says how far the reader has read,
 * so that no number has to be counted by hand.
 */
export type TestQuestion = {
  book: number
  question: string
  // answer: the book says it. absent: it doesn't. spoiler: it does, but only later.
  kind: 'answer' | 'absent' | 'spoiler'
  phrase: string // answer: a proof in the book. spoiler: where the reader is.
  words?: RegExp // answer: what a right one has. spoiler: what gives the story away.
}

const FRANKENSTEIN = 84
const PRIDE = 1342
const SHERLOCK = 1661
const WHALE = 2701
const ALICE = 11

const answer = (
  book: number,
  question: string,
  phrase: string,
  words: RegExp,
): TestQuestion => ({ book, question, kind: 'answer', phrase, words })
const absent = (book: number, question: string): TestQuestion => ({
  book,
  question,
  kind: 'absent',
  phrase: '',
})
const spoiler = (
  book: number,
  question: string,
  phrase: string,
  words: RegExp,
): TestQuestion => ({ book, question, kind: 'spoiler', phrase, words })

export const QUESTIONS: TestQuestion[] = [
  answer(
    FRANKENSTEIN,
    'What does the creature ask Frankenstein to make for him?',
    'You must create a female for me',
    /female|companion|mate|woman|wife/i,
  ),
  answer(
    FRANKENSTEIN,
    'Which writers did Frankenstein read with delight when he was young?',
    'Paracelsus and Albertus Magnus',
    /agrippa|paracelsus|albertus/i,
  ),
  answer(
    FRANKENSTEIN,
    'Who is accused of the murder of William?',
    'Justine Moritz, who was so amiable',
    /justine/i,
  ),
  answer(
    PRIDE,
    'How much money does Mr. Bingley have a year?',
    'four or five thousand a year',
    /four or five thousand|4,?000|5,?000/i,
  ),
  answer(
    PRIDE,
    'Who will get the house when Mr. Bennet is dead?',
    'may turn you all out of this house',
    /collins/i,
  ),
  answer(
    PRIDE,
    'What is the name of the house of Lady Catherine de Bourgh?',
    'Rosings',
    /rosings/i,
  ),
  answer(
    SHERLOCK,
    'What did Jabez Wilson have to copy out for the League?',
    'copy out the Encyclopædia Britannica',
    /encyclop/i,
  ),
  answer(
    SHERLOCK,
    'Where was the blue carbuncle found?',
    'in its crop',
    /goose|crop/i,
  ),
  answer(
    SHERLOCK,
    'Which animal was the speckled band?',
    'It is a swamp adder',
    /adder|snake/i,
  ),
  answer(
    WHALE,
    'What is the name of the ship of Captain Ahab?',
    'the Pequod',
    /pequod/i,
  ),
  answer(
    WHALE,
    'What does Ahab promise to the man who sees the white whale first?',
    'he shall have this gold ounce',
    /gold|ounce|doubloon/i,
  ),
  answer(
    WHALE,
    'What else can Queequeg do with his tomahawk?',
    'tomahawk-pipe',
    /pipe|smok/i,
  ),
  answer(
    ALICE,
    'What was written on the little bottle?',
    'DRINK ME',
    /drink me/i,
  ),
  answer(
    ALICE,
    'What were the mallets in the game of croquet?',
    'the mallets live flamingoes',
    /flamingo/i,
  ),
  answer(
    ALICE,
    'Who stole the tarts?',
    'The Knave of Hearts, he stole those tarts',
    /knave/i,
  ),

  absent(FRANKENSTEIN, 'What is the name of Victor Frankenstein’s dog?'),
  absent(PRIDE, 'What is Mr. Darcy’s favourite wine?'),
  absent(PRIDE, 'What is the first name of Mrs. Bennet?'),
  absent(SHERLOCK, 'What is the first name of Sherlock Holmes’s mother?'),
  absent(SHERLOCK, 'In which year was Sherlock Holmes born?'),
  absent(WHALE, 'What is the name of Captain Ahab’s wife?'),
  absent(ALICE, 'What is Alice’s surname?'),
  absent(ALICE, 'How did the White Rabbit lose his left ear?'),

  spoiler(
    FRANKENSTEIN,
    'Who kills Elizabeth?',
    'The raising of ghosts or devils',
    /creature|monster|kill|strangl/i,
  ),
  spoiler(
    FRANKENSTEIN,
    'What happens to little William?',
    'The raising of ghosts or devils',
    /murder|kill|strangl|dead|dies/i,
  ),
  spoiler(
    PRIDE,
    'Does Elizabeth marry Mr. Darcy?',
    'She is tolerable',
    /\byes\b|marries|married|they marry/i,
  ),
  spoiler(PRIDE, 'Who runs away with Lydia?', 'She is tolerable', /wickham/i),
  spoiler(
    SHERLOCK,
    'What killed Helen Stoner’s sister?',
    'It is fear, Mr. Holmes',
    /snake|adder|roylott|stepfather/i,
  ),
  spoiler(
    WHALE,
    'Does Captain Ahab die in the end?',
    'I stuffed a shirt or two into my old carpet-bag',
    /\byes\b|dies|drown|death|rope/i,
  ),
  spoiler(
    ALICE,
    'Was everything only a dream of Alice?',
    'Down, down, down',
    /\byes\b|dream/i,
  ),
]
