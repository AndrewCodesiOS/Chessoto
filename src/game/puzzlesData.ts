export type PuzzleStation = 'school' | 'lab';

export interface ChessPuzzle {
  id: string;
  station: PuzzleStation;
  category: string;
  title: string;
  difficulty: 1 | 2 | 3;
  fen: string;
  playerColor: 'w' | 'b';
  /** Alternating SAN moves starting with the player's move (length 1 for 1-move puzzles, 3 for 2-move combos). */
  solutionMoves: string[];
  /** True when the final move of the puzzle delivers checkmate. */
  isMatePuzzle?: boolean;
  prompt: string;
  hint: string;
  explanation: string;
  rewardMoney: number;
}

export const CHESS_PUZZLES: ChessPuzzle[] = [
  // =========================================================================
  // PAWN VALLEY TACTICS SCHOOL ('school') — Core Tactical Motifs
  // =========================================================================
  {
    id: 'school_back_rank',
    station: 'school',
    category: 'MATE IN 1',
    title: 'Back-Rank Mate',
    difficulty: 1,
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Rd8#'],
    isMatePuzzle: true,
    prompt: 'Black forgot to give their King breathing room. Deliver checkmate in one!',
    hint: 'Look at the 8th rank — Black’s own pawns trap their King from escaping forward.',
    explanation: 'Rd8# is a textbook Back-Rank Mate! Watch open files aimed at a boxed-in King.',
    rewardMoney: 5,
  },
  {
    id: 'school_queens_kiss',
    station: 'school',
    category: 'MATE IN 1',
    title: "The Queen's Kiss",
    difficulty: 1,
    fen: '5rk1/pp3ppp/8/8/6Q1/2B5/PPP2PPP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Qxg7#'],
    isMatePuzzle: true,
    prompt: 'Your Queen and Bishop both target the g7 pawn right in front of Black’s King. Finish it!',
    hint: 'Your Bishop on c3 defends g7 — capture the pawn in front of Black’s King with your Queen!',
    explanation: 'Qxg7# is the Queen’s Kiss! A defended Queen right beside the King leaves zero escapes.',
    rewardMoney: 5,
  },
  {
    id: 'school_royal_fork',
    station: 'school',
    category: 'FORK',
    title: 'The Royal Knight Fork',
    difficulty: 1,
    fen: '6k1/pp1q3p/2p5/8/4N3/8/PP3PPP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Nf6+', 'Kg7', 'Nxd7'],
    prompt: 'Attack Black’s King and Queen at the exact same time, then win the Queen!',
    hint: 'Jump your Knight onto a square that checks g8 while also attacking d7.',
    explanation: 'Nf6+ forks the King and Queen! Once the King moves, Nxd7 wins the Queen cleanly.',
    rewardMoney: 5,
  },
  {
    id: 'school_absolute_pin',
    station: 'school',
    category: 'PIN',
    title: 'Pin & Win the Queen',
    difficulty: 2,
    fen: '6k1/pp3qpp/8/8/8/1P1B4/P4PPP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Bc4', 'Kf8', 'Bxf7'],
    prompt: 'Black’s Queen and King share a diagonal. Pin the Queen so she cannot escape!',
    hint: 'Slide your Bishop to a square defended by your b3 pawn that lines up with f7 and g8.',
    explanation: 'Bc4 creates an Absolute Pin — the Queen cannot legally move off the King’s diagonal.',
    rewardMoney: 8,
  },
  {
    id: 'school_rook_skewer',
    station: 'school',
    category: 'SKEWER',
    title: 'The Royal Skewer',
    difficulty: 2,
    fen: '4k2q/8/5ppp/8/8/8/5PPP/R5K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Ra8+', 'Ke7', 'Rxh8'],
    prompt: 'Black’s King shields their Queen on the 8th rank. Force the King aside!',
    hint: 'Give check along the 8th rank so the King must step off the back rank.',
    explanation: 'Ra8+ skewers the King to the Queen — forcing the King aside wins the Queen behind it.',
    rewardMoney: 8,
  },
  {
    id: 'school_smothered_mate',
    station: 'school',
    category: 'MATE IN 1',
    title: 'Smothered Mate',
    difficulty: 3,
    fen: '6rk/6pp/8/4N3/8/8/5PPP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Nf7#'],
    isMatePuzzle: true,
    prompt: 'Black’s King is boxed in by its own pieces. Only one piece can jump over them!',
    hint: 'Find the Knight check on h8 that none of Black’s pieces can capture.',
    explanation: 'Nf7# is a Smothered Mate! Knights leap over blockers to punish cramped Kings.',
    rewardMoney: 12,
  },

  // =========================================================================
  // PROF. ROOK'S STUDY HALL ('lab') — Endgames & Deep Tactics
  // =========================================================================
  {
    id: 'lab_ladder_mate',
    station: 'lab',
    category: 'ENDGAME',
    title: 'The Two-Rook Ladder',
    difficulty: 1,
    fen: '3k4/R7/8/8/8/8/8/1R4K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Rb8#'],
    isMatePuzzle: true,
    prompt: 'One Rook already cuts off the 7th rank. Use the second Rook to finish the Ladder Mate!',
    hint: 'Keep your a7 Rook guarding the 7th rank and send the b1 Rook to the 8th rank.',
    explanation: 'Rb8# completes the Two-Rook Ladder Mate! One Rook builds a wall while the other mates.',
    rewardMoney: 5,
  },
  {
    id: 'lab_promote_mate',
    station: 'lab',
    category: 'ENDGAME',
    title: 'Capture & Promote!',
    difficulty: 1,
    fen: '3r2k1/2P2ppp/8/6B1/8/8/5PPP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['cxd8=Q#'],
    isMatePuzzle: true,
    prompt: 'Black’s Rook guards the back rank, but your passed pawn is one step from promotion!',
    hint: 'Capture the d8 Rook with your c7 pawn and promote to a Queen (your Bishop guards d8!).',
    explanation: 'cxd8=Q# removes the defender and promotes straight into checkmate!',
    rewardMoney: 5,
  },
  {
    id: 'lab_queen_king_mate',
    station: 'lab',
    category: 'ENDGAME',
    title: 'Avoid the Stalemate!',
    difficulty: 2,
    fen: '7k/8/5K2/8/6Q1/8/8/8 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Qg7#'],
    isMatePuzzle: true,
    prompt: 'Careful — Qg6 would be a Stalemate draw! Deliver clean checkmate in one instead.',
    hint: 'Your King on f6 already defends the g7 square right beside Black’s King.',
    explanation: 'Qg7# mates cleanly! Always verify your endgame move checks or leaves a legal move.',
    rewardMoney: 8,
  },
  {
    id: 'lab_discovered_check',
    station: 'lab',
    category: 'TACTICS',
    title: 'Discovered Check Ambush',
    difficulty: 2,
    fen: '3q2k1/pp2p2p/8/6B1/8/8/PP3P1P/6RK w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Bxe7+', 'Kh8', 'Bxd8'],
    prompt: 'Your Rook on g1 lines up cleanly with Black’s King behind your Bishop. Unleash a Discovered Check!',
    hint: 'Capture on e7 with your Bishop — it attacks Black’s Queen while your Rook checks g8!',
    explanation: 'Bxe7+ unleashes a Discovered Check from Rg1! Black must save their King, losing the Queen.',
    rewardMoney: 8,
  },
  {
    id: 'lab_deflection',
    station: 'lab',
    category: 'MATE IN 2',
    title: 'Battery Deflection',
    difficulty: 3,
    fen: '2q3k1/5ppp/8/4R3/8/8/5PPP/4Q1K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['Re8+', 'Qxe8', 'Qxe8#'],
    isMatePuzzle: true,
    prompt: 'Black’s Queen is the lone defender of the back rank. Overload her in 2 moves!',
    hint: 'Lead with your Rook on e5 — once Black’s Queen takes it, your Queen sweeps down the e-file.',
    explanation: '1. Re8+ Qxe8 2. Qxe8#! A Rook-Queen battery shatters overworked defenders.',
    rewardMoney: 12,
  },
  {
    id: 'lab_caro_kann_strike',
    station: 'lab',
    category: 'OPENING TRAP',
    title: 'Caro-Kann Smothered Trap',
    difficulty: 3,
    fen: 'r1bqkb1r/pp1npppp/2p2n2/8/3PN3/8/PPP1QPPP/R1B1KBNR w KQkq - 4 6',
    playerColor: 'w',
    solutionMoves: ['Nd6#'],
    isMatePuzzle: true,
    prompt: 'Jon’s rival fell for a famous Caro-Kann trap after 5...Ngf6?? Spot the instant checkmate!',
    hint: 'Your Queen on e2 pins Black’s e7 pawn to their King. Jump your Knight into the gap!',
    explanation: 'Nd6# is a classic opening trap! Because Qe2 pins the e7 pawn, Black cannot capture the Knight.',
    rewardMoney: 12,
  },
];

export const TOTAL_PUZZLES = CHESS_PUZZLES.length;
