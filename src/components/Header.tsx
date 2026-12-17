import { BarChart3, HelpCircle, Volume2, VolumeX } from 'lucide-react';

interface HeaderProps {
  editionCode: string;
  archivalCut: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onLogoTap: () => void;
  onOpenRules: () => void;
  onOpenStats: () => void;
}

export function Header({
  editionCode,
  archivalCut,
  muted,
  onToggleMute,
  onLogoTap,
  onOpenRules,
  onOpenStats,
}: HeaderProps) {
  return (
    <header className="relative z-20 w-full bg-gradient-to-b from-[#0E0E11]/85 via-[#0E0E11]/40 to-transparent">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-8">
        <button
          type="button"
          onClick={onLogoTap}
          aria-label="CHITRAM logo"
          className="group flex min-h-[44px] items-center gap-2.5 text-left transition-opacity hover:opacity-90 active:scale-[0.99] whitespace-nowrap shrink-0"
        >
          <span className="font-telugu text-[19px] font-semibold leading-none tracking-tight text-[#F3EFE6]">
            చిత్రం
          </span>
          <span aria-hidden="true" className="text-[#E2A83B] text-base leading-none">
            ·
          </span>
          <span className="font-display text-[23px] leading-none tracking-[0.04em] text-[#F3EFE6]">
            CHITRAM
          </span>
          <span className="ml-1 font-mono-tabular text-xs text-[#96938B]">
            {editionCode}
          </span>
          {archivalCut && (
            <span className="ml-1 font-mono-tabular text-[11px] font-semibold tracking-wider text-[#E2A83B]">
              35MM
            </span>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#96938B] transition-colors hover:bg-[#18181D]/90 hover:text-[#F3EFE6]"
          >
            {muted ? (
              <VolumeX className="h-[18px] w-[18px]" strokeWidth={1.75} />
            ) : (
              <Volume2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            aria-label="View streak and statistics"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#96938B] transition-colors hover:bg-[#18181D]/90 hover:text-[#F3EFE6]"
          >
            <BarChart3 className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label="How to play"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#96938B] transition-colors hover:bg-[#18181D]/90 hover:text-[#F3EFE6]"
          >
            <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}
