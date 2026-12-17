import { useEffect, useRef } from 'react';

interface ProjectorEmblemProps {
  spinning?: boolean;
  archivalCut?: boolean;
}

/**
 * Hand-crafted inline SVG 35mm Carbon-Arc Cinema Projector & Dual Reels
 * with subtle pointer parallax tilt.
 */
export function ProjectorEmblem({ spinning = true, archivalCut = false }: ProjectorEmblemProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const onMove = (e: PointerEvent) => {
      if (!wrapRef.current || window.innerWidth < 768) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      wrapRef.current.style.transform = `perspective(700px) rotateY(${(nx * 5).toFixed(2)}deg) rotateX(${(-ny * 3.5).toFixed(2)}deg)`;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative mx-auto flex items-center justify-center transition-transform duration-200 ease-out will-change-transform"
    >
      <svg
        width="184"
        height="96"
        viewBox="0 0 184 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="beamCone" x1="130" y1="53" x2="196" y2="53" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E2A83B" stopOpacity={archivalCut ? '0.62' : '0.4'} />
            <stop offset="60%" stopColor="#E2A83B" stopOpacity={archivalCut ? '0.18' : '0.1'} />
            <stop offset="100%" stopColor="#E2A83B" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="arcGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F3EFE6" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#E2A83B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#E2A83B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm projection beam exiting lens */}
        <polygon points="132,45 198,16 198,90 132,61" fill="url(#beamCone)" />

        {/* Left Feed Reel (with wound celluloid ring) */}
        <g className={spinning ? 'origin-[52px_28px] animate-[spin_12s_linear_infinite]' : ''}>
          <circle cx="52" cy="28" r="22" fill="#141419" stroke="#E2A83B" strokeWidth="1.5" strokeOpacity="0.9" />
          <circle cx="52" cy="28" r="17.5" fill="none" stroke="#E2A83B" strokeWidth="2.5" strokeOpacity="0.22" />
          <circle cx="52" cy="28" r="14" stroke="#2D2D38" strokeWidth="1" />
          <circle cx="52" cy="15" r="3.4" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="52" cy="41" r="3.4" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="39" cy="28" r="3.4" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="65" cy="28" r="3.4" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="52" cy="28" r="4.2" fill="#E2A83B" />
          <circle cx="52" cy="28" r="1.4" fill="#0E0E11" />
        </g>

        {/* Right Take-up Reel */}
        <g className={spinning ? 'origin-[103px_26px] animate-[spin_12s_linear_infinite]' : ''}>
          <circle cx="103" cy="26" r="19.5" fill="#141419" stroke="#E2A83B" strokeWidth="1.5" strokeOpacity="0.9" />
          <circle cx="103" cy="26" r="15" fill="none" stroke="#E2A83B" strokeWidth="2" strokeOpacity="0.2" />
          <circle cx="103" cy="26" r="12" stroke="#2D2D38" strokeWidth="1" />
          <circle cx="103" cy="14.5" r="3" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="103" cy="37.5" r="3" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="91.5" cy="26" r="3" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="114.5" cy="26" r="3" fill="#0B0B0E" stroke="#96938B" strokeWidth="0.9" />
          <circle cx="103" cy="26" r="3.6" fill="#E2A83B" />
          <circle cx="103" cy="26" r="1.2" fill="#0E0E11" />
        </g>

        {/* Threaded film loop connecting reels through gate */}
        <path
          d="M70 18 C79 30, 84 30, 87 20"
          stroke="#E2A83B"
          strokeWidth="1.2"
          strokeOpacity="0.55"
        />

        {/* Carbon-Arc Projector Chassis */}
        <rect x="44" y="40" width="72" height="36" rx="5" fill="#17171D" stroke="#363643" strokeWidth="1.5" />
        {/* Lamphouse louvers */}
        <line x1="51" y1="47" x2="51" y2="69" stroke="#2B2B36" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="55" y1="47" x2="55" y2="69" stroke="#2B2B36" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="59" y1="47" x2="59" y2="69" stroke="#2B2B36" strokeWidth="1.5" strokeLinecap="round" />

        {/* Film Gate Mechanism + Warm Illuminated Aperture */}
        <rect x="65" y="46" width="38" height="24" rx="3" fill="#0D0D11" stroke="#2A2A34" strokeWidth="1" />
        <circle cx="84" cy="58" r="13" fill="url(#arcGlow)" />
        <rect x="72" y="52" width="24" height="12" rx="1.5" fill="#E2A83B" fillOpacity="0.28" stroke="#E2A83B" strokeWidth="0.9" />

        {/* Stepped Lens Barrel */}
        <rect x="116" y="48" width="6" height="18" rx="1" fill="#252530" stroke="#3D3D4A" strokeWidth="1" />
        <path d="M122 47 L134 42 L134 64 L122 59 Z" fill="#22222C" stroke="#E2A83B" strokeWidth="1.2" strokeOpacity="0.78" />
        <ellipse cx="134" cy="53" rx="2.4" ry="11" fill="#E2A83B" fillOpacity="0.9" />

        {/* Heavy Cinema Stand Base */}
        <path d="M62 76 L50 90 M98 76 L110 90 M80 76 L80 90" stroke="#3D3D4B" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="46" y1="90" x2="114" y2="90" stroke="#2A2A35" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}
