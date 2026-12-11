import type { Difficulty } from './types.js';

export interface SudokuPuzzleDefinition {
  readonly id: string;
  readonly title: string;
  readonly difficulty: Difficulty;
  readonly puzzle: string;
  readonly solution: string;
}

export interface ClueRange {
  readonly min: number;
  readonly max: number;
}

export const DIFFICULTY_CLUE_RANGES: Readonly<Record<Difficulty, ClueRange>> = {
  easy: { min: 36, max: 45 },
  medium: { min: 28, max: 35 },
  hard: { min: 22, max: 27 },
};

export const STARTER_PUZZLES: readonly SudokuPuzzleDefinition[] = [
  {
    id: 'classic-1',
    title: 'Classic #1',
    difficulty: 'medium',
    puzzle:
      '530070000' +
      '600195000' +
      '098000060' +
      '800060003' +
      '400803001' +
      '700020006' +
      '060000280' +
      '000419005' +
      '000080079',
    solution:
      '534678912' +
      '672195348' +
      '198342567' +
      '859761423' +
      '426853791' +
      '713924856' +
      '961537284' +
      '287419635' +
      '345286179',
  },
  {
    id: 'easy-1',
    title: 'Easy #1',
    difficulty: 'easy',
    puzzle:
      '030049010' +
      '601080009' +
      '974135020' +
      '000008004' +
      '740026000' +
      '105000000' +
      '507802140' +
      '006074952' +
      '020951060',
    solution:
      '238649715' +
      '651287439' +
      '974135628' +
      '362718594' +
      '749526381' +
      '185493276' +
      '597862143' +
      '816374952' +
      '423951867',
  },
  {
    id: 'easy-2',
    title: 'Easy #2',
    difficulty: 'easy',
    puzzle:
      '002306407' +
      '300007008' +
      '560000023' +
      '046280030' +
      '083079204' +
      '000100090' +
      '001000380' +
      '450803000' +
      '230091640',
    solution:
      '892356417' +
      '314927568' +
      '567418923' +
      '946285731' +
      '183679254' +
      '725134896' +
      '671542389' +
      '459863172' +
      '238791645',
  },
  {
    id: 'easy-3',
    title: 'Easy #3',
    difficulty: 'easy',
    puzzle:
      '530001020' +
      '020039408' +
      '000600570' +
      '000300190' +
      '072100806' +
      '381006040' +
      '050000081' +
      '408000000' +
      '190085360',
    solution:
      '534871629' +
      '726539418' +
      '819642573' +
      '645328197' +
      '972154836' +
      '381796245' +
      '253467981' +
      '468913752' +
      '197285364',
  },
  {
    id: 'medium-2',
    title: 'Medium #2',
    difficulty: 'medium',
    puzzle:
      '000003054' +
      '350172098' +
      '070500000' +
      '030060000' +
      '080234160' +
      '006000007' +
      '210080006' +
      '090000240' +
      '500020900',
    solution:
      '162893754' +
      '354172698' +
      '879546312' +
      '931768425' +
      '785234169' +
      '426915837' +
      '213489576' +
      '698357241' +
      '547621983',
  },
  {
    id: 'medium-3',
    title: 'Medium #3',
    difficulty: 'medium',
    puzzle:
      '067130000' +
      '409085010' +
      '005002000' +
      '040070000' +
      '370000080' +
      '000350070' +
      '020640007' +
      '006013900' +
      '000500100',
    solution:
      '267134598' +
      '439785612' +
      '815962743' +
      '548271369' +
      '371496285' +
      '692358471' +
      '123649857' +
      '756813924' +
      '984527136',
  },
  {
    id: 'hard-1',
    title: 'Hard #1',
    difficulty: 'hard',
    puzzle:
      '003500407' +
      '000003150' +
      '705490080' +
      '009078002' +
      '030000000' +
      '006100030' +
      '000200010' +
      '070000000' +
      '002050600',
    solution:
      '683512497' +
      '924783156' +
      '715496283' +
      '149378562' +
      '237965841' +
      '856124739' +
      '468237915' +
      '571649328' +
      '392851674',
  },
  {
    id: 'hard-2',
    title: 'Hard #2',
    difficulty: 'hard',
    puzzle:
      '091000000' +
      '005100008' +
      '780500090' +
      '070000000' +
      '008000043' +
      '000001506' +
      '050080060' +
      '400000030' +
      '002039000',
    solution:
      '691874325' +
      '245193678' +
      '783562194' +
      '576348912' +
      '128956743' +
      '934721586' +
      '359487261' +
      '467215839' +
      '812639457',
  },
  {
    id: 'hard-3',
    title: 'Hard #3',
    difficulty: 'hard',
    puzzle:
      '900000060' +
      '001000208' +
      '000000050' +
      '000080000' +
      '405067020' +
      '070100003' +
      '000304000' +
      '804000000' +
      '020570090',
    solution:
      '987235164' +
      '541796238' +
      '362841759' +
      '219483675' +
      '435967821' +
      '678152943' +
      '796314582' +
      '854629317' +
      '123578496',
  },
];

export const DEFAULT_PUZZLE: SudokuPuzzleDefinition = STARTER_PUZZLES[0]!;

export interface PickPuzzleOptions {
  readonly previousId?: string;
  readonly puzzles?: readonly SudokuPuzzleDefinition[];
  readonly random?: () => number;
}

const lastPickedByLevel: Partial<Record<Difficulty, string>> = {};

/**
 * Returns all puzzles matching the requested difficulty level.
 */
export function getPuzzlesByDifficulty(
  level: Difficulty,
  puzzles: readonly SudokuPuzzleDefinition[] = STARTER_PUZZLES,
): readonly SudokuPuzzleDefinition[] {
  return puzzles.filter((puzzle) => puzzle.difficulty === level);
}

/**
 * Selects a curated puzzle matching `level`, avoiding repeating the immediately
 * previous puzzle when alternatives exist.
 */
export function pickPuzzle(
  level: Difficulty,
  options: PickPuzzleOptions = {},
): SudokuPuzzleDefinition {
  const pool = options.puzzles ?? STARTER_PUZZLES;
  const matching = getPuzzlesByDifficulty(level, pool);

  if (matching.length === 0) {
    throw new Error(`No puzzles available for difficulty "${level}".`);
  }

  const excludeId =
    options.previousId ?? (options.puzzles === undefined ? lastPickedByLevel[level] : undefined);
  const candidates =
    excludeId !== undefined && matching.length > 1
      ? matching.filter((puzzle) => puzzle.id !== excludeId)
      : matching;

  const effectiveCandidates = candidates.length > 0 ? candidates : matching;
  const rng = options.random ?? Math.random;
  const index = Math.min(
    effectiveCandidates.length - 1,
    Math.max(0, Math.floor(rng() * effectiveCandidates.length)),
  );
  const chosen = effectiveCandidates[index]!;

  if (options.puzzles === undefined) {
    lastPickedByLevel[level] = chosen.id;
  }

  return chosen;
}
