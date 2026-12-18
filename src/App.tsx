import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ARCHIVAL_TFI_QUOTES } from './data/day1';
import { getActiveDailyEdition, getDailyEditionByNumber } from './engine/dailySchedule';
import { draftDynamicEdition } from './engine/dynamicCatalog';
import { CompletedDailyRun, DailyEdition, GamePhase, PlayerStats, RoundResult, TierId } from './types/game';
import {
  applyCompletedRunToStats,
  loadCompletedRun,
  loadExtraPickCounts,
  loadPlayerStats,
  recordLocalPick,
  saveCompletedRun,
  savePlayerStats,
} from './engine/storage';
import { BackdropBurst, CinemaBackdrop, LiveReelMotion } from './components/CinemaBackdrop';
import { TollywoodDioramaLayer } from './components/TollywoodDioramaLayer';
import { Header } from './components/Header';
import { TitleScreen } from './components/TitleScreen';
import { FilmLeaderCountdown } from './components/FilmLeaderCountdown';
import { ReelStage } from './components/ReelStage';
import { SummaryScreen } from './components/SummaryScreen';
import { ReelFootageGauge } from './components/ReelFootageGauge';
import { RulesModal } from './components/RulesModal';
import { StatsModal } from './components/StatsModal';
import { PartyMode } from './components/party/PartyMode';
import { isSoundMuted, playProjectorClack, playReelAdvance, setSoundMuted } from './utils/sound';
import { TIERS } from './engine/scoring';
import { buildExpeditionDioramaOrder, DioramaSceneId } from './utils/tollywoodDiorama';

function resolveDailyEditionFromUrl(): DailyEdition {
  if (typeof window !== 'undefined') {
    const dayParam = new URLSearchParams(window.location.search).get('day');
    if (dayParam) {
      const parsed = Number.parseInt(dayParam, 10);
      if (Number.isFinite(parsed) && parsed >= 1) {
        return getDailyEditionByNumber(parsed);
      }
    }
  }
  return getActiveDailyEdition();
}

export default function App() {
  const [dailyEdition, setDailyEdition] = useState<DailyEdition>(() => resolveDailyEditionFromUrl());
  const [edition, setEdition] = useState<DailyEdition>(() => {
    if (typeof window !== 'undefined') {
      const reelParam = new URLSearchParams(window.location.search).get('reel');
      if (reelParam && reelParam.trim().length > 0) {
        return draftDynamicEdition({ seed: reelParam.trim() }).edition;
      }
    }
    return dailyEdition;
  });

  const [savedRun, setSavedRun] = useState<CompletedDailyRun | null>(() =>
    loadCompletedRun(dailyEdition.editionNumber)
  );
  const [stats, setStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [extraPickCounts, setExtraPickCounts] = useState<Record<string, number>>(() =>
    loadExtraPickCounts()
  );

  const [partyOpen, setPartyOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('party') === '1';
    }
    return false;
  });
  const [partyAutostart] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('party') === '1' && params.get('autostart') === '1';
    }
    return false;
  });

  const [phase, setPhase] = useState<GamePhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('party') !== '1' && (params.get('autostart') === '1' || params.get('reel'))) {
        return 'playing';
      }
    }
    return 'title';
  });

  const [isPracticeReplay, setIsPracticeReplay] = useState(false);
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundResults, setRoundResults] = useState<RoundResult[]>([]);
  const [latestResult, setLatestResult] = useState<RoundResult | null>(null);
  const [activeCompletedRun, setActiveCompletedRun] = useState<CompletedDailyRun | null>(
    savedRun
  );

  const [rulesOpen, setRulesOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [isUrgent, setIsUrgent] = useState(false);
  const [burst, setBurst] = useState<BackdropBurst | null>(null);
  const [dioramaOrder, setDioramaOrder] = useState<DioramaSceneId[]>(() =>
    buildExpeditionDioramaOrder(`${Date.now()}-${Math.random()}`)
  );

  // Synced 60fps continuous 35mm reel state (liveRef drives canvas smoothly; display state drives gauge)
  const liveReelRef = useRef<LiveReelMotion>({
    footage: 0,
    velocity: 0,
    accentColor: '#E2A83B',
    jammed: false,
  });
  const [liveGaugeFootage, setLiveGaugeFootage] = useState(0);
  const [latestDelta, setLatestDelta] = useState(0);
  const [latestTier, setLatestTier] = useState<TierId | null>(null);
  const [deltaKey, setDeltaKey] = useState(0);

  // 35mm Archival Cut Easter Egg (5 taps on logo)
  const [archivalCut, setArchivalCut] = useState(false);
  const [flickerKey, setFlickerKey] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const tapTimestampsRef = useRef<number[]>([]);

  // Mirror state machine to document.body.dataset for testability
  useEffect(() => {
    if (partyOpen) return;
    document.body.dataset.state = phase;
    document.body.dataset.archival = archivalCut ? 'true' : 'false';
  }, [phase, archivalCut, partyOpen]);

  // Rotate TFI archival quotes once 35mm Easter Egg is unlocked
  useEffect(() => {
    if (!archivalCut) return;
    const interval = window.setInterval(() => {
      setQuoteIdx((idx) => (idx + 1) % ARCHIVAL_TFI_QUOTES.length);
    }, 6500);
    return () => window.clearInterval(interval);
  }, [archivalCut]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  // Auto-advance to the next IST daily edition at midnight when on Title screen
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (new URLSearchParams(window.location.search).get('day')) return;
    const interval = window.setInterval(() => {
      const latest = getActiveDailyEdition();
      if (latest.editionNumber !== dailyEdition.editionNumber) {
        setDailyEdition(latest);
        setSavedRun(loadCompletedRun(latest.editionNumber));
        if (phase === 'title') {
          setEdition(latest);
        }
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [dailyEdition.editionNumber, phase]);

  const recentPromptKeysRef = useRef<string[]>([]);

  const resetLiveReel = useCallback(() => {
    liveReelRef.current = {
      footage: 0,
      velocity: 0,
      accentColor: '#E2A83B',
      jammed: false,
    };
    setLiveGaugeFootage(0);
    setLatestDelta(0);
    setLatestTier(null);
    setDeltaKey(0);
  }, []);

  const rerollDioramaOrder = useCallback(() => {
    setDioramaOrder(buildExpeditionDioramaOrder(`${Date.now()}-${Math.random()}`));
  }, []);

  const handleStartGame = useCallback((practice: boolean) => {
    setEdition(dailyEdition);
    setIsPracticeReplay(practice);
    setRoundIndex(0);
    setRoundResults([]);
    setLatestResult(null);
    resetLiveReel();
    rerollDioramaOrder();
    // Keep snappy 3-2-1 leader on fresh Daily play; jump straight in on Replays
    setPhase(practice ? 'playing' : 'countdown');
  }, [dailyEdition, resetLiveReel, rerollDioramaOrder]);

  const handleReplayActiveEdition = useCallback(() => {
    setIsPracticeReplay(true);
    setRoundIndex(0);
    setRoundResults([]);
    setLatestResult(null);
    resetLiveReel();
    rerollDioramaOrder();
    setPhase('playing');
  }, [resetLiveReel, rerollDioramaOrder]);

  const handleStartUnlimited = useCallback(() => {
    const drafted = draftDynamicEdition({
      excludeKeys: recentPromptKeysRef.current,
    });
    // Keep up to last 21 prompt keys excluded so back-to-back drafts feel fresh
    recentPromptKeysRef.current = [...recentPromptKeysRef.current, ...drafted.promptKeys].slice(-21);

    setEdition(drafted.edition);
    setIsPracticeReplay(false);
    setRoundIndex(0);
    setRoundResults([]);
    setLatestResult(null);
    resetLiveReel();
    rerollDioramaOrder();
    setPhase('playing');
  }, [resetLiveReel, rerollDioramaOrder]);

  // Keyboard Enter / Space start shortcut on Title Screen
  useEffect(() => {
    if (partyOpen || phase !== 'title' || rulesOpen || statsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT') return;
        e.preventDefault();
        if (savedRun) {
          setActiveCompletedRun(savedRun);
          setPhase('summary');
        } else {
          handleStartGame(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [partyOpen, phase, rulesOpen, statsOpen, savedRun, handleStartGame]);

  // 5-tap Easter Egg on "చిత్రం · CHITRAM" logo + Home navigation from Summary
  const handleLogoTap = useCallback(() => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2800);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      playProjectorClack();
      setFlickerKey((k) => k + 1);
      setArchivalCut(true);
      setQuoteIdx((idx) => (idx + 1) % ARCHIVAL_TFI_QUOTES.length);

      if (activeCompletedRun && !activeCompletedRun.archivalCut) {
        const stamped = { ...activeCompletedRun, archivalCut: true };
        setActiveCompletedRun(stamped);
        setSavedRun(stamped);
        saveCompletedRun(stamped);
      }
      return;
    }

    if (phase === 'summary') {
      setPhase('title');
    }
  }, [activeCompletedRun, phase]);

  const handleRoundComplete = useCallback((result: RoundResult) => {
    setIsUrgent(false);
    setLatestTier(null);
    setLatestDelta(0);
    if (result.matchedAnswer) {
      const updatedCounts = recordLocalPick(result.matchedAnswer.id);
      setExtraPickCounts(updatedCounts);
    }
    setRoundResults((prev) => [...prev, result]);
    setLatestResult(result);
    setPhase('reveal');
  }, []);

  const handleLiveFootageChange = useCallback((footage: number, activeTier: TierId | null) => {
    setLiveGaugeFootage(footage);
    setLatestTier(activeTier);
  }, []);

  const handlePlungeLanded = useCallback(
    (result: RoundResult) => {
      const newTotal = roundResults.reduce((sum, r) => sum + r.score, 0);
      setLiveGaugeFootage(newTotal);
      setLatestDelta(result.score);
      setLatestTier(result.tier);
      setDeltaKey((k) => k + 1);
      setBurst({
        key: Date.now(),
        color: TIERS[result.tier].color,
        intensity: result.score > 0 ? Math.min(1, Math.max(0.28, result.score / 1000)) : 0,
      });
    },
    [roundResults]
  );

  const handleAdvanceFromReveal = useCallback(() => {
    playReelAdvance();
    if (roundIndex + 1 < edition.rounds.length) {
      setRoundIndex((idx) => idx + 1);
      setLatestResult(null);
      setPhase('playing');
      return;
    }

    const totalScore = roundResults.reduce((sum, r) => sum + r.score, 0);
    const completedRun: CompletedDailyRun = {
      editionNumber: edition.editionNumber,
      completedAtIso: new Date().toISOString(),
      totalScore,
      archivalCut,
      results: roundResults,
    };

    const updatedStats = applyCompletedRunToStats(stats, completedRun, isPracticeReplay);
    setStats(updatedStats);
    savePlayerStats(updatedStats);

    if (edition.editionNumber > 0 && (!isPracticeReplay || !savedRun)) {
      setSavedRun(completedRun);
      saveCompletedRun(completedRun);
    }

    setActiveCompletedRun(completedRun);
    setPhase('summary');
  }, [
    roundIndex,
    edition.rounds.length,
    edition.editionNumber,
    roundResults,
    archivalCut,
    stats,
    isPracticeReplay,
    savedRun,
  ]);

  const runningScore = roundResults.reduce((sum, r) => sum + r.score, 0);
  // Consecutive Cult Fan / Banisa streak (exclude unlanded current round during active drop)
  const streakPool =
    phase === 'reveal' && latestTier === null
      ? roundResults.slice(0, -1)
      : roundResults;
  let rareStreak = 0;
  for (let i = streakPool.length - 1; i >= 0; i--) {
    if (streakPool[i].tier === 'cult' || streakPool[i].tier === 'banisa') {
      rareStreak += 1;
    } else {
      break;
    }
  }

  const backdropScore =
    phase === 'summary' && activeCompletedRun
      ? activeCompletedRun.totalScore
      : phase === 'reveal'
      ? liveGaugeFootage
      : runningScore;
  const currentQuote = ARCHIVAL_TFI_QUOTES[quoteIdx];

  if (partyOpen) {
    return (
      <MotionConfig reducedMotion="user">
        <PartyMode
          maxStreak={stats.maxStreak}
          muted={muted}
          autostartBots={partyAutostart}
          onToggleMute={handleToggleMute}
          onExit={() => {
            setPartyOpen(false);
            setPhase('title');
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-[100dvh] flex-col bg-[#0E0E11] text-[#F3EFE6]">
        {/* Continuous Realistic Full-Viewport 35mm Film Reel World */}
        <CinemaBackdrop
          phase={phase}
          runningScore={backdropScore}
          roundNumber={roundIndex + 1}
          archivalCut={archivalCut}
          isUrgent={phase === 'playing' && isUrgent}
          rareStreak={rareStreak}
          burst={burst}
          liveReelRef={liveReelRef}
        />

        {/* Depth-Gated Isometric Tollywood Miniature Dioramas (Pop up after Q3 as deeper reels open!) */}
        <TollywoodDioramaLayer
          phase={phase}
          archivalCut={archivalCut}
          roundNumber={roundIndex + 1}
          dioramaOrder={dioramaOrder}
        />

        {/* Subtle SVG film grain overlay */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-30 ${
            archivalCut ? 'film-grain film-grain-archival' : 'film-grain'
          }`}
        />

        {/* Brief 35mm projector flicker flash when Easter egg unlocks */}
        {flickerKey > 0 && (
          <div
            key={flickerKey}
            aria-hidden="true"
            className="animate-projector-flicker pointer-events-none fixed inset-0 z-40 bg-[#E2A83B]"
          />
        )}

        <Header
          editionCode={edition.editionCode}
          archivalCut={archivalCut}
          muted={muted}
          onToggleMute={handleToggleMute}
          onLogoTap={handleLogoTap}
          onOpenRules={() => setRulesOpen(true)}
          onOpenStats={() => setStatsOpen(true)}
        />

        {/* Right-Side Unspooling 35mm Film Strip Footage Gauge */}
        <ReelFootageGauge
          phase={phase}
          score={backdropScore}
          latestDelta={latestDelta}
          latestTier={latestTier}
          deltaKey={deltaKey}
        />

        {/* Seamless Spring Phase & Reel Transitions */}
        <AnimatePresence mode="wait">
          {phase === 'title' && (
            <motion.div
              key="phase-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.22 }}
              className="flex flex-1 flex-col"
            >
              <TitleScreen
                edition={dailyEdition}
                existingRun={savedRun}
                archivalCut={archivalCut}
                onStartGame={handleStartGame}
                onStartUnlimited={handleStartUnlimited}
                onStartParty={() => setPartyOpen(true)}
                onViewSummary={() => {
                  if (savedRun) {
                    setEdition(dailyEdition);
                    setActiveCompletedRun(savedRun);
                    setPhase('summary');
                  }
                }}
              />
            </motion.div>
          )}

          {phase === 'countdown' && (
            <motion.div
              key="phase-countdown"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col"
            >
              <FilmLeaderCountdown
                editionCode={edition.editionCode}
                onComplete={() => setPhase('playing')}
              />
            </motion.div>
          )}

          {(phase === 'playing' || phase === 'reveal') && (
            <motion.div
              key="phase-reel-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.22 }}
              className="flex flex-1 flex-col"
            >
              <ReelStage
                phase={phase}
                round={edition.rounds[roundIndex]}
                totalRounds={edition.rounds.length}
                completedResults={roundResults}
                latestResult={latestResult}
                runningScore={runningScore}
                extraPickCounts={extraPickCounts}
                liveReelRef={liveReelRef}
                onLiveFootageChange={handleLiveFootageChange}
                onUrgencyChange={setIsUrgent}
                onRoundComplete={handleRoundComplete}
                onPlungeLanded={handlePlungeLanded}
                onAdvance={handleAdvanceFromReveal}
              />
            </motion.div>
          )}

          {phase === 'summary' && activeCompletedRun && (
            <motion.div
              key="phase-summary"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.26 }}
              className="flex flex-1 flex-col"
            >
              <SummaryScreen
                edition={edition}
                run={activeCompletedRun}
                archivalCut={archivalCut}
                onReplay={handleReplayActiveEdition}
                onNewUnlimited={handleStartUnlimited}
                onBack={() => {
                  setEdition(dailyEdition);
                  setPhase('title');
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rotating TFI Archival Quote Strip (unlocked via 5-tap Easter egg) */}
        {archivalCut && (
          <footer
            data-testid="archival-quote-bar"
            className="relative z-10 border-t border-[#E2A83B]/20 bg-[#0E0E11]/90 px-4 py-3 text-center"
          >
            <p className="mx-auto max-w-2xl text-xs italic text-[#E2A83B]/90">
              {currentQuote.quote}{' '}
              <span className="not-italic font-mono-tabular text-[#96938B]">
                — {currentQuote.film} ({currentQuote.year})
              </span>
            </p>
          </footer>
        )}

        <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
        <StatsModal open={statsOpen} stats={stats} onClose={() => setStatsOpen(false)} />
      </div>
    </MotionConfig>
  );
}
