import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  Link2,
  MessageCircle,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { CompletedDailyRun, DailyEdition } from '../types/game';
import {
  formatWhatsAppShareText,
  getIstMidnightCountdown,
  getVerdictForTotal,
  TIERS,
} from '../engine/scoring';
import { renderTicketStubCanvas } from '../utils/ticketCanvas';
import { useRollingNumber } from '../hooks/useRollingNumber';

interface SummaryScreenProps {
  edition: DailyEdition;
  run: CompletedDailyRun;
  archivalCut: boolean;
  onReplay: () => void;
  onNewUnlimited: () => void;
  onBack: () => void;
}

export function SummaryScreen({
  edition,
  run,
  archivalCut,
  onReplay,
  onNewUnlimited,
  onBack,
}: SummaryScreenProps) {
  const isUnlimited = edition.editionNumber === 0;
  const [expandedRound, setExpandedRound] = useState<number | null>(null);
  const [includeMoviePicks, setIncludeMoviePicks] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [countdown, setCountdown] = useState(() => getIstMidnightCountdown().formatted);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const effectiveRun = useMemo<CompletedDailyRun>(
    () => ({ ...run, archivalCut: run.archivalCut || archivalCut }),
    [run, archivalCut]
  );

  const verdict = getVerdictForTotal(effectiveRun.totalScore);
  const rolledFinalScore = useRollingNumber(effectiveRun.totalScore, 850, 0);
  const shareText = useMemo(
    () => formatWhatsAppShareText(effectiveRun, edition.editionCode),
    [effectiveRun, edition.editionCode]
  );

  // IST midnight live countdown
  useEffect(() => {
    const tick = () => setCountdown(getIstMidnightCountdown().formatted);
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Re-render 1080×1350 Cinema Ticket Stub Canvas whenever toggle or archivalCut changes
  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      if (cancelled || !canvasRef.current) return;
      renderTicketStubCanvas(canvasRef.current, {
        run: effectiveRun,
        editionCode: edition.editionCode,
        includeMoviePicks,
      });
    };

    draw();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw).catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [effectiveRun, edition.editionCode, includeMoviePicks]);

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadTicket = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderTicketStubCanvas(canvas, {
      run: effectiveRun,
      editionCode: edition.editionCode,
      includeMoviePicks,
    });
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const suffix = includeMoviePicks ? 'picks' : 'spoiler-free';
    link.download = `chitram-edition-${edition.editionNumber}-${suffix}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPartyLink = async () => {
    const seedCode = edition.editionCode.replace(/^#/, '');
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?reel=${encodeURIComponent(seedCode)}`
        : `?reel=${seedCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#96938B] transition-colors hover:bg-[#18181D] hover:text-[#F3EFE6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{isUnlimited ? 'Back to Daily Edition' : 'Back to Home'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Verdict Header + Interactive 7-Reel 35mm Footage Print + Staggered Recap */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* Scoreboard Editorial Card */}
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 190, damping: 22 }}
            className="rounded-xl border border-[#32323D] bg-[#18181D]/95 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(243,239,230,0.06)] sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#96938B]">
              <span>
                {isUnlimited ? `UNLIMITED ${edition.editionCode}` : `EDITION ${edition.editionCode}`}
                {effectiveRun.archivalCut ? ' · 35MM CUT' : ''}
              </span>
              {isUnlimited ? (
                <span className="inline-flex items-center gap-1.5 text-[#E2A83B]">
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>RANDOM DRAFT</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#F3EFE6]">
                  <Clock className="h-3.5 w-3.5 text-[#E2A83B]" />
                  <span>NEXT IN {countdown} IST</span>
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, duration: 0.35 }}
                  className="font-display text-4xl leading-none text-[#F3EFE6] sm:text-5xl"
                >
                  {verdict.title}
                </motion.h1>
                <p className="mt-2 text-sm text-[#96938B]">{verdict.subtitle}</p>
              </div>
              <div className="text-left sm:text-right">
                <div className="font-mono-tabular text-4xl font-bold leading-none text-[#E2A83B] sm:text-5xl">
                  {rolledFinalScore.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 font-mono-tabular text-xs text-[#96938B]">
                  / 7,000 FT
                </div>
              </div>
            </div>

            {/* Interactive 7-Reel 35mm Film Strip Print (visualizes footage spooled per reel) */}
            <div className="mt-6 rounded-xl border border-[#282830] bg-[#101015]/95 p-4">
              <div className="mb-3 flex items-center justify-between text-[10px] font-mono-tabular tracking-wider text-[#96938B]">
                <span>REEL BREAKDOWN</span>
                <span>TAP ANY REEL</span>
              </div>
              <div
                aria-label="Seven-reel 35mm footage print chart"
                className="grid h-28 grid-cols-7 items-start gap-2"
              >
                {effectiveRun.results.map((r, idx) => {
                  const tier = TIERS[r.tier];
                  const footagePct = r.score > 0 ? Math.max(18, (r.score / 1000) * 100) : 10;
                  const isSelected = expandedRound === r.roundNumber;
                  return (
                    <button
                      key={r.roundNumber}
                      type="button"
                      onClick={() =>
                        setExpandedRound(isSelected ? null : r.roundNumber)
                      }
                      title={`Reel 0${r.roundNumber}: ${r.matchedAnswer?.canonical ?? 'Assam'} (${r.score} ft · ${tier.label})`}
                      className="group flex h-full flex-col items-center justify-start focus-visible:outline-none"
                    >
                      {/* Mini brass reel cap bar at top */}
                      <div
                        className="mb-1 h-1.5 w-full rounded-[2px] border border-[#2E2E38] bg-[#1D1D24] transition-colors group-hover:border-[#E2A83B]/60"
                        style={{
                          borderColor: isSelected ? tier.color : undefined,
                        }}
                      />

                      {/* Vertical 35mm film-strip well */}
                      <div className="relative flex w-full flex-1 flex-col items-center overflow-hidden rounded-[4px] border border-[#24242E] bg-[#0B0B0F]">
                        {/* Unspooled illuminated 35mm celluloid strip */}
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{
                            delay: 0.18 + idx * 0.06,
                            type: 'spring',
                            stiffness: 180,
                            damping: 20,
                          }}
                          className="relative w-full origin-top transition-opacity group-hover:opacity-100"
                          style={{
                            height: `${footagePct}%`,
                            background:
                              r.score > 0
                                ? `linear-gradient(180deg, ${tier.color}AA 0%, ${tier.color} 100%)`
                                : '#C84B4B80',
                            opacity: isSelected ? 1 : 0.88,
                            boxShadow: isSelected ? `0 0 12px ${tier.color}` : 'none',
                          }}
                        />

                        {/* Left & right mini 35mm sprocket perforations */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0.5 left-[2px] w-[2px] opacity-75"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(180deg, #09090C 0px, #09090C 3px, transparent 3px, transparent 7px)',
                          }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0.5 right-[2px] w-[2px] opacity-75"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(180deg, #09090C 0px, #09090C 3px, transparent 3px, transparent 7px)',
                          }}
                        />

                        {/* Bottom Reel Label */}
                        <span className="relative z-10 mt-auto pb-0.5 font-mono-tabular text-[9px] text-[#96938B] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] group-hover:text-[#F3EFE6]">
                          R{r.roundNumber}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Immediate Mobile Share Strip (above the 7-row log so sharing takes zero scrolling!) */}
            <div className="mt-5 flex flex-col gap-2.5 lg:hidden">
              <div className="grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCopyWhatsApp}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E2A83B] px-4 py-2.5 text-sm font-semibold text-[#0E0E11] transition-colors hover:bg-[#ebb54f] whitespace-nowrap"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied' : 'Copy Result'}</span>
                </motion.button>
                <motion.a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#2E2E3A] bg-[#202027] px-4 py-2.5 text-sm font-medium text-[#F3EFE6] transition-colors hover:bg-[#272730] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 text-[#E2A83B]" />
                  <span>WhatsApp</span>
                </motion.a>
              </div>
              {isUnlimited && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCopyPartyLink}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#282830] bg-[#121217] px-4 py-2 text-xs font-medium text-[#F3EFE6] transition-colors hover:border-[#E2A83B]/40 hover:text-[#E2A83B]"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-[#E2A83B]" /> : <Link2 className="h-3.5 w-3.5 text-[#E2A83B]" />}
                  <span>{copiedLink ? 'Challenge Link Copied' : 'Copy Challenge Link'}</span>
                </motion.button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="font-mono-tabular text-xs text-[#96938B]">
                {effectiveRun.results.filter((r) => r.status === 'answered').length}/7 locked
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onNewUnlimited}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2A83B]/40 bg-[#E2A83B]/12 px-3 py-1.5 text-xs font-semibold text-[#E2A83B] transition-colors hover:bg-[#E2A83B]/20 whitespace-nowrap shrink-0"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>{isUnlimited ? 'New 7 Reels' : 'Unlimited Reels'}</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onReplay}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#96938B] transition-colors hover:bg-[#202027] hover:text-[#F3EFE6] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay</span>
                </motion.button>
              </div>
            </div>
          </motion.section>

          {/* Expandable 7-Round Recap with direct Banisa Examples */}
          <motion.section
            aria-label="Seven-round recap"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.35 }}
            className="rounded-xl border border-[#32323D] bg-[#18181D]/95 p-5 shadow-[inset_0_1px_0_rgba(243,239,230,0.05)] sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-[#282830] pb-3">
              <h2 className="text-xs font-mono-tabular tracking-wider text-[#96938B]">
                7-REEL LOG
              </h2>
              <span className="text-xs font-mono-tabular text-[#96938B]">
                {effectiveRun.results.filter((r) => r.status === 'answered').length}/7 LOCKED
              </span>
            </div>

            <div className="divide-y divide-[#282830]/80">
              {effectiveRun.results.map((result, idx) => {
                const tier = TIERS[result.tier];
                const isExpanded = expandedRound === result.roundNumber;
                const promptDef = edition.rounds.find((p) => p.id === result.promptId);
                const banisaExample = promptDef
                  ? promptDef.answers
                      .filter(
                        (a) =>
                          a.baselinePopularity <= 0.14 &&
                          a.id !== result.matchedAnswer?.id
                      )
                      .slice(0, 2)
                      .map((a) => a.canonical)
                  : [];

                return (
                  <motion.div
                    key={result.roundNumber}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + idx * 0.045, duration: 0.26 }}
                    className="py-1"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedRound(isExpanded ? null : result.roundNumber)
                      }
                      className="flex min-h-[60px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:opacity-90"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-mono-tabular text-xs text-[#96938B] shrink-0">
                          0{result.roundNumber}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-7 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: tier.color }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#F3EFE6]">
                            {result.matchedAnswer ? result.matchedAnswer.canonical : 'Assam'}
                          </div>
                          <div className="truncate text-xs text-[#96938B]">
                            {result.shortLabel}
                            {banisaExample.length > 0 && (
                              <span className="text-[#E2A83B]/85">
                                {' '}· {result.tier === 'banisa' ? 'Alt Banisa' : 'Banisa'}: {banisaExample[0]}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div
                            className="font-mono-tabular text-sm font-semibold"
                            style={{ color: tier.color }}
                          >
                            {result.score > 0 ? `+${result.score} ft` : '0 ft'}
                          </div>
                          <div className="text-[11px] text-[#96938B]">
                            {tier.label}
                          </div>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-[#96938B] transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <div className="mb-3 ml-8 rounded-xl bg-[#0E0E11] px-4 py-3 text-xs leading-relaxed text-[#96938B]">
                            <p className="text-[#F3EFE6]/90">{result.prompt}</p>
                            {(result.matchedAnswer?.subtitle || result.attempts > 0) && (
                              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                                {result.matchedAnswer?.subtitle && (
                                  <span>
                                    Note:{' '}
                                    <strong className="font-medium text-[#F3EFE6]">
                                      {result.matchedAnswer.subtitle}
                                    </strong>
                                  </span>
                                )}
                                {result.attempts > 0 && (
                                  <span>
                                    Guesses:{' '}
                                    <strong className="font-mono-tabular text-[#F3EFE6]">
                                      {result.attempts}
                                    </strong>
                                  </span>
                                )}
                              </div>
                            )}
                            {banisaExample.length > 0 && (
                              <p className="mt-2 text-[#E2A83B]">
                                Banisa examples: {banisaExample.join(' · ')}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </motion.section>
        </div>

        {/* RIGHT COLUMN: Share Actions + Live 1080×1350 Vintage Ticket Stub Generator */}
        <motion.aside
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="flex flex-col gap-5 lg:col-span-5"
        >
          {/* WhatsApp Spoiler-Free Share Card (desktop primary; mobile already has instant share above) */}
          <section className="hidden rounded-xl border border-[#32323D] bg-[#18181D]/95 p-5 shadow-[inset_0_1px_0_rgba(243,239,230,0.05)] lg:block">
            <h2 className="text-xs font-mono-tabular tracking-wider text-[#96938B]">
              SHARE RESULT
            </h2>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-[#282830] bg-[#0E0E11] p-3.5 font-mono-tabular text-xs leading-relaxed text-[#F3EFE6]">
              {shareText}
            </pre>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleCopyWhatsApp}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E2A83B] px-4 py-2.5 text-sm font-semibold text-[#0E0E11] transition-colors duration-150 hover:bg-[#ebb54f] whitespace-nowrap"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy Result'}</span>
              </motion.button>

              <motion.a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#282830] bg-[#202027] px-4 py-2.5 text-sm font-medium text-[#F3EFE6] transition-colors hover:border-[#3c3c48] hover:bg-[#272730] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-[#E2A83B]" />
                <span>WhatsApp</span>
              </motion.a>
            </div>

            {isUnlimited && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCopyPartyLink}
                className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#282830] bg-[#121217] px-4 py-2 text-xs font-medium text-[#F3EFE6] transition-colors hover:border-[#E2A83B]/40 hover:text-[#E2A83B]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-[#E2A83B]" /> : <Link2 className="h-3.5 w-3.5 text-[#E2A83B]" />}
                <span>{copiedLink ? 'Challenge Link Copied' : 'Copy Challenge Link'}</span>
              </motion.button>
            )}
          </section>

          {/* 1080×1350 Vintage Cinema Ticket Stub PNG Generator */}
          <section className="rounded-xl border border-[#32323D] bg-[#18181D]/95 p-5 shadow-[inset_0_1px_0_rgba(243,239,230,0.05)]">
            <div className="flex flex-col gap-2">
              <h2 className="text-xs font-mono-tabular tracking-wider text-[#96938B]">
                TICKET STUB
              </h2>
              <label className="inline-flex min-h-[36px] w-fit cursor-pointer items-center gap-2 text-xs text-[#F3EFE6]">
                <input
                  type="checkbox"
                  checked={includeMoviePicks}
                  onChange={(e) => setIncludeMoviePicks(e.target.checked)}
                  className="h-4 w-4 rounded border-[#282830] bg-[#0E0E11] accent-[#E2A83B]"
                />
                <span className="select-none">Show my picks</span>
              </label>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-[#282830] bg-[#0E0E11]">
              <canvas
                ref={canvasRef}
                data-testid="ticket-stub-canvas"
                aria-label="Generated 1080 by 1350 vintage cinema ticket stub preview"
                className="block h-auto w-full"
              />
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleDownloadTicket}
              className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2A83B]/40 bg-[#E2A83B]/12 px-4 py-2.5 text-sm font-semibold text-[#E2A83B] transition-colors hover:bg-[#E2A83B]/20"
            >
              <Download className="h-4 w-4" />
              <span>Download Ticket</span>
            </motion.button>
          </section>
        </motion.aside>
      </div>
    </main>
  );
}
