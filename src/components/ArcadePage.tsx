import React, { useEffect, useMemo, useState } from 'react';
import {
  Gamepad2,
  HelpCircle,
  Grid,
  Sparkles,
  Puzzle,
  Layers,
  Award,
  RotateCcw,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import {
  COLLECTIBLE_CARDS,
  DAILY_PUZZLES,
  TRIVIA_QUESTIONS,
  VEXA_MEDIA,
} from '../catalog/platformData';
import { COUNTRY_FLAGS, getLevelInfo, type CardRarity } from '../types/vexa';
import { getInitials } from './HoloCrest';

type ArcadeGame = 'lobby' | 'guess' | 'memory' | 'trivia' | 'spin' | 'cards' | 'puzzle';

const SPIN_SLICES = [
  { label: '+2 Hearts', hearts: 2, xp: 20, color: '#30203C' },
  { label: '+40 XP', hearts: 0, xp: 40, color: '#452A54' },
  { label: '+3 Hearts', hearts: 3, xp: 25, color: '#613E34' },
  { label: 'Card Unlock', hearts: 1, xp: 30, cardId: 'cc-th-1', color: '#4B2A48' },
  { label: '+1 Heart', hearts: 1, xp: 15, color: '#281D34' },
  { label: '+60 XP', hearts: 0, xp: 60, color: '#513158' },
];

const RARITY_BORDER: Record<CardRarity, string> = {
  Common: 'border-[var(--vexa-border)] text-[#B7A8C6]',
  Rare: 'border-[#B98AE8]/55 text-[#B98AE8]',
  Epic: 'border-[#E88DAF]/60 text-[#E88DAF]',
  Legendary: 'border-[#D9B978]/80 text-[#EFD69F]',
};

export const ArcadePage: React.FC = () => {
  const {
    wallet,
    artists,
    streakDays,
    dailySpinDate,
    claimSpinReward,
    dailyGameHeartsEarned,
    dailyGameHeartsCap,
    recordGameResult,
    collectedCardIds,
    gameHistory,
    pushToast,
  } = useVexa();

  const [active, setActive] = useState<ArcadeGame>('lobby');
  const levelInfo = getLevelInfo(wallet.xp);
  const todayKey = new Date().toISOString().slice(0, 10);
  const spinUsed = dailySpinDate === todayKey;

  // --- GAME 1: GUESS THE STAR ---
  const [guessPoolIdx, setGuessPoolIdx] = useState(0);
  const [guessFeedback, setGuessFeedback] = useState<string>('');
  const [guessScore, setGuessScore] = useState(0);
  const soloPool = useMemo(() => artists.filter((a) => !a.is_couple).slice(0, 32), [artists]);
  const guessTarget = soloPool[guessPoolIdx % soloPool.length];
  const guessOptions = useMemo(() => {
    const others = soloPool.filter((a) => a.id !== guessTarget.id).slice(0, 12);
    const picked = [
      others[(guessPoolIdx * 3) % others.length],
      others[(guessPoolIdx * 3 + 2) % others.length],
      others[(guessPoolIdx * 3 + 5) % others.length],
      guessTarget,
    ];
    return picked.sort((a, b) => a.name.localeCompare(b.name));
  }, [guessPoolIdx, guessTarget, soloPool]);

  const answerGuess = (pickedId: string) => {
    if (guessFeedback) return;
    if (pickedId === guessTarget.id) {
      setGuessScore((s) => s + 1);
      const res = recordGameResult({
        game: 'Guess the Star',
        scoreLabel: `Matched ${guessTarget.name}`,
        hearts: 1,
        xp: 25,
        unlockCardId: 'cc-kr-2',
      });
      setGuessFeedback(
        `Correct! It’s ${guessTarget.name} (+${res.actualHearts} ❤️, +${res.actualXp} XP).`
      );
    } else {
      setGuessFeedback(`Close! That portrait was ${guessTarget.name}.`);
    }
  };

  // --- GAME 2: MEMORY MATCH ---
  const memorySeed = useMemo(
    () => [
      { id: 'JoongDunk', label: 'JoongDunk', pair: 'p1' },
      { id: 'Jungkook', label: 'Jungkook', pair: 'p2' },
      { id: 'FreenBecky', label: 'FreenBecky', pair: 'p3' },
      { id: 'PondPhuwin', label: 'PondPhuwin', pair: 'p4' },
      { id: 'BINI', label: 'BINI', pair: 'p5' },
      { id: 'XiaoZhan', label: 'Xiao Zhan', pair: 'p6' },
    ],
    []
  );
  const buildDeck = () =>
    [...memorySeed, ...memorySeed]
      .map((item, idx) => ({ ...item, uid: `${item.id}-${idx}`, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort);

  const [deck, setDeck] = useState(buildDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped;
    if (deck[a].pair === deck[b].pair) {
      const next = [...matched, deck[a].pair];
      setMatched(next);
      setFlipped([]);
      if (next.length === memorySeed.length) {
        const res = recordGameResult({
          game: 'Memory Match',
          scoreLabel: `Cleared in ${moves + 1} moves`,
          hearts: 2,
          xp: 45,
          unlockCardId: 'cc-th-2',
        });
        pushToast(`Memory Match cleared! +${res.actualHearts} ❤️, +${res.actualXp} XP`, 'gold');
      }
    } else {
      const timer = window.setTimeout(() => setFlipped([]), 650);
      return () => window.clearTimeout(timer);
    }
  }, [deck, flipped, matched, memorySeed.length, moves, pushToast, recordGameResult]);

  const flipCard = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(deck[idx].pair)) return;
    setFlipped((f) => [...f, idx]);
    if (flipped.length === 1) setMoves((m) => m + 1);
  };

  // --- GAME 3: FANDOM TRIVIA ---
  const [tqIdx, setTqIdx] = useState(0);
  const [tqAnswered, setTqAnswered] = useState<number | null>(null);
  const [tqScore, setTqScore] = useState(0);
  const currentQ = TRIVIA_QUESTIONS[tqIdx % TRIVIA_QUESTIONS.length];

  const pickTrivia = (idx: number) => {
    if (tqAnswered !== null) return;
    setTqAnswered(idx);
    if (idx === currentQ.correctIndex) {
      setTqScore((s) => s + 1);
      recordGameResult({
        game: 'Fandom Trivia',
        scoreLabel: `${currentQ.region} correct`,
        hearts: 1,
        xp: 20,
        unlockCardId: tqScore + 1 >= 3 ? 'cc-kr-1' : undefined,
      });
    }
  };

  // --- GAME 4: DAILY SPIN ---
  const [wheelRot, setWheelRot] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const spinWheel = () => {
    if (spinUsed || spinning) return;
    setSpinning(true);
    const chosen = Math.floor(Math.random() * SPIN_SLICES.length);
    const angle = 360 * 5 + chosen * 60 + 30;
    setWheelRot((r) => r + angle);
    window.setTimeout(() => {
      setSpinning(false);
      const reward = SPIN_SLICES[chosen];
      claimSpinReward(reward.label, reward.hearts, reward.xp, reward.cardId);
    }, 2600);
  };

  // --- GAME 6: DAILY FANDOM PUZZLE ---
  const [pzIdx, setPzIdx] = useState(0);
  const [pzInput, setPzInput] = useState('');
  const [pzHint, setPzHint] = useState(false);
  const [pzStatus, setPzStatus] = useState('');
  const currentPz = DAILY_PUZZLES[pzIdx % DAILY_PUZZLES.length];

  const checkPuzzle = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (norm(pzInput) === norm(currentPz.answer)) {
      const res = recordGameResult({
        game: 'Daily Fandom Puzzle',
        scoreLabel: currentPz.type,
        hearts: 2,
        xp: 35,
        unlockCardId: 'cc-cn-1',
      });
      setPzStatus(`Solved! +${res.actualHearts} ❤️, +${res.actualXp} XP`);
    } else {
      setPzStatus('Not quite — try again or open the hint.');
    }
  };

  return (
    <div className="space-y-8 vexa-page-enter">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#B98AE8]/35 min-h-[210px] flex items-end">
        <img
          src={VEXA_MEDIA.arcadeLounge}
          alt="VEXA Arcade glass display plinths"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17121F]/95 via-[#17121F]/72 to-[#17121F]/40"
        />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 w-full">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#B98AE8] uppercase">
              VEXA Arcade
            </p>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-semibold text-[#F1EAF3]">
              Play, Collect &amp; Level Up
            </h1>
            <p className="mt-2 text-xs text-[#E4D8EC]">
              Arcade rewards are daily-capped ({dailyGameHeartsEarned} / {dailyGameHeartsCap} ❤️ earned today). Hearts &amp; XP stay separate from official votes.
            </p>
          </div>
          <div className="shrink-0 min-w-[200px] rounded-xl bg-[#17121F]/80 border border-[#D9B978]/35 p-4 backdrop-blur-md">
            <p className="text-xs text-[#D9B978] font-medium">
              Level {levelInfo.level} · {levelInfo.title}
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-[#30203C] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B98AE8] to-[#D9B978]"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#E4D8EC] tabular-nums">
              {levelInfo.currentXp} / {levelInfo.nextXp} XP · Streak {streakDays}d
            </p>
          </div>
        </div>
      </section>

      {/* Game Switcher Nav */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'lobby', label: 'Lobby', icon: Gamepad2 },
            { id: 'guess', label: 'Guess the Star', icon: HelpCircle },
            { id: 'memory', label: 'Memory Match', icon: Grid },
            { id: 'trivia', label: 'Fandom Trivia', icon: Award },
            { id: 'spin', label: 'Daily Spin', icon: Sparkles },
            { id: 'cards', label: 'Collect the Stars', icon: Layers },
            { id: 'puzzle', label: 'Daily Puzzle', icon: Puzzle },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(item.id)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active === item.id
                  ? 'bg-[#B98AE8] text-[#17121F]'
                  : 'vexa-panel hover:border-[#B98AE8]/55'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* LOBBY */}
      {active === 'lobby' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { id: 'guess', title: 'Guess the Star', desc: 'Blurred portraits from the real 200-nominee archive.' },
              { id: 'memory', title: 'Memory Match', desc: 'Match iconic Asian stars and couples in minimal moves.' },
              { id: 'trivia', title: 'Fandom Trivia', desc: 'Verified TH, KR, CN/TW, JP, PH & ID drama and music facts.' },
              { id: 'spin', title: 'Daily Spin', desc: 'One free non-monetary reward wheel spin every day.' },
              { id: 'cards', title: 'Collect the Stars', desc: `${collectedCardIds.length} / ${COLLECTIBLE_CARDS.length} cosmetic cards collected.` },
              { id: 'puzzle', title: 'Daily Fandom Puzzle', desc: 'Rotating scrambled names, emoji dramas, and title clues.' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActive(g.id as ArcadeGame)}
                className="vexa-panel rounded-2xl p-6 text-left hover:border-[#D9B978]/55 transition-colors cursor-pointer"
              >
                <h2 className="font-display text-2xl font-semibold">{g.title}</h2>
                <p className="mt-1.5 text-xs vexa-text-muted">{g.desc}</p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#B98AE8]">
                  Play now →
                </span>
              </button>
            ))}
          </div>

          <section className="vexa-panel rounded-2xl p-6">
            <h3 className="font-display text-2xl font-semibold mb-3">Recent Arcade Activity</h3>
            {gameHistory.length === 0 ? (
              <p className="text-xs vexa-text-muted">Play any game above to record your scores and XP.</p>
            ) : (
              <div className="divide-y divide-[var(--vexa-border)]">
                {gameHistory.slice(0, 6).map((h) => (
                  <div key={h.id} className="py-2.5 flex items-center justify-between text-xs">
                    <span>
                      <strong>{h.game}</strong> · <span className="vexa-text-muted">{h.scoreLabel}</span>
                    </span>
                    <span className="font-mono text-[#D9B978] tabular-nums">
                      +{h.heartsEarned} ❤️ · +{h.xpEarned} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* GAME 1: GUESS THE STAR */}
      {active === 'guess' && (
        <div className="vexa-panel rounded-2xl p-6 max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-semibold">Guess the Star</h2>
            <span className="font-mono text-xs text-[#D9B978] tabular-nums">
              Score: {guessScore}
            </span>
          </div>
          <div className="relative h-64 w-56 mx-auto overflow-hidden rounded-2xl border border-[#D9B978]/45 bg-[#1C1426]">
            {guessTarget.image_url ? (
              <img
                src={guessTarget.image_url}
                alt="Blurred mystery nominee"
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover object-top transition-all duration-300 ${
                  guessFeedback ? 'blur-0 scale-100' : 'blur-md scale-125'
                }`}
              />
            ) : (
              <div className="h-full w-full vexa-holo-crest flex flex-col items-center justify-center gap-2">
                <span className="font-display text-5xl text-[#EFD69F]">
                  {guessFeedback ? getInitials(guessTarget.name) : '?'}
                </span>
                <span className="text-xs text-[#F1EAF3]/80">
                  {COUNTRY_FLAGS[guessTarget.country]} {guessTarget.country} · {guessTarget.category}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {guessOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => answerGuess(opt.id)}
                className="h-11 rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] text-sm font-medium hover:border-[#D9B978] cursor-pointer"
              >
                {opt.name}
              </button>
            ))}
          </div>

          {guessFeedback && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vexa-border)]">
              <p className="text-xs font-medium text-[#D9B978]">{guessFeedback}</p>
              <button
                type="button"
                onClick={() => {
                  setGuessFeedback('');
                  setGuessPoolIdx((i) => i + 1);
                }}
                className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
              >
                Next Star
              </button>
            </div>
          )}
        </div>
      )}

      {/* GAME 2: MEMORY MATCH */}
      {active === 'memory' && (
        <div className="vexa-panel rounded-2xl p-6 max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold">Memory Match</h2>
              <p className="text-xs vexa-text-muted">Moves: {moves} · Matched: {matched.length} / {memorySeed.length}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeck(buildDeck());
                setFlipped([]);
                setMatched([]);
                setMoves(0);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3 text-xs cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {deck.map((card, idx) => {
              const show = flipped.includes(idx) || matched.includes(card.pair);
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => flipCard(idx)}
                  className={`aspect-square rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center p-2 text-center ${
                    show
                      ? 'border-[#D9B978] bg-[#D9B978]/18 text-[#EFD69F]'
                      : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)] hover:border-[#B98AE8]/60'
                  }`}
                >
                  {show ? <span className="font-display text-base">{card.label}</span> : <span className="font-display text-xl text-[#B98AE8]">V</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* GAME 3: FANDOM TRIVIA */}
      {active === 'trivia' && (
        <div className="vexa-panel rounded-2xl p-6 max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#B98AE8] font-medium">{currentQ.region}</span>
            <span className="font-mono text-[#D9B978] tabular-nums">
              Q {(tqIdx % TRIVIA_QUESTIONS.length) + 1}/{TRIVIA_QUESTIONS.length} · Score {tqScore}
            </span>
          </div>
          <h2 className="font-display text-3xl font-semibold leading-snug">{currentQ.question}</h2>
          <div className="space-y-2.5">
            {currentQ.options.map((opt, idx) => {
              const isPicked = tqAnswered === idx;
              const isCorrect = idx === currentQ.correctIndex;
              let cls = 'border-[var(--vexa-border)] bg-[var(--vexa-surface)] hover:border-[#D9B978]/60';
              if (tqAnswered !== null) {
                if (isCorrect) cls = 'border-[#D9B978] bg-[#D9B978]/18';
                else if (isPicked) cls = 'border-[#E88DAF] bg-[#E88DAF]/15';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => pickTrivia(idx)}
                  className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors cursor-pointer ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {tqAnswered !== null && (
            <div className="pt-3 border-t border-[var(--vexa-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs vexa-text-muted">{currentQ.explanation}</p>
              <button
                type="button"
                onClick={() => {
                  setTqAnswered(null);
                  setTqIdx((i) => i + 1);
                }}
                className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer whitespace-nowrap"
              >
                Next Question
              </button>
            </div>
          )}
        </div>
      )}

      {/* GAME 4: DAILY SPIN */}
      {active === 'spin' && (
        <div className="vexa-panel rounded-2xl p-8 max-w-lg mx-auto text-center space-y-6">
          <div>
            <h2 className="font-display text-3xl font-semibold">Daily Free Spin</h2>
            <p className="mt-1 text-xs vexa-text-muted">
              One free spin per day. No paid random prize purchases.
            </p>
          </div>
          <div className="relative mx-auto w-64 h-64">
            <div
              aria-hidden="true"
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-[#D9B978]"
            />
            <svg
              viewBox="0 0 240 240"
              className="h-full w-full drop-shadow-xl"
              style={{
                transform: `rotate(${wheelRot}deg)`,
                transition: 'transform 2.5s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {SPIN_SLICES.map((s, i) => {
                const start = (i * 60 - 90) * (Math.PI / 180);
                const end = ((i + 1) * 60 - 90) * (Math.PI / 180);
                const x1 = 120 + 112 * Math.cos(start);
                const y1 = 120 + 112 * Math.sin(start);
                const x2 = 120 + 112 * Math.cos(end);
                const y2 = 120 + 112 * Math.sin(end);
                const mid = ((i * 60 + 30) - 90) * (Math.PI / 180);
                const tx = 120 + 68 * Math.cos(mid);
                const ty = 120 + 68 * Math.sin(mid);
                return (
                  <g key={s.label}>
                    <path
                      d={`M120,120 L${x1},${y1} A112,112 0 0,1 ${x2},${y2} Z`}
                      fill={s.color}
                      stroke="#D9B978"
                      strokeWidth="1.2"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#F1EAF3"
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${i * 60 + 30}, ${tx}, ${ty})`}
                    >
                      {s.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="120" cy="120" r="18" fill="#D9B978" />
            </svg>
          </div>
          <button
            type="button"
            disabled={spinUsed || spinning}
            onClick={spinWheel}
            className="h-11 rounded-xl bg-[#D9B978] px-7 text-sm font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-45 cursor-pointer"
          >
            {spinUsed ? 'Used Today — Return Tomorrow' : spinning ? 'Spinning…' : 'Spin Daily Wheel'}
          </button>
        </div>
      )}

      {/* GAME 5: COLLECT THE STARS */}
      {active === 'cards' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-3xl font-semibold">Collect the Stars</h2>
              <p className="text-xs vexa-text-muted">
                Rarity reflects collectible artwork design only — zero voting power advantage.
              </p>
            </div>
            <span className="font-mono text-xs text-[#D9B978] tabular-nums">
              {collectedCardIds.length} / {COLLECTIBLE_CARDS.length} unlocked
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {COLLECTIBLE_CARDS.map((card) => {
              const owned = collectedCardIds.includes(card.id);
              const linkedArtist = card.artistId
                ? artists.find((a) => a.id === card.artistId)
                : null;
              return (
                <article
                  key={card.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    owned ? `vexa-panel ${RARITY_BORDER[card.rarity].split(' ')[0]}` : 'bg-[var(--vexa-surface)]/50 border-[var(--vexa-border)] opacity-60'
                  }`}
                >
                  <div className="h-32 rounded-xl overflow-hidden bg-[#1D1528] relative">
                    {owned && linkedArtist?.image_url ? (
                      <img
                        src={linkedArtist.image_url}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="h-full w-full vexa-holo-crest flex items-center justify-center font-display text-2xl text-[#EFD69F]">
                        {owned ? getInitials(card.title) : '?'}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className={`text-[11px] font-semibold ${RARITY_BORDER[card.rarity].split(' ')[1]}`}>
                      {card.rarity} · {card.setName}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold leading-tight">{card.title}</h3>
                    <p className="mt-1 text-[11px] vexa-text-muted">{owned ? 'Collected' : card.unlockRule}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* GAME 6: DAILY FANDOM PUZZLE */}
      {active === 'puzzle' && (
        <div className="vexa-panel rounded-2xl p-6 max-w-xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#D9B978] font-medium">{currentPz.type} · {currentPz.region}</span>
            <button
              type="button"
              onClick={() => {
                setPzIdx((i) => i + 1);
                setPzInput('');
                setPzStatus('');
                setPzHint(false);
              }}
              className="text-[#B98AE8] hover:underline cursor-pointer"
            >
              Next Puzzle
            </button>
          </div>
          <p className="font-display text-3xl font-semibold text-center py-4 rounded-xl bg-[var(--vexa-surface)] tracking-wide">
            {currentPz.prompt}
          </p>
          <form onSubmit={checkPuzzle} className="flex gap-2">
            <input
              type="text"
              value={pzInput}
              onChange={(e) => setPzInput(e.target.value)}
              placeholder="Type your answer…"
              className="h-10 flex-1 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3.5 text-sm"
            />
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] cursor-pointer"
            >
              Submit
            </button>
          </form>
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setPzHint(true)}
              className="text-[#B98AE8] hover:underline cursor-pointer"
            >
              Show hint
            </button>
            {pzStatus && <span className="text-[#D9B978] font-medium">{pzStatus}</span>}
          </div>
          {pzHint && <p className="text-xs vexa-text-muted">Hint: {currentPz.hint}</p>}
        </div>
      )}
    </div>
  );
};
