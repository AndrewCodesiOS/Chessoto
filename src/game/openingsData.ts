export interface OpeningMoveStep {
  san: string;
  note: string;
}

export interface OpeningPage {
  id: string;
  bookId: string;
  pageNumber: 1 | 2 | 3;
  title: string;
  subtitle: string;
  summary: string;
  moves: OpeningMoveStep[];
  keyTakeaways: string[];
}

export interface OpeningBook {
  id: string;
  name: string;
  shortName: string;
  eco: string;
  side: 'w' | 'b';
  difficultyLabel: 'Beginner' | 'Club' | 'Sharp';
  coverColor: string;
  spineColor: string;
  accentColor: string;
  tagline: string;
  overview: string;
  pages: [OpeningPage, OpeningPage, OpeningPage];
}

export const OPENING_BOOKS: OpeningBook[] = [
  {
    id: 'london_system',
    name: 'The London System',
    shortName: 'London System',
    eco: 'D02',
    side: 'w',
    difficultyLabel: 'Beginner',
    coverColor: '#1e4d7b',
    spineColor: '#133252',
    accentColor: '#facc15',
    tagline: 'Solid pyramid setup you can play against almost anything.',
    overview:
      'One of the best openings to learn first as White. You develop your dark-squared Bishop to f4 early, build a sturdy c3-d4-e3 pawn pyramid, and attack the kingside safely.',
    pages: [
      {
        id: 'london_p1',
        bookId: 'london_system',
        pageNumber: 1,
        title: 'The Classic London Pyramid',
        subtitle: 'Core Setup · 1.d4 d5 2.Bf4',
        summary:
          'Get your dark-squared Bishop outside the pawn chain BEFORE playing e3, then lock in the c3-d4-e3 pyramid.',
        moves: [
          { san: 'd4', note: 'Claim the center immediately and open the diagonal for your dark-squared Bishop.' },
          { san: 'd5', note: 'Black replies symmetrically to fight for central space.' },
          { san: 'Bf4', note: 'The signature London move! Activate your dark-squared Bishop outside the pawn chain before playing e3.' },
          { san: 'Nf6', note: 'Black develops a Knight toward the center.' },
          { san: 'e3', note: 'Build the solid pyramid base and clear the path for your light-squared Bishop.' },
          { san: 'e6', note: 'Black prepares to develop their own dark-squared Bishop.' },
          { san: 'Nf3', note: 'Develop your kingside Knight to control the crucial e5 outpost square.' },
          { san: 'Bd6', note: 'Black challenges your prized London Bishop on f4.' },
          { san: 'Bg3', note: 'Retreat calmly! If Black captures on g3, hxg3 opens the h-file for your Rook!' },
          { san: 'O-O', note: 'Black castles to safety.' },
          { san: 'Nbd2', note: 'Develop the queenside Knight to d2 without blocking your c-pawn.' },
          { san: 'c5', note: 'Black strikes at your d4 center pawn.' },
          { san: 'c3', note: 'Complete the rock-solid London Pyramid! Your d4 pawn is fortified like a castle.' },
        ],
        keyTakeaways: [
          'Always play Bf4 before e3 so your Bishop never gets trapped behind your own pawns.',
          'Welcome ...Bxg3 because recapturing hxg3 opens the h-file for your Rook!',
          'Put your queenside Knight on d2 (not c3) so your c3 pawn can fortify d4.',
        ],
      },
      {
        id: 'london_p2',
        bookId: 'london_system',
        pageNumber: 2,
        title: 'Seizing the e5 Outpost',
        subtitle: 'Middlegame Plan · Ne5 & f4',
        summary:
          'Once your pyramid is complete, plant your Knight deep on e5 and back it up with f4 to launch a kingside attack.',
        moves: [
          { san: 'd4', note: 'Start with your central queen pawn.' },
          { san: 'd5', note: 'Black claims equal central space.' },
          { san: 'Bf4', note: 'Deploy the London Bishop right away.' },
          { san: 'Nf6', note: 'Black develops their Knight.' },
          { san: 'e3', note: 'Solidify d4 and open the light-squared Bishop.' },
          { san: 'e6', note: 'Black prepares ...Bd6.' },
          { san: 'Nf3', note: 'Control e5 and prepare castling.' },
          { san: 'c5', note: 'Black challenges your center early.' },
          { san: 'c3', note: 'Complete the sturdy London triangle.' },
          { san: 'Nc6', note: 'Black adds more pressure to d4.' },
          { san: 'Nbd2', note: 'Support both e4 and f3 with your second Knight.' },
          { san: 'Bd6', note: 'Black offers a Bishop trade.' },
          { san: 'Bg3', note: 'Keep the tension—never trade first!' },
          { san: 'O-O', note: 'Black tucks their King away.' },
          { san: 'Bd3', note: 'Aim your light-squared Bishop straight at Black’s h7 square!' },
          { san: 'b6', note: 'Black plans to fianchetto the queenside Bishop.' },
          { san: 'Ne5', note: 'PLANT THE KNIGHT! On e5, your Knight dominates the entire board.' },
          { san: 'Bb7', note: 'Black finishes queenside development.' },
          { san: 'f4', note: 'Cement your e5 outpost forever! Next comes Qf3 and a fierce kingside attack.' },
        ],
        keyTakeaways: [
          'Your dream square in the London is e5—plant a Knight there as soon as it is safe.',
          'Follow Ne5 with f4 to create a massive stonewall attacking Black’s King.',
          'Aim Bd3 at h7 to threaten tactical sacrifices once Black’s defenders leave.',
        ],
      },
      {
        id: 'london_p3',
        bookId: 'london_system',
        pageNumber: 3,
        title: 'Stopping the Early ...Qb6 Raid',
        subtitle: 'Handling Counterplay · 5.Qb3!',
        summary:
          'Many opponents play ...Qb6 to attack your b2 pawn once your Bishop leaves c1. Meet it calmly with Qb3 and strike back with e4!',
        moves: [
          { san: 'd4', note: 'Claim the center.' },
          { san: 'd5', note: 'Black answers symmetrically.' },
          { san: 'Bf4', note: 'Bring out the London Bishop.' },
          { san: 'c5', note: 'Black attacks quickly before developing.' },
          { san: 'e3', note: 'Stay calm and defend d4.' },
          { san: 'Nc6', note: 'Black targets d4 again.' },
          { san: 'c3', note: 'Keep your pyramid intact.' },
          { san: 'Qb6', note: 'Watch out! Black attacks your unprotected b2 pawn.' },
          { san: 'Qb3', note: 'The golden answer! Defend b2 and offer a Queen trade—if ...Qxb3 axb3, you get an open a-file!' },
          { san: 'c4', note: 'Black declines the trade to kick your Queen.' },
          { san: 'Qc2', note: 'Tuck the Queen safely back while eyeing e4.' },
          { san: 'Nf6', note: 'Black develops the kingside Knight.' },
          { san: 'Nd2', note: 'Prepare the central break e3-e4!' },
          { san: 'g6', note: 'Black gets ready for ...Bf5 or ...Bg7.' },
          { san: 'e4', note: 'BOOM! Break open the center while Black’s King is still stuck on e8!' },
        ],
        keyTakeaways: [
          'Never panic when Black plays ...Qb6—Qb3 defends b2 cleanly and welcomes ...Qxb3 axb3.',
          'When Black plays ...c4 to release pressure on d4, punish it by pushing e4!',
          'Always ask why your opponent moved before rushing your own plan.',
        ],
      },
    ],
  },

  {
    id: 'italian_game',
    name: 'The Italian Game',
    shortName: 'Italian Game',
    eco: 'C50',
    side: 'w',
    difficultyLabel: 'Beginner',
    coverColor: '#1f7a4c',
    spineColor: '#145232',
    accentColor: '#fde047',
    tagline: 'Classical center control targeting Black’s weakest f7 square.',
    overview:
      'The oldest and clearest opening in chess history. Every move follows the three golden principles: control the center, develop pieces rapidly, and castle your King early.',
    pages: [
      {
        id: 'italian_p1',
        bookId: 'italian_game',
        pageNumber: 1,
        title: 'Aiming at f7 & Building the Center',
        subtitle: 'Core Setup · 1.e4 e5 2.Nf3 Nc6 3.Bc4',
        summary:
          'Develop with tempo, aim your Bishop at f7, and use c3 + d4 to conquer the center.',
        moves: [
          { san: 'e4', note: 'Open lines for your Queen and Bishop while claiming the center.' },
          { san: 'e5', note: 'Black fights back for equal central space.' },
          { san: 'Nf3', note: 'Develop a Knight WITH TEMPO by attacking Black’s e5 pawn.' },
          { san: 'Nc6', note: 'Black develops naturally to defend e5.' },
          { san: 'Bc4', note: 'The Italian Bishop! Eyes Black’s vulnerable f7 square right from move 3.' },
          { san: 'Bc5', note: 'Black mirrors with the Giuoco Piano ("Quiet Game").' },
          { san: 'c3', note: 'Prepare the mighty central push d2-d4!' },
          { san: 'Nf6', note: 'Black attacks your e4 pawn.' },
          { san: 'd4', note: 'Strike the center immediately—hitting Black’s Bishop at the same time!' },
          { san: 'exd4', note: 'Black captures to avoid losing a tempo.' },
          { san: 'cxd4', note: 'Look at that glorious side-by-side d4-e4 pawn center!' },
          { san: 'Bb4+', note: 'Black checks to interrupt your momentum.' },
          { san: 'Bd2', note: 'Block the check cleanly while developing another piece.' },
          { san: 'Bxd2+', note: 'Black trades off the active Bishop.' },
          { san: 'Nbxd2', note: 'Recapture with the Knight—White has a huge center and smooth development!' },
        ],
        keyTakeaways: [
          'The f7 square is only guarded by Black’s King at the start—Bc4 puts immediate pressure on it.',
          'Play c3 before d4 so you can recapture cxd4 and keep two proud pawns in the center.',
          'Never move the same piece twice before developing your minor pieces and castling.',
        ],
      },
      {
        id: 'italian_p2',
        bookId: 'italian_game',
        pageNumber: 2,
        title: 'The Quiet Italian Plan',
        subtitle: 'Giuoco Pianissimo · Slow Squeeze',
        summary:
          'Prefer a calmer strategic game? Play d3, castle early, shelter your Bishop on b3, and swing your Knight toward Black’s King.',
        moves: [
          { san: 'e4', note: 'Stake your central claim.' },
          { san: 'e5', note: 'Black responds symmetrically.' },
          { san: 'Nf3', note: 'Develop and threaten e5.' },
          { san: 'Nc6', note: 'Black defends e5.' },
          { san: 'Bc4', note: 'Deploy the Italian Bishop.' },
          { san: 'Bc5', note: 'Black develops actively.' },
          { san: 'd3', note: 'The Giuoco Pianissimo ("Very Quiet Game"): defend e4 solidly and open your dark-squared Bishop.' },
          { san: 'Nf6', note: 'Black brings out the kingside Knight.' },
          { san: 'O-O', note: 'Castle early! Safety first before launching any middlegame attack.' },
          { san: 'd6', note: 'Black supports e5 and frees their c8 Bishop.' },
          { san: 'c3', note: 'Give your Italian Bishop an escape hatch on b3 and prepare d4 later.' },
          { san: 'O-O', note: 'Black castles too.' },
          { san: 'Bb3', note: 'Tuck your prized Bishop out of reach of ...Na5 trades.' },
          { san: 'a6', note: 'Black mirrors your retreat pocket.' },
          { san: 'Nbd2', note: 'Begin the grandmaster tour: Re1 -> Nf1 -> Ng3 heading straight for Black’s King!' },
        ],
        keyTakeaways: [
          'Playing c3 creates a safe retreat square (c2 or b3) for your valuable Italian Bishop.',
          'The classic Italian Knight tour (Nbd2 -> Nf1 -> Ng3 -> Nf5) wins thousands of club games!',
          'Castle before move 7 whenever possible.',
        ],
      },
      {
        id: 'italian_p3',
        bookId: 'italian_game',
        pageNumber: 3,
        title: 'The Fried Liver Attack',
        subtitle: 'Famous Tactical Sacrifice · 6.Nxf7!',
        summary:
          'When Black blunders with ...Nxd5 against the Knight Attack, sacrifice on f7 to drag Black’s King into the middle of the board!',
        moves: [
          { san: 'e4', note: 'Take the center.' },
          { san: 'e5', note: 'Black answers.' },
          { san: 'Nf3', note: 'Attack e5.' },
          { san: 'Nc6', note: 'Black defends.' },
          { san: 'Bc4', note: 'Target f7.' },
          { san: 'Nf6', note: 'Black plays the Two Knights Defense.' },
          { san: 'Ng5', note: 'Double-attack f7! Black MUST block the Bishop diagonal now.' },
          { san: 'd5', note: 'Black blocks the diagonal correctly.' },
          { san: 'exd5', note: 'Capture the central pawn.' },
          { san: 'Nxd5', note: 'MISTAKE! (Black should play 5...Na5). Now the Fried Liver is ON!' },
          { san: 'Nxf7', note: 'FRIED LIVER SACRIFICE! You fork Black’s Queen and Rook right next to the King!' },
          { san: 'Kxf7', note: 'Black is forced to take and expose the King.' },
          { san: 'Qf3+', note: 'Check the King AND attack the pinned Knight on d5 at the same time!' },
          { san: 'Ke6', note: 'Black’s only move to keep guarding the Knight.' },
          { san: 'Nc3', note: 'Bring a third attacker onto d5—White has a crushing attack against the stranded King!' },
        ],
        keyTakeaways: [
          'Only play Nxf7 after 5...Nxd5—if Black plays 5...Na5, keep your pieces and stay up a pawn!',
          'Qf3+ is the key follow-up: it checks AND pins the d5 Knight to the Black King.',
          'Always bring fresh pieces (like Nc3!) into an attack against an exposed King.',
        ],
      },
    ],
  },

  {
    id: 'caro_kann',
    name: 'The Caro-Kann Defense',
    shortName: 'Caro-Kann',
    eco: 'B12',
    side: 'b',
    difficultyLabel: 'Beginner',
    coverColor: '#1e5f53',
    spineColor: '#123d35',
    accentColor: '#38bdf8',
    tagline: 'Jon’s signature defense! Ultra-solid center with an active light-squared Bishop.',
    overview:
      'A favorite of world champions—and your rival Jon! Unlike the French Defense, playing 1...c6 lets Black strike with 2...d5 while keeping the light-squared Bishop free to roam.',
    pages: [
      {
        id: 'caro_p1',
        bookId: 'caro_kann',
        pageNumber: 1,
        title: 'The Classical Caro-Kann',
        subtitle: 'Core Setup · 1.e4 c6 2.d4 d5',
        summary:
          'Challenge White’s center on move 2, free your light-squared Bishop to f5, and build an unbreakable position.',
        moves: [
          { san: 'e4', note: 'White opens with the King’s Pawn.' },
          { san: 'c6', note: 'The Caro-Kann! Prepare 2...d5 with solid pawn backup.' },
          { san: 'd4', note: 'White grabs the full center.' },
          { san: 'd5', note: 'Immediately counterstrike White’s e4 pawn!' },
          { san: 'Nc3', note: 'White defends e4 with the Classical main line.' },
          { san: 'dxe4', note: 'Trade off White’s central e-pawn cleanly.' },
          { san: 'Nxe4', note: 'White recaptures in the center.' },
          { san: 'Bf5', note: 'The star move! Get your light-squared Bishop OUTSIDE your pawn chain before playing ...e6!' },
          { san: 'Ng3', note: 'White kicks your Bishop with tempo.' },
          { san: 'Bg6', note: 'Slide back neatly while keeping a watchful eye on the h7-b1 diagonal.' },
          { san: 'Nf3', note: 'White develops the kingside Knight.' },
          { san: 'Nd7', note: 'Prevent Ne5 and prepare ...Ngf6 without getting doubled pawns.' },
          { san: 'h4', note: 'White threatens h5 to trap your Bishop!' },
          { san: 'h6', note: 'Create a cozy escape pocket on h7—your Bishop is 100% safe!' },
        ],
        keyTakeaways: [
          'Always move your light-squared Bishop (Bf5 or Bg4) OUTSIDE the pawn chain before playing ...e6.',
          'When White pushes h4 against your Bg6, play ...h6 right away so your Bishop can tuck onto h7.',
          'Caro-Kann endgames favor Black thanks to a super-healthy pawn structure.',
        ],
      },
      {
        id: 'caro_p2',
        bookId: 'caro_kann',
        pageNumber: 2,
        title: 'Crushing the Advance Variation',
        subtitle: 'Counterplay · ...Bf5 & ...c5!',
        summary:
          'When White pushes 3.e5 to grab space, develop ...Bf5 and immediately hammer White’s center with ...c5 and ...Qb6!',
        moves: [
          { san: 'e4', note: 'White opens e4.' },
          { san: 'c6', note: 'Prepare ...d5.' },
          { san: 'd4', note: 'White builds the center.' },
          { san: 'd5', note: 'Challenge e4 right away.' },
          { san: 'e5', note: 'White pushes past to claim space (Advance Variation).' },
          { san: 'Bf5', note: 'Deploy your light-squared Bishop cleanly before closing the chain with ...e6!' },
          { san: 'Nf3', note: 'White develops.' },
          { san: 'e6', note: 'Lock in a rock-solid pawn chain—with your Bishop happily OUTSIDE it!' },
          { san: 'Be2', note: 'White prepares to castle.' },
          { san: 'c5', note: 'THE KEY BREAK! Strike straight at White’s d4 pawn chain!' },
          { san: 'c3', note: 'White reinforces d4.' },
          { san: 'Nc6', note: 'Pile more pressure onto d4.' },
          { san: 'O-O', note: 'White castles.' },
          { san: 'Qb6', note: 'Attack both d4 and b2 at once—Black’s pieces are roaring to life!' },
        ],
        keyTakeaways: [
          'Against 3.e5, NEVER play 3...e6 before 3...Bf5—don’t lock your own Bishop inside!',
          'The pawn break ...c5 is your main weapon to crack White’s d4-e5 center.',
          'Follow ...c5 with ...Nc6 and ...Qb6 to load maximum pressure on d4.',
        ],
      },
      {
        id: 'caro_p3',
        bookId: 'caro_kann',
        pageNumber: 3,
        title: 'The Two Knights Pin & Fortress',
        subtitle: 'Active Defense · 3...Bg4!',
        summary:
          'Against White’s tricky Two Knights setup (Nc3 + Nf3), pin the Knight with ...Bg4 and build an impenetrable dark-square fortress.',
        moves: [
          { san: 'e4', note: 'White starts with e4.' },
          { san: 'c6', note: 'Enter the Caro-Kann.' },
          { san: 'Nc3', note: 'White develops a Knight first.' },
          { san: 'd5', note: 'Stake your claim on d5 immediately!' },
          { san: 'Nf3', note: 'The Two Knights Attack—White skips d4 for quick development.' },
          { san: 'Bg4', note: 'Pin the f3 Knight right away before playing ...e6!' },
          { san: 'h3', note: 'White asks your Bishop a question.' },
          { san: 'Bxf3', note: 'Trade calmly—weakening White’s grip on the d4 square.' },
          { san: 'Qxf3', note: 'White brings the Queen out early.' },
          { san: 'e6', note: 'Solidify d5 completely—not a single weakness in sight!' },
          { san: 'd3', note: 'White opens the c1 Bishop.' },
          { san: 'Nf6', note: 'Develop your Knight toward the center.' },
          { san: 'Be2', note: 'White prepares castling.' },
          { san: 'Bb4', note: 'Pin the c3 Knight too and threaten ...d4! Black is completely comfortable.' },
        ],
        keyTakeaways: [
          'Against 2.Nc3 d5 3.Nf3, 3...Bg4 solves your light-squared Bishop in one move.',
          'Trading ...Bxf3 gives you an easy, rock-solid dark-square setup with ...e6 and ...Nf6.',
          'Watch out for smothered mates on d6 whenever you put a Knight on d7—always play ...e6 first!',
        ],
      },
    ],
  },

  {
    id: 'queens_gambit',
    name: "The Queen's Gambit",
    shortName: "Queen's Gambit",
    eco: 'D06',
    side: 'w',
    difficultyLabel: 'Club',
    coverColor: '#8f2d38',
    spineColor: '#5c1922',
    accentColor: '#fbbf24',
    tagline: 'Offer your flank c-pawn to seize total central dominance.',
    overview:
      'Not a true sacrifice at all! By playing 2.c4, White invites Black to give up their central d5 pawn—and if Black tries to hold the c4 pawn greedily, they fall into a devastating trap.',
    pages: [
      {
        id: 'qg_p1',
        bookId: 'queens_gambit',
        pageNumber: 1,
        title: 'Pressuring the d5 Center',
        subtitle: "Queen's Gambit Declined · 1.d4 d5 2.c4",
        summary:
          'Attack Black’s d5 pawn from the flank, pin the f6 Knight with Bg5, and command the c-file.',
        moves: [
          { san: 'd4', note: 'Take the center with your Queen’s Pawn.' },
          { san: 'd5', note: 'Black stakes out d5.' },
          { san: 'c4', note: "The Queen's Gambit! Challenge Black’s central d5 pawn using a flank pawn." },
          { san: 'e6', note: 'Black declines and reinforces d5 solidly.' },
          { san: 'Nc3', note: 'Develop a Knight and add a second attacker onto d5!' },
          { san: 'Nf6', note: 'Black develops and guards d5.' },
          { san: 'Bg5', note: 'Pin the f6 Knight to Black’s Queen—indirectly weakening d5!' },
          { san: 'Be7', note: 'Black breaks the pin calmly.' },
          { san: 'e3', note: 'Support d4 and open your light-squared Bishop.' },
          { san: 'O-O', note: 'Black castles.' },
          { san: 'Nf3', note: 'Develop smoothly toward the center.' },
          { san: 'Nbd7', note: 'Black prepares ...c5 or ...c6.' },
          { san: 'Rc1', note: 'Place your Rook on the soon-to-open c-file—textbook positional chess!' },
        ],
        keyTakeaways: [
          'Unlike the London, in the Queen’s Gambit your Knight belongs on c3 behind the c4 pawn.',
          'Bg5 puts uncomfortable pressure on Black’s d5 defender.',
          'Your Rook on c1 will dominate the c-file once pawns trade.',
        ],
      },
      {
        id: 'qg_p2',
        bookId: 'queens_gambit',
        pageNumber: 2,
        title: 'Trapping Greedy Pawn-Grabbers',
        subtitle: 'Accepted Trap · 6.Qf3!',
        summary:
          'If Black takes on c4 and greedily tries to keep the pawn with ...b5, shatter their queenside with a4 and win their Rook with Qf3!',
        moves: [
          { san: 'd4', note: 'Claim the center.' },
          { san: 'd5', note: 'Black answers.' },
          { san: 'c4', note: 'Offer the c4 flank pawn.' },
          { san: 'dxc4', note: 'Black accepts the gambit.' },
          { san: 'e3', note: 'Open your Bishop to recapture c4 next move.' },
          { san: 'b5', note: 'GREEDY BLUNDER! Black tries to hang onto the extra pawn.' },
          { san: 'a4', note: 'Immediately attack the base of Black’s b5 pawn!' },
          { san: 'c6', note: 'Black tries to defend b5 with another pawn.' },
          { san: 'axb5', note: 'Rip open the queenside!' },
          { san: 'cxb5', note: 'Black recaptures—leaving the a8 Rook completely undefended!' },
          { san: 'Qf3', note: 'KNOCKOUT! Your Queen eyes the trapped Rook on a8—Black loses a Rook or Knight!' },
        ],
        keyTakeaways: [
          'Black can never safely keep the c4 pawn with ...b5—always punish it immediately with a4!',
          'After ...c6 axb5 cxb5, Qf3 wins material on the spot down the long a8-h1 diagonal.',
          'If Black doesn’t play ...b5, simply recapture Bxc4 and enjoy a huge center.',
        ],
      },
      {
        id: 'qg_p3',
        bookId: 'queens_gambit',
        pageNumber: 3,
        title: 'Dodging the Elephant Trap',
        subtitle: 'Smart Exchange · Keep Control',
        summary:
          'Know the sneaky Elephant Trap! Never grab d5 with Nxd5 when Black has ...Nbd7 and ...Bb4+ waiting—play e3 and Bd3 instead.',
        moves: [
          { san: 'd4', note: 'Open d4.' },
          { san: 'd5', note: 'Black responds.' },
          { san: 'c4', note: "Play the Queen's Gambit." },
          { san: 'e6', note: 'Black defends solidly.' },
          { san: 'Nc3', note: 'Pressure d5.' },
          { san: 'Nf6', note: 'Black guards d5.' },
          { san: 'Bg5', note: 'Pin the Knight.' },
          { san: 'Nbd7', note: 'Careful! Black sets the famous Elephant Trap!' },
          { san: 'cxd5', note: 'Trade pawns cleanly to fix the center.' },
          { san: 'exd5', note: 'Black recaptures—d5 LOOKS free, but 6.Nxd5?? loses to 6...Nxd5 7.Bxd8 Bb4+!' },
          { san: 'e3', note: 'SMART! Ignore the poisoned pawn and keep developing smoothly.' },
          { san: 'c6', note: 'Black fortifies d5.' },
          { san: 'Bd3', note: 'Aim your Bishop at Black’s kingside.' },
          { san: 'Be7', note: 'Black breaks the pin.' },
          { san: 'Qc2', note: 'Build the Queen+Bishop battery aimed straight at h7!' },
        ],
        keyTakeaways: [
          'Always check for checks like ...Bb4+ before capturing a "free" pawn!',
          'The Exchange Variation (cxd5 exd5) gives White a super clear plan: e3, Bd3, Qc2, and a minority attack with b4-b5.',
          'Solid development beats greedy pawn-hunting every single time.',
        ],
      },
    ],
  },

  {
    id: 'sicilian_defense',
    name: 'The Sicilian Defense',
    shortName: 'Sicilian Defense',
    eco: 'B20',
    side: 'b',
    difficultyLabel: 'Sharp',
    coverColor: '#4c287a',
    spineColor: '#2e164d',
    accentColor: '#f472b6',
    tagline: 'Play to WIN with Black through fierce asymmetric counterattacks.',
    overview:
      'The most combative response to 1.e4. Instead of copying White symmetrically, Black fights for d4 from the flank, opens the c-file for their Rook, and battles for the full point.',
    pages: [
      {
        id: 'sicilian_p1',
        bookId: 'sicilian_defense',
        pageNumber: 1,
        title: 'The Najdorf Counterattack',
        subtitle: 'Core Setup · 1.e4 c5',
        summary:
          'Trade your flank c-pawn for White’s central d-pawn so you finish with an extra pawn in the center and an open c-file!',
        moves: [
          { san: 'e4', note: 'White opens with the King’s Pawn.' },
          { san: 'c5', note: 'The Sicilian Defense! Fight for d4 asymmetrically with a flank pawn.' },
          { san: 'Nf3', note: 'White prepares to push d4.' },
          { san: 'd6', note: 'Control e5 and open your light-squared Bishop.' },
          { san: 'd4', note: 'White opens the center (Open Sicilian).' },
          { san: 'cxd4', note: 'Gladly trade your side c-pawn for White’s central d-pawn!' },
          { san: 'Nxd4', note: 'White recaptures in the center.' },
          { san: 'Nf6', note: 'Develop WITH TEMPO by attacking White’s e4 pawn!' },
          { san: 'Nc3', note: 'White defends e4.' },
          { san: 'a6', note: 'The legendary Najdorf move! Stops Bb5+ and Nb5 while preparing ...b5 and ...e5!' },
        ],
        keyTakeaways: [
          'Always recapture ...cxd4 when White plays d4—you get two central pawns vs White’s one!',
          'Your Rook loves the half-open c-file (...Rc8) to attack White’s queenside.',
          'Playing ...a6 keeps White’s Knights and Bishops out of the sensitive b5 square.',
        ],
      },
      {
        id: 'sicilian_p2',
        bookId: 'sicilian_defense',
        pageNumber: 2,
        title: 'The Fire-Breathing Dragon',
        subtitle: 'Fianchetto Power · ...g6 & ...Bg7',
        summary:
          'Place your dark-squared Bishop on g7 where it breathes fire across the entire h8-a1 diagonal toward White’s queenside!',
        moves: [
          { san: 'e4', note: 'White opens e4.' },
          { san: 'c5', note: 'Enter the Sicilian.' },
          { san: 'Nf3', note: 'White develops.' },
          { san: 'd6', note: 'Guard e5.' },
          { san: 'd4', note: 'White opens the center.' },
          { san: 'cxd4', note: 'Trade off White’s d-pawn.' },
          { san: 'Nxd4', note: 'White recaptures.' },
          { san: 'Nf6', note: 'Attack e4 immediately.' },
          { san: 'Nc3', note: 'White defends e4.' },
          { san: 'g6', note: 'The Sicilian Dragon! Prepare to unleash your Bishop on g7.' },
          { san: 'Be3', note: 'White builds the Yugoslav Attack.' },
          { san: 'Bg7', note: 'THE DRAGON BISHOP! Aims straight through the center at White’s queenside.' },
          { san: 'f3', note: 'White guards g4.' },
          { san: 'O-O', note: 'Castle safely right behind your Dragon fortress!' },
          { san: 'Qd2', note: 'White lines up Bh6.' },
          { san: 'Nc6', note: 'Develop fast—next comes ...Rc8 and a fierce counterattack on the c-file!' },
        ],
        keyTakeaways: [
          'Your g7 Dragon Bishop is your most dangerous piece—don’t trade it lightly!',
          'In opposite-side castling races, speed matters: push on the c-file with ...Rc8 and ...Ne5-c4.',
          'Watch for the thematic ...d5 break to blast open the center.',
        ],
      },
      {
        id: 'sicilian_p3',
        bookId: 'sicilian_defense',
        pageNumber: 3,
        title: 'Punishing the Early 2.Bc4',
        subtitle: 'Club Counter · ...e6 & ...d5!',
        summary:
          'Many club players throw out 2.Bc4 against the Sicilian out of habit. Blunt the Bishop with ...e6 and hit it with ...d5!',
        moves: [
          { san: 'e4', note: 'White opens e4.' },
          { san: 'c5', note: 'Answer with the Sicilian.' },
          { san: 'Bc4', note: 'The Bowdler Attack—White copies the Italian, but c4 is a target here!' },
          { san: 'e6', note: 'Put up a brick wall against the c4 Bishop and prepare ...d5!' },
          { san: 'Nc3', note: 'White develops.' },
          { san: 'a6', note: 'Prepare queenside expansion and keep Nb5 out.' },
          { san: 'a4', note: 'White tries to stop ...b5.' },
          { san: 'Nc6', note: 'Control d4 and develop cleanly.' },
          { san: 'Nf3', note: 'White prepares to castle.' },
          { san: 'Nf6', note: 'Develop your kingside Knight.' },
          { san: 'O-O', note: 'White castles.' },
          { san: 'd5', note: 'STRIKE THE CENTER! You hit White’s Bishop with tempo and seize full central control!' },
          { san: 'exd5', note: 'White trades.' },
          { san: 'exd5', note: 'Recapture with the pawn—forcing the c4 Bishop to retreat!' },
          { san: 'Ba2', note: 'White’s Bishop gets pushed all the way back.' },
          { san: 'Be7', note: 'Ready to castle with a big central space advantage for Black!' },
        ],
        keyTakeaways: [
          'Against 2.Bc4, playing ...e6 instantly turns White’s Bishop into a spectator.',
          'Time the ...d5 push to kick the c4 Bishop and grab the center for free!',
          'Never play on autopilot—notice when an opponent’s piece can be chased with pawns.',
        ],
      },
    ],
  },

  {
    id: 'french_defense',
    name: 'The French Defense',
    shortName: 'French Defense',
    eco: 'C00',
    side: 'b',
    difficultyLabel: 'Club',
    coverColor: '#28406e',
    spineColor: '#192947',
    accentColor: '#93c5fd',
    tagline: 'Resilient pawn shield followed by a ferocious ...c5 counter-punch.',
    overview:
      'Invites White to build a giant pawn chain so you can immediately attack its foundation at d4 with ...c5, ...Nc6, and ...Qb6!',
    pages: [
      {
        id: 'french_p1',
        bookId: 'french_defense',
        pageNumber: 1,
        title: 'Attacking the Base of the Chain',
        subtitle: 'Advance French · 3...c5!',
        summary:
          'When White locks the center with 3.e5, strike the base of White’s pawn chain at d4 right away with ...c5 and ...Qb6!',
        moves: [
          { san: 'e4', note: 'White takes the center.' },
          { san: 'e6', note: 'The French Defense! Solidly prepare 2...d5.' },
          { san: 'd4', note: 'White claims the center.' },
          { san: 'd5', note: 'Challenge e4 on move 2.' },
          { san: 'e5', note: 'White builds the d4-e5 pawn chain.' },
          { san: 'c5', note: 'GOLDEN FRENCH RULE: Immediately attack the base (d4) of White’s pawn chain!' },
          { san: 'c3', note: 'White bolsters d4.' },
          { san: 'Nc6', note: 'Add another attacker onto d4.' },
          { san: 'Nf3', note: 'White defends d4 again.' },
          { san: 'Qb6', note: 'Pile on! Your Queen eyes both d4 and White’s unprotected b2 pawn!' },
        ],
        keyTakeaways: [
          'Always attack the BASE of a locked pawn chain—in the French, that means playing ...c5 against d4!',
          'Combine ...c5, ...Nc6, and ...Qb6 to force White’s pieces into passive defense.',
          'Later in the game, ...f6 can also attack the tip of the chain on e5.',
        ],
      },
      {
        id: 'french_p2',
        bookId: 'french_defense',
        pageNumber: 2,
        title: 'The Classical Counter-Strike',
        subtitle: 'Vs 3.Nc3 · ...Nf6 & ...c5',
        summary:
          'Against White’s sharpest 3.Nc3, pressure e4 with ...Nf6, trade off your dark-squared Bishop, and blast open the center with ...c5.',
        moves: [
          { san: 'e4', note: 'White opens e4.' },
          { san: 'e6', note: 'Play the French.' },
          { san: 'd4', note: 'White expands.' },
          { san: 'd5', note: 'Strike the center.' },
          { san: 'Nc3', note: 'White defends e4 actively.' },
          { san: 'Nf6', note: 'Develop and pile onto e4 immediately.' },
          { san: 'Bg5', note: 'White pins your Knight.' },
          { san: 'Be7', note: 'Unpin smoothly and get ready to castle.' },
          { san: 'e5', note: 'White pushes past.' },
          { san: 'Nfd7', note: 'Step back cleanly—from d7 your Knight eyes both c5 and e5!' },
          { san: 'Bxe7', note: 'White trades dark-squared Bishops.' },
          { san: 'Qxe7', note: 'Recapture calmly with the Queen.' },
          { san: 'f4', note: 'White reinforces e5.' },
          { san: 'O-O', note: 'Castle safely first.' },
          { san: 'Nf3', note: 'White develops.' },
          { san: 'c5', note: 'BOOM! Strike d4 right on schedule to tear open White’s center!' },
        ],
        keyTakeaways: [
          'Never leave your Knight stuck after e5—Nfd7 keeps it flexible and helps support ...c5.',
          'Castle before blowing open the center with ...c5.',
          'Freeing your c8 Bishop via ...Bd7 or ...b6/...Ba6 is your key middlegame mission.',
        ],
      },
      {
        id: 'french_p3',
        bookId: 'french_defense',
        pageNumber: 3,
        title: 'Winning the Poisoned d4 Pawn',
        subtitle: 'Tactical Trap · 7...Bd7!',
        summary:
          'If White plays 6.Bd3 without guarding d4, don’t grab it yet—play ...Bd7 first to block Bb5+, then snatch d4 cleanly!',
        moves: [
          { san: 'e4', note: 'White opens e4.' },
          { san: 'e6', note: 'French Defense.' },
          { san: 'd4', note: 'White claims the center.' },
          { san: 'd5', note: 'Counterstrike d5.' },
          { san: 'e5', note: 'Advance Variation.' },
          { san: 'c5', note: 'Attack d4.' },
          { san: 'c3', note: 'White supports d4.' },
          { san: 'Nc6', note: 'Pressure d4.' },
          { san: 'Nf3', note: 'White defends d4.' },
          { san: 'Qb6', note: 'Double-attack d4 and b2.' },
          { san: 'Bd3', note: 'SLIP! White’s Bishop blocks their Queen from defending d4!' },
          { san: 'cxd4', note: 'Open the path to d4!' },
          { san: 'cxd4', note: 'White recaptures—but wait! 7...Nxd4?? runs into 8.Nxd4 Qxd4 9.Bb5+ winning your Queen!' },
          { san: 'Bd7', note: 'GENIUS FINESSE! Block Bb5+ first—now ...Nxd4 is genuinely unstoppable!' },
          { san: 'O-O', note: 'White castles.' },
          { san: 'Nxd4', note: 'Cash in! You win a clean central pawn with zero risk!' },
        ],
        keyTakeaways: [
          'Never grab d4 with ...Nxd4 if White has a discovered Bb5+ check against your Queen!',
          'Insert 7...Bd7 first to neutralize Bb5+, and d4 falls right into your lap.',
          'Checking for your opponent’s checks saves games—and wins pawns!',
        ],
      },
    ],
  },

  {
    id: 'ruy_lopez',
    name: 'The Ruy Lopez',
    shortName: 'Ruy Lopez',
    eco: 'C60',
    side: 'w',
    difficultyLabel: 'Club',
    coverColor: '#9a4c14',
    spineColor: '#632e0a',
    accentColor: '#fde68a',
    tagline: 'The "Spanish Torture" — timeless grandmaster pressure on Black’s center.',
    overview:
      'Played by every World Champion for over 150 years. By developing 3.Bb5, White pressures the defender of e5, castles swiftly, and builds an unstoppable central steamroller.',
    pages: [
      {
        id: 'ruy_p1',
        bookId: 'ruy_lopez',
        pageNumber: 1,
        title: 'Pressure on the c6 Defender',
        subtitle: 'Core Setup · 1.e4 e5 2.Nf3 Nc6 3.Bb5',
        summary:
          'Attack the Knight guarding e5, tuck your Bishop safely onto the b3 diagonal, and prepare c3 + d4.',
        moves: [
          { san: 'e4', note: 'Open the center.' },
          { san: 'e5', note: 'Black replies.' },
          { san: 'Nf3', note: 'Attack e5 immediately.' },
          { san: 'Nc6', note: 'Black defends e5.' },
          { san: 'Bb5', note: 'The Ruy Lopez! Pressure the Knight that protects e5.' },
          { san: 'a6', note: 'Morphy Defense—Black challenges your Bishop right away.' },
          { san: 'Ba4', note: 'Maintain the pressure along the a4-e8 diagonal!' },
          { san: 'Nf6', note: 'Black develops and attacks e4.' },
          { san: 'O-O', note: 'Castle calmly! If Black grabs e4, Re1 wins back e5 with a fierce pin!' },
          { san: 'Be7', note: 'Black prepares to castle.' },
          { san: 'Re1', note: 'Defend e4 solidly—NOW Bxc6 followed by Nxe5 is a real threat!' },
          { san: 'b5', note: 'Black stops the threat by kicking your Bishop.' },
          { san: 'Bb3', note: 'Settle on the prized a2-g8 diagonal aiming at f7.' },
          { san: 'd6', note: 'Black defends e5.' },
          { san: 'c3', note: 'Prepare d4 and give your Spanish Bishop a safe home on c2!' },
        ],
        keyTakeaways: [
          'Don’t rush Bxc6 on move 4—retreating Ba4 keeps long-term pressure on Black.',
          'Castle on move 5! Your e4 pawn is tactically protected by Re1.',
          'The Ruy Lopez combines smooth King safety with a powerful c3 + d4 center push.',
        ],
      },
      {
        id: 'ruy_p2',
        bookId: 'ruy_lopez',
        pageNumber: 2,
        title: 'The Grandmaster Spanish Center',
        subtitle: 'Closed Ruy Lopez · h3 & d4',
        summary:
          'Prevent ...Bg4 pins with h3, tuck your Bishop onto c2, and march d4 to dominate the board.',
        moves: [
          { san: 'e4', note: 'Take the center.' },
          { san: 'e5', note: 'Black mirrors.' },
          { san: 'Nf3', note: 'Develop with tempo.' },
          { san: 'Nc6', note: 'Black defends e5.' },
          { san: 'Bb5', note: 'Enter the Ruy Lopez.' },
          { san: 'a6', note: 'Black plays ...a6.' },
          { san: 'Ba4', note: 'Keep the pin alive.' },
          { san: 'Nf6', note: 'Black develops.' },
          { san: 'O-O', note: 'Castle early.' },
          { san: 'Be7', note: 'Black gets ready to castle.' },
          { san: 'Re1', note: 'Defend e4 and activate your Rook.' },
          { san: 'b5', note: 'Black pushes your Bishop back.' },
          { san: 'Bb3', note: 'Keep eyeing f7.' },
          { san: 'O-O', note: 'Black castles.' },
          { san: 'c3', note: 'Build your c3-d4 support.' },
          { san: 'd6', note: 'Black defends e5 solidly.' },
          { san: 'h3', note: 'Prophylaxis! Prevent ...Bg4 from pinning your f3 Knight before you push d4!' },
          { san: 'Na5', note: 'Black chases your Spanish Bishop.' },
          { san: 'Bc2', note: 'Hide your priceless Bishop safely on c2 where it still dominates the kingside!' },
          { san: 'c5', note: 'Black grabs queenside space.' },
          { san: 'd4', note: 'SEIZE THE CENTER! Next comes Nbd2-f1-g3 for a grandmaster kingside attack!' },
        ],
        keyTakeaways: [
          'Your Spanish Bishop on c2 is worth its weight in gold—tuck it away when Black plays ...Na5.',
          'Playing h3 stops Black’s annoying ...Bg4 pin before you launch d4.',
          'Once d4 is in, route Nbd2 -> Nf1 -> Ng3 to swarm Black’s kingside.',
        ],
      },
      {
        id: 'ruy_p3',
        bookId: 'ruy_lopez',
        pageNumber: 3,
        title: "Escaping Noah's Ark Trap",
        subtitle: 'Tactical Awareness · 8.Bd5!',
        summary:
          'Never let Black trap your Spanish Bishop with ...c5 and ...c4! Spot the trap early and strike back with Bd5!',
        moves: [
          { san: 'e4', note: 'Open e4.' },
          { san: 'e5', note: 'Black answers.' },
          { san: 'Nf3', note: 'Attack e5.' },
          { san: 'Nc6', note: 'Black defends.' },
          { san: 'Bb5', note: 'Play the Ruy Lopez.' },
          { san: 'a6', note: 'Black challenges the Bishop.' },
          { san: 'Ba4', note: 'Retreat smoothly.' },
          { san: 'd6', note: 'Steinitz Defense Deferred.' },
          { san: 'd4', note: 'Strike the center early.' },
          { san: 'b5', note: 'Black gains queenside space.' },
          { san: 'Bb3', note: 'Step back to b3.' },
          { san: 'Nxd4', note: 'Black trades in the center—setting the legendary Noah’s Ark Trap!' },
          { san: 'Nxd4', note: 'Recapture the Knight.' },
          { san: 'exd4', note: 'WARNING! If you greedily play 8.Qxd4?, Black plays 8...c5! 9.Qd5 Be6 10.Qc6+ Bd7 11.Qd5 c4! trapping your Bishop!' },
          { san: 'Bd5', note: 'BRILLIANT! Dodge Noah’s Ark AND attack Black’s Rook on a8 at the same time!' },
        ],
        keyTakeaways: [
          'Never let your b3 Bishop get locked in by ...c5 and ...c4!',
          'Playing c3 early gives your Bishop an escape hatch on c2.',
          'When Black opens the long diagonal with ...Nxd4 and ...exd4, Bd5 hits a8 and saves the Bishop!',
        ],
      },
    ],
  },

  {
    id: 'kings_indian',
    name: "King's Indian Defense",
    shortName: "King's Indian",
    eco: 'E60',
    side: 'b',
    difficultyLabel: 'Sharp',
    coverColor: '#3f4f26',
    spineColor: '#273316',
    accentColor: '#bef264',
    tagline: 'Hypermodern fianchetto setup launching an explosive kingside storm.',
    overview:
      'Let White build a giant pawn center on purpose—then castle behind your sniper Bishop on g7 and blow up White’s position with ...e5 and ...f5!',
    pages: [
      {
        id: 'kid_p1',
        bookId: 'kings_indian',
        pageNumber: 1,
        title: 'The Sniper Bishop Fortress',
        subtitle: 'Core Setup · 1.d4 Nf6 2.c4 g6',
        summary:
          'Fianchetto your dark-squared Bishop on g7, castle rapidly, and strike back at White’s big center with ...e5!',
        moves: [
          { san: 'd4', note: 'White starts with the Queen’s Pawn.' },
          { san: 'Nf6', note: 'Control e4 flexibly without committing your pawns yet.' },
          { san: 'c4', note: 'White grabs more space.' },
          { san: 'g6', note: "The King's Indian! Prepare to station your Bishop on the long h8-a1 sniper diagonal." },
          { san: 'Nc3', note: 'White prepares e4.' },
          { san: 'Bg7', note: 'Unleash the King’s Indian Bishop—guarding your future castled King AND aiming at d4!' },
          { san: 'e4', note: 'White builds an imposing pawn center.' },
          { san: 'd6', note: 'Stop e4-e5 and prepare your own ...e5 counter-punch.' },
          { san: 'Nf3', note: 'White develops.' },
          { san: 'O-O', note: 'Castle swiftly—your King is tucked inside an armored fortress!' },
          { san: 'Be2', note: 'White gets ready to castle.' },
          { san: 'e5', note: 'STRIKE BACK! Challenge White’s big center right away!' },
        ],
        keyTakeaways: [
          'Against 1.d4, the King’s Indian gives you an easy, consistent setup: ...Nf6, ...g6, ...Bg7, ...d6, ...O-O, ...e5!',
          'Your g7 Bishop defends your King AND attacks the center at the same time.',
          'Never be intimidated by White’s big pawn center—it is a target for ...e5 or ...c5!',
        ],
      },
      {
        id: 'kid_p2',
        bookId: 'kings_indian',
        pageNumber: 2,
        title: 'Launching the ...f5 Kingside Storm',
        subtitle: 'Middlegame Attack · ...Ne8 & ...f5!',
        summary:
          'When White closes the center with d5, immediately clear your f-pawn with ...Ne8 and launch a fiery ...f5-f4 pawn storm!',
        moves: [
          { san: 'd4', note: 'White opens d4.' },
          { san: 'Nf6', note: 'Develop flexibly.' },
          { san: 'c4', note: 'White expands.' },
          { san: 'g6', note: 'Prepare the fianchetto.' },
          { san: 'Nc3', note: 'White develops.' },
          { san: 'Bg7', note: 'Deploy the sniper Bishop.' },
          { san: 'e4', note: 'White claims the center.' },
          { san: 'd6', note: 'Support ...e5.' },
          { san: 'Nf3', note: 'White develops.' },
          { san: 'O-O', note: 'Castle safely.' },
          { san: 'Be2', note: 'White prepares O-O.' },
          { san: 'e5', note: 'Challenge White’s center.' },
          { san: 'd5', note: 'White locks the center! That is your GREEN LIGHT to attack White’s King!' },
          { san: 'Nbd7', note: 'Develop cleanly—heading for c5 or supporting your kingside.' },
          { san: 'O-O', note: 'White castles straight into your attack zone!' },
          { san: 'Ne8', note: 'Move the Knight aside to unleash your f-pawn!' },
          { san: 'Ne1', note: 'White prepares Nd3 for queenside play.' },
          { san: 'f5', note: 'THE KING’S INDIAN STORM! Follow with ...f4, ...g5, and ...Nf6 to swarm White’s King!' },
        ],
        keyTakeaways: [
          'When the center is locked (d5 + e4 vs d6 + e5), attack on the flank where your pawns point—for Black, that’s the KINGSIDE!',
          'Retreating ...Ne8 or ...Nh5 clears the path for the explosive ...f5 pawn break.',
          'Once you play ...f4 and ...g5, your pieces pour onto the kingside for checkmate!',
        ],
      },
      {
        id: 'kid_p3',
        bookId: 'kings_indian',
        pageNumber: 3,
        title: 'Facing the Sharp Sämisch Setup',
        subtitle: 'Flexible Knights · ...Nc6 & ...Ne7',
        summary:
          'When White plays the aggressive f3 + Be3 setup, develop ...Nc6 to pressure d4 and reroute smoothly to e7 before breaking with ...f5!',
        moves: [
          { san: 'd4', note: 'White starts d4.' },
          { san: 'Nf6', note: 'Develop the Knight.' },
          { san: 'c4', note: 'White takes space.' },
          { san: 'g6', note: 'Prepare ...Bg7.' },
          { san: 'Nc3', note: 'White develops.' },
          { san: 'Bg7', note: 'Station the Dragon/KID Bishop.' },
          { san: 'e4', note: 'White builds the center.' },
          { san: 'd6', note: 'Prepare ...e5.' },
          { san: 'f3', note: 'The Sämisch! White cements e4 and wants to storm your King with Qd2 and Bh6.' },
          { san: 'O-O', note: 'Stay cool and castle first.' },
          { san: 'Be3', note: 'White prepares Qd2.' },
          { san: 'e5', note: 'Strike the center before White can launch g4!' },
          { san: 'Nge2', note: 'White develops the Knight flexibly.' },
          { san: 'Nc6', note: 'Force White to decide what to do with the d4 pawn!' },
          { san: 'd5', note: 'White locks the center.' },
          { san: 'Ne7', note: 'Reroute smoothly to e7! You guard f5, stay ready for ...Nd7 and ...f5, and neutralize White’s attack!' },
        ],
        keyTakeaways: [
          'Against slow kingside attacks like f3 + Be3, always strike in the center with ...e5!',
          'After White pushes d5, rerouting ...Nc6 -> ...Ne7 keeps your Knight active and helps push ...f5.',
          'Counterattacking in the center is the best antidote to any flank attack!',
        ],
      },
    ],
  },
];

export const TOTAL_OPENING_PAGES = OPENING_BOOKS.reduce((sum, b) => sum + b.pages.length, 0);

/**
 * Starter pages gifted to every new player (and migrated saves) so they can
 * open the Opening Library immediately and begin learning & drilling!
 */
export const STARTER_OPENING_PAGES: string[] = ['london_p1', 'italian_p1'];

/**
 * Specific opening pages taught on your FIRST victory against key Chessoto NPCs!
 */
export const NPC_FIRST_WIN_OPENING_PAGE: Record<string, string> = {
  dad: 'italian_p2',
  mom: 'london_p2',
  jon_rival: 'caro_p1',
  jons_mom: 'caro_p2',
  prof_rook: 'ruy_p1',
  lab_aide_leo: 'french_p1',
  school_nora: 'italian_p3',
  school_benny: 'sicilian_p1',
  champion_marigold: 'qg_p1',
  coach_arthur: 'kid_p1',
  club_member_pip: 'london_p3',
  shopkeeper_barnaby: 'qg_p2',
};

export function findOpeningPageById(
  pageId: string
): { book: OpeningBook; page: OpeningPage } | null {
  for (const book of OPENING_BOOKS) {
    for (const page of book.pages) {
      if (page.id === pageId) return { book, page };
    }
  }
  return null;
}

/**
 * Picks the next locked page inside a preferred book (if specified) or across
 * the entire catalogue (filling Page 1s first, then Page 2s, then Page 3s!).
 */
export function pickNextLockedPage(
  unlockedPageIds: string[],
  preferredBookId?: string
): { book: OpeningBook; page: OpeningPage } | null {
  if (preferredBookId) {
    const book = OPENING_BOOKS.find((b) => b.id === preferredBookId);
    if (book) {
      const nextInBook = book.pages.find((p) => !unlockedPageIds.includes(p.id));
      if (nextInBook) return { book, page: nextInBook };
    }
  }

  for (const tier of [1, 2, 3] as const) {
    for (const book of OPENING_BOOKS) {
      const page = book.pages.find((p) => p.pageNumber === tier);
      if (page && !unlockedPageIds.includes(page.id)) {
        return { book, page };
      }
    }
  }

  return null;
}
