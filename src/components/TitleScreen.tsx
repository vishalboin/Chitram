import { motion } from 'motion/react';
import { ArrowRight, RotateCcw, Shuffle, Ticket } from 'lucide-react';
import { CompletedDailyRun, DailyEdition } from '../types/game';
import { RARITY_TRACK_TIERS, TIERS } from '../engine/scoring';
import { ProjectorEmblem } from './ProjectorEmblem';
import { ReelBuddy } from './ReelBuddy';

interface TitleScreenProps {
  edition: DailyEdition;
  existingRun: CompletedDailyRun | null;
  archivalCut: boolean;
  onStartGame: (isPracticeReplay: boolean) => void;
  onStartUnlimited: () => void;
  onViewSummary: () => void;
}

export function TitleScreen({
  edition,
  existingRun,
  archivalCut,
  onStartGame,
  onStartUnlimited,
  onViewSummary,
}: TitleScreenProps) {
  return (
    <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 py-6 sm:px-8 sm:py-10">
      <div className="relative mx-auto w-full max-w-2xl text-center">
        {/* Charming Babu Reel companion greeting player at the Film Leader */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.45, type: 'spring', stiffness: 160, damping: 16 }}
          className="absolute top-12 -left-12 hidden md:block"
        >
          <ReelBuddy mood={archivalCut ? 'rare' : 'idle'} color="#E2A83B" />
        </motion.div>

        {/* Bespoke animated 35mm Projector & Dual Film Reels centerpiece */}
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 160, damping: 18 }}
        >
          <ProjectorEmblem spinning archivalCut={archivalCut} />
        </motion.div>

        {/* Clean unboxed editorial metadata */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.35 }}
          className="mt-4 flex items-center justify-center gap-2.5 text-xs font-mono-tabular text-[#96938B]"
        >
          <span>EDITION {edition.editionCode}</span>
          <span aria-hidden="true">·</span>
          <span>7 REELS</span>
          <span aria-hidden="true">·</span>
          <span>25S EACH</span>
          <span aria-hidden="true">·</span>
          <span>7,000 FT MAX</span>
        </motion.div>

        {/* Hero Title Lockup with warm marquee cinema shimmer */}
        <motion.h1
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.16, type: 'spring', stiffness: 170, damping: 20 }}
          className="animate-marquee-flicker mt-4 flex flex-col items-center gap-1 text-balance"
        >
          <span className="font-telugu text-4xl font-semibold tracking-tight text-[#E2A83B] sm:text-5xl drop-shadow-[0_0_18px_rgba(226,168,59,0.28)]">
            చిత్రం
          </span>
          <span className="font-display text-6xl leading-[0.95] tracking-[0.06em] text-[#F3EFE6] sm:text-7xl">
            CHITRAM
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.35 }}
          className="mx-auto mt-4 max-w-md text-balance text-[15px] leading-relaxed text-[#96938B] sm:text-base"
        >
          Unspool all seven 35mm reels before the clock runs out. Rarer Telugu cinema cuts earn up to 1,000 ft per reel.
        </motion.p>

        {/* Primary Action Cluster */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, type: 'spring', stiffness: 180, damping: 20 }}
          className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          {existingRun ? (
            <>
              <motion.button
                type="button"
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                onClick={onViewSummary}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#E2A83B] px-7 py-3 text-sm font-semibold text-[#0E0E11] shadow-[0_8px_28px_rgba(226,168,59,0.24),inset_0_1px_0_rgba(255,255,255,0.28)] transition-colors duration-150 hover:bg-[#ebb54f] sm:w-auto whitespace-nowrap shrink-0"
              >
                <Ticket className="h-4 w-4" />
                <span>View Today’s Ticket ({existingRun.totalScore.toLocaleString('en-IN')} ft)</span>
              </motion.button>
              <motion.button
                type="button"
                data-start="true"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onStartGame(true)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#32323D] bg-[#18181D]/90 px-6 py-3 text-sm font-medium text-[#F3EFE6] shadow-[inset_0_1px_0_rgba(243,239,230,0.05)] transition-colors hover:border-[#454554] hover:bg-[#202027] sm:w-auto whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-[#96938B]" />
                <span>Replay Edition {edition.editionCode}</span>
              </motion.button>
            </>
          ) : (
            <>
              <motion.button
                type="button"
                data-start="true"
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onStartGame(false)}
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#E2A83B] px-8 py-3.5 text-[15px] font-semibold text-[#0E0E11] shadow-[0_10px_34px_rgba(226,168,59,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] transition-colors duration-150 hover:bg-[#ebb54f] sm:w-auto whitespace-nowrap shrink-0"
              >
                <span>Play Edition {edition.editionCode}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onStartUnlimited}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-[#32323D] bg-[#18181D]/90 px-6 py-3.5 text-[15px] font-medium text-[#F3EFE6] shadow-[inset_0_1px_0_rgba(243,239,230,0.05)] transition-colors hover:border-[#E2A83B]/50 hover:bg-[#202027] sm:w-auto whitespace-nowrap shrink-0"
              >
                <Shuffle className="h-4 w-4 text-[#E2A83B]" />
                <span>Unlimited Reels</span>
              </motion.button>
            </>
          )}
        </motion.div>

        {existingRun && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.38, duration: 0.3 }}
            className="mt-3 flex justify-center"
          >
            <button
              type="button"
              onClick={onStartUnlimited}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#96938B] transition-colors hover:bg-[#18181D] hover:text-[#E2A83B]"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#E2A83B]" />
              <span>Play Unlimited Reels (Instant Dynamic Draft)</span>
            </button>
          </motion.div>
        )}
      </div>

      {/* Editorial 4-tier Rarity Calibration Rule — open negative-space layout */}
      <motion.section
        aria-label="Rarity scoring tiers"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.42, duration: 0.4 }}
        className="mx-auto mt-10 w-full max-w-2xl border-t border-[#282830]/85 pt-5 sm:mt-12"
      >
        <div className="flex items-baseline justify-between">
          <h2 className="text-[11px] font-mono-tabular tracking-widest text-[#96938B]">
            REEL FOOTAGE · 1,000 FT PER REEL
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#C84B4B]">
            Assam · 0 ft
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {RARITY_TRACK_TIERS.map((tierId, idx) => {
            const tier = TIERS[tierId];
            return (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.48 + idx * 0.06, duration: 0.3 }}
                className="flex flex-col gap-1"
              >
                <div
                  className="h-[3px] w-full rounded-full"
                  style={{ backgroundColor: tier.color }}
                />
                <div className="mt-1.5 text-[13px] font-semibold text-[#F3EFE6]">
                  {tier.label}
                </div>
                <div className="font-mono-tabular text-xs text-[#96938B]">
                  {tier.minScore}–{tier.maxScore.toLocaleString('en-IN')} ft
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
    </main>
  );
}
