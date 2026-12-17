import { BoxOfficeAvatarId } from '../../types/party';
import { getBoxOfficeAvatar } from '../../data/boxOfficeAvatars';

interface BoxOfficeAvatarBadgeProps {
  avatarId: BoxOfficeAvatarId;
  size?: number;
  gold?: boolean;
  locked?: boolean;
  active?: boolean;
  panic?: boolean;
  lookDir?: 1 | -1;
}

export function BoxOfficeAvatarBadge({
  avatarId,
  size = 64,
  gold = false,
  locked = false,
  active = false,
  panic = false,
  lookDir = 1,
}: BoxOfficeAvatarBadgeProps) {
  const meta = getBoxOfficeAvatar(avatarId);
  const accent = locked ? '#52525E' : gold ? '#FFD166' : panic ? '#FF6B6B' : meta.color;
  const contour = '#09090D';
  const eyeWhite = locked ? '#5E5E68' : panic ? '#FFE5E5' : '#F8F5EC';
  const pupil = '#0C0C10';

  const renderProfileEyes = (
    backX: number,
    frontX: number,
    y: number,
    r = 3.2,
    angry = false
  ) => (
    <g>
      {/* Far eye slightly smaller for 3/4 side profile depth */}
      <ellipse cx={backX} cy={y - 0.3} rx={r * 0.78} ry={r * 0.92} fill={eyeWhite} stroke={contour} strokeWidth="1.2" />
      {/* Near eye larger & expressive */}
      <ellipse cx={frontX} cy={y} rx={r} ry={r * 1.05} fill={eyeWhite} stroke={contour} strokeWidth="1.2" />
      {!locked && (
        <>
          <circle
            cx={backX + (panic ? 0.5 : 0.9)}
            cy={y - (panic ? 0.3 : 0)}
            r={panic ? r * 0.36 : r * 0.46}
            fill={pupil}
          />
          <circle
            cx={frontX + (panic ? 0.7 : 1.1)}
            cy={y - (panic ? 0.3 : 0)}
            r={panic ? r * 0.4 : r * 0.52}
            fill={pupil}
          />
          <circle cx={backX + 0.1} cy={y - r * 0.35} r={r * 0.22} fill="#FFFFFF" />
          <circle cx={frontX + 0.2} cy={y - r * 0.35} r={r * 0.26} fill="#FFFFFF" />
          {(angry || panic) && (
            <>
              <path
                d={
                  panic
                    ? `M${backX - 2.6} ${y - r - 1.5} Q${backX} ${y - r - 3.8} ${backX + 2.6} ${y - r - 1.2}`
                    : `M${backX - 2.4} ${y - r - 2} L${backX + 2.4} ${y - r - 0.2}`
                }
                stroke={contour}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d={
                  panic
                    ? `M${frontX - 3} ${y - r - 1.4} Q${frontX} ${y - r - 4} ${frontX + 3} ${y - r - 1}`
                    : `M${frontX - 2.8} ${y - r - 0.3} L${frontX + 2.8} ${y - r - 2.4}`
                }
                stroke={contour}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </>
          )}
        </>
      )}
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={`overflow-visible ${locked ? 'opacity-45 grayscale' : ''}`}
      style={{
        transform: lookDir === -1 ? 'scaleX(-1)' : undefined,
        transformOrigin: 'center center',
        filter: locked
          ? undefined
          : gold
          ? 'drop-shadow(0 4px 10px rgba(255, 209, 102, 0.35))'
          : active
          ? `drop-shadow(0 5px 12px ${meta.glowColor})`
          : 'drop-shadow(0 4px 7px rgba(0, 0, 0, 0.58))',
      }}
    >
      {/* Subtle ground contact shadow on theater perch */}
      <ellipse cx="40" cy="69" rx="19" ry="4" fill="#07070A" opacity="0.58" />

      {/* =====================================================================
          T1: Trailer Cut — "Clappy" (Chomp Clapperboard Critter)
          ===================================================================== */}
      {avatarId === 'trailer-cut' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Bouncy filmstrip tail */}
          <path
            className={active || panic ? 'pf-mascot-tail-fast' : 'pf-mascot-tail'}
            d="M22 52 C11 50 8 40 14 33 C18 28 14 23 11 25"
            stroke={contour}
            strokeWidth="5.2"
          />
          <path
            className={active || panic ? 'pf-mascot-tail-fast' : 'pf-mascot-tail'}
            d="M22 52 C11 50 8 40 14 33 C18 28 14 23 11 25"
            stroke={accent}
            strokeWidth="2.4"
          />

          {/* Striding Cinema Boots */}
          <ellipse cx="32" cy="64.5" rx="6.5" ry="4" fill="#46495C" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="49" cy="65" rx="7" ry="4.2" fill="#5D6278" stroke={contour} strokeWidth="2.2" />
          <path d="M46 63.5 H53" stroke="#E2A83B" strokeWidth="1.8" />

          {/* Side-profile rounded slate torso */}
          <path
            d="M22 33 L55 30 C59 30 61 33 61 37 L59 56 C59 60 56 62 51 62 L27 62 C22 62 20 59 20 55 Z"
            fill="#52566B"
            stroke={contour}
            strokeWidth="2.5"
          />
          {/* Shading highlight & slate accent panel */}
          <path
            d="M24 35 L54 32.5 L53.5 42 L23.5 43 Z"
            fill="#6A7088"
          />
          <rect x="26" y="48" width="26" height="8" rx="2.5" fill="#282A36" stroke="#E2A83B" strokeWidth="1.3" />

          {/* Hinged Chomp Clapper Jaw */}
          <g className={panic ? 'pf-clap-jaw-fast' : active ? 'pf-clap-jaw' : ''}>
            <path
              d="M20 31 L56 19 L59 26.5 L22 36 Z"
              fill="#626880"
              stroke={contour}
              strokeWidth="2.4"
            />
            <path d="M29 28.5 L33 33.5 M39 25 L43 30 M49 21.8 L53 26.8" stroke="#F8F5EC" strokeWidth="2.8" />
          </g>

          {/* Expressive Profile Eyes + Mouth */}
          {renderProfileEyes(43, 52.5, 42, 3.2)}
          {panic ? (
            <ellipse cx="52" cy="52.5" rx="3.4" ry="2.6" fill="#0E0E12" stroke="#F3EFE6" strokeWidth="1.1" />
          ) : (
            <path d="M46 51.5 Q52 55.5 56.5 51" stroke="#F3EFE6" strokeWidth="1.8" />
          )}

          {/* Little brass-gloved waving hand */}
          <path d="M35 49 Q31 53 35 56" stroke={contour} strokeWidth="4.4" />
          <path d="M35 49 Q31 53 35 56" stroke={accent} strokeWidth="2" />
        </g>
      )}

      {/* =====================================================================
          T2: Morning Show — "Ticket Anna" (FDFS Ticket Runner Mascot)
          ===================================================================== */}
      {avatarId === 'morning-show' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Fluttering Crimson/Blue FDFS Fan Scarf */}
          <path
            className={active || panic ? 'pf-mascot-cape-fast' : 'pf-mascot-cape'}
            d="M28 41 C17 39 11 45 7 41 C12 49 18 51 28 47 Z"
            fill="#D95D5D"
            stroke={contour}
            strokeWidth="2.2"
          />

          {/* Sneakers */}
          <ellipse cx="32" cy="64.5" rx="6.5" ry="4" fill="#213545" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="49" cy="65" rx="7.2" ry="4.2" fill={accent} stroke={contour} strokeWidth="2.2" />
          <path d="M45 66.2 H55" stroke="#F3EFE6" strokeWidth="1.4" />

          {/* Perforated FDFS Ticket Body leaning forward in side profile */}
          <path
            d="M24 23 L53 19 L55 26 A4 4 0 0 0 55 34 L57 44 A4 4 0 0 0 57 52 L57 60 L25 62 L25 53 A4 4 0 0 0 25 45 L24 35 A4 4 0 0 0 24 27 Z"
            fill="#5C89A1"
            stroke={contour}
            strokeWidth="2.5"
          />
          {/* Inner cream ticket stub face */}
          <path
            d="M31 25 L50 22.8 L53 57 L32 58 Z"
            fill="#8DB9CE"
            opacity="0.45"
          />
          {/* Perforated tear line */}
          <path d="M29 27 V57" stroke="#182733" strokeWidth="1.4" strokeDasharray="2.5 2.5" />

          {/* Shades (tilt up to reveal startled eyes if panicking!) */}
          {panic ? (
            <>
              {renderProfileEyes(43, 51.5, 36, 3.1)}
              <path d="M37 25 L57 21 L58 27 L38 30 Z" fill="#0B0C12" stroke={contour} strokeWidth="2" />
              <ellipse cx="50" cy="48" rx="3.5" ry="2.8" fill="#0E0E12" stroke="#F3EFE6" strokeWidth="1.1" />
            </>
          ) : (
            <>
              {/* Cool Retro FDFS Shades */}
              <path
                d="M38 30.5 H48 L49.5 32.5 H58.5 L57 38.5 H50 L48.5 35.5 L47 38.5 H39 Z"
                fill="#0D0E15"
                stroke={contour}
                strokeWidth="2"
              />
              <path d="M40.5 32.5 L44.5 32.5 M51 32.5 L55.5 32.5" stroke="#F3EFE6" strokeWidth="1.3" opacity="0.85" />
              <path d="M45 45.5 Q51.5 49 56 44.5" stroke="#0C141C" strokeWidth="2.2" />
            </>
          )}

          {/* Little gloved hand holding mini FDFS stub */}
          <circle cx="57" cy="48" r="4" fill="#F3EFE6" stroke={contour} strokeWidth="2" />
          <path d="M56 44 L63 41 L64 46 L57 48 Z" fill="#FFD166" stroke={contour} strokeWidth="1.7" />
        </g>
      )}

      {/* =====================================================================
          T3: 1st Week — "Roll Babu" (35mm Celluloid Fox Sprite)
          ===================================================================== */}
      {avatarId === 'week-one' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Curling perforated 35mm filmstrip tail */}
          <g className={active || panic ? 'pf-mascot-tail-fast' : 'pf-mascot-tail'}>
            <path
              d="M27 52 C14 55 8 44 13 33 C17 24 10 18 7 22"
              stroke={contour}
              strokeWidth="7.5"
            />
            <path
              d="M27 52 C14 55 8 44 13 33 C17 24 10 18 7 22"
              stroke="#2C6E80"
              strokeWidth="4.8"
            />
            <path
              d="M25 52 C14 54 10 43 13 33"
              stroke="#E2A83B"
              strokeWidth="1.3"
              strokeDasharray="2 3"
            />
          </g>

          {/* Nimble Paws */}
          <ellipse cx="33" cy="64.5" rx="6.2" ry="3.8" fill="#214E5C" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="50" cy="65" rx="6.8" ry="4" fill="#3C91A6" stroke={contour} strokeWidth="2.2" />

          {/* Swept-back Celluloid Fox Ears */}
          <path d="M31 28 L20 13 L37 22 Z" fill="#2B6B7D" stroke={contour} strokeWidth="2.3" />
          <path d="M40 24 L33 9 L47 21 Z" fill="#4DB3CC" stroke={contour} strokeWidth="2.3" />
          <circle cx="38" cy="17" r="1.4" fill="#F3EFE6" />

          {/* Agile Body + Head */}
          <path
            d="M26 42 C25 32 32 23 44 23 C55 23 61 30 61 39 C61 48 56 61 44 62 C31 63 26 53 26 42 Z"
            fill="#3C91A6"
            stroke={contour}
            strokeWidth="2.5"
          />
          {/* Cream chest bib */}
          <path d="M46 43 C54 43 58 49 55 58 C49 61 43 59 42 52 C42 47 44 43 46 43 Z" fill="#D4EEF5" opacity="0.88" />

          {/* Brass Cinema Goggles + Eyes */}
          <circle cx="43.5" cy="36" r="6" fill="#172A32" stroke="#E2A83B" strokeWidth="2.2" />
          <circle cx="53.5" cy="36" r="6.3" fill="#172A32" stroke="#E2A83B" strokeWidth="2.2" />
          {renderProfileEyes(43.5, 53.5, 36, 3.2)}
          <path d="M51 46 Q55 48.5 58 45.5" stroke={contour} strokeWidth="1.9" />
        </g>
      )}

      {/* =====================================================================
          T4: 25 Days — "Chakram" (Spinning 35mm Reel Owl Sentinel)
          ===================================================================== */}
      {avatarId === 'days-25' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Spinning 25-Day Silver-Jubilee Reel Crest behind shoulders */}
          <g
            className={panic ? 'pf-reel-spin-fast' : active ? 'pf-reel-spin' : ''}
            style={{ transformOrigin: '34px 36px' }}
          >
            <circle cx="34" cy="36" r="22" fill="#1B3A40" stroke={contour} strokeWidth="2.5" />
            <circle cx="34" cy="36" r="20" stroke={accent} strokeWidth="2.2" />
            <circle cx="34" cy="22" r="3.6" fill="#0E1518" stroke={contour} strokeWidth="1.4" />
            <circle cx="34" cy="50" r="3.6" fill="#0E1518" stroke={contour} strokeWidth="1.4" />
            <circle cx="20" cy="36" r="3.6" fill="#0E1518" stroke={contour} strokeWidth="1.4" />
            <circle cx="48" cy="36" r="3.6" fill="#0E1518" stroke={contour} strokeWidth="1.4" />
          </g>

          {/* Boots */}
          <ellipse cx="34" cy="64.5" rx="6.2" ry="3.8" fill="#1A4449" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="50" cy="65" rx="6.8" ry="4" fill="#E2A83B" stroke={contour} strokeWidth="2.2" />

          {/* Stout Owl/Sentinel Body */}
          <ellipse cx="43" cy="46" rx="16" ry="17" fill="#329992" stroke={contour} strokeWidth="2.5" />
          <ellipse cx="47" cy="48" rx="9" ry="11" fill="#A5EFE8" opacity="0.85" />

          {/* Wing Fin fluttering on side */}
          <path
            className={active || panic ? 'pf-mascot-wing-fast' : 'pf-mascot-wing'}
            d="M36 41 C27 42 23 50 28 56 C33 58 39 53 40 46 Z"
            fill="#4FD1C5"
            stroke={contour}
            strokeWidth="2.2"
          />

          {/* Tufted Brow Crests + Eyes + Golden Beak */}
          <path d="M35 28 L29 20 L41 25 Z" fill="#4FD1C5" stroke={contour} strokeWidth="2" />
          <path d="M48 26 L53 19 L55 28 Z" fill="#4FD1C5" stroke={contour} strokeWidth="2" />
          {renderProfileEyes(43.5, 52.5, 36.5, 3.2)}
          <path d="M56 39 L64 42 L56 45 Z" fill="#FFD166" stroke={contour} strokeWidth="2" />
        </g>
      )}

      {/* =====================================================================
          T5: 50 Days — "Director Raju" (Megaphone Maestro Hero)
          ===================================================================== */}
      {avatarId === 'days-50' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Fluttering 50-Day Director Cape */}
          <path
            className={active || panic ? 'pf-mascot-cape-fast' : 'pf-mascot-cape'}
            d="M30 39 C18 40 10 47 7 55 C16 57 25 54 31 48 Z"
            fill="#B54616"
            stroke={contour}
            strokeWidth="2.3"
          />

          {/* Boots */}
          <ellipse cx="34" cy="64.5" rx="6.5" ry="4" fill="#3D2010" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="50" cy="65" rx="7" ry="4.2" fill="#DE7A22" stroke={contour} strokeWidth="2.2" />

          {/* Director Torso & Head */}
          <path
            d="M27 36 C27 25 34 20 44 20 C53 20 58 26 58 35 L58 55 C58 60 53 62 44 62 C33 62 27 57 27 48 Z"
            fill="#DE7A22"
            stroke={contour}
            strokeWidth="2.5"
          />
          <ellipse cx="47" cy="51" rx="9" ry="8.5" fill="#F8C892" opacity="0.9" />

          {/* Classic Forward-Brimmed Director Cap */}
          <path
            d="M27 27 C27 18 35 14 45 14 C53 14 57 19 57 25 Z"
            fill="#23232E"
            stroke={contour}
            strokeWidth="2.3"
          />
          <path d="M44 24 L65 25 L62 28.5 L42 27 Z" fill="#E2A83B" stroke={contour} strokeWidth="2" />
          {/* 50-Day Star Pin on Cap */}
          <circle cx="38" cy="20" r="3" fill="#FFD166" stroke={contour} strokeWidth="1.2" />

          {/* Expressive Eyes + Protruding Brass Megaphone Snout & Heroic Mustache */}
          {renderProfileEyes(42.5, 51.5, 33.5, 3.1)}
          <path d="M54 39 L67 34 L67 48 L54 44 Z" fill="#FFD166" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="67" cy="41" rx="2.3" ry="6.8" fill="#4A250B" stroke={contour} strokeWidth="1.8" />
          {/* Curled Tollywood Mustache */}
          <path d="M41 44 Q48 40 53 44 Q55 47 58 44" stroke="#18120E" strokeWidth="2.6" />
        </g>
      )}

      {/* =====================================================================
          T6: 100 Days — "Centenary Crest" (Armored Lion-Shield Guardian)
          ===================================================================== */}
      {avatarId === 'days-100' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Sweeping Royal Crimson Cape */}
          <path
            className={active || panic ? 'pf-mascot-cape-fast' : 'pf-mascot-cape'}
            d="M28 38 C16 38 8 47 6 58 C17 61 25 56 32 49 Z"
            fill="#9E2A2B"
            stroke={contour}
            strokeWidth="2.4"
          />

          {/* Armored Greaves */}
          <ellipse cx="33" cy="64.5" rx="6.5" ry="4" fill="#593B17" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="50" cy="65" rx="7.2" ry="4.2" fill="#E2A83B" stroke={contour} strokeWidth="2.2" />

          {/* Sculpted Golden Lion Mane Crest */}
          <path
            d="M25 32 L18 24 L27 21 L26 12 L36 16 L43 9 L49 16 L58 14 L57 24 L62 30 L56 39 C54 46 31 46 25 39 Z"
            fill="#C77D20"
            stroke={contour}
            strokeWidth="2.5"
          />

          {/* Armored Shield-Chest Body */}
          <path
            d="M29 41 L57 41 L55 56 C53 61 48 63 43 63 C36 63 30 60 29 53 Z"
            fill="#E2A83B"
            stroke={contour}
            strokeWidth="2.4"
          />
          <path d="M40 46 L52 46 L50 56 L46 59 L42 56 Z" fill="#3A1D1B" stroke={contour} strokeWidth="1.4" />
          <path d="M46 48.2 L48.2 52 L46 55.8 L43.8 52 Z" fill="#FFD166" />

          {/* Lion Face Profile */}
          <ellipse cx="46" cy="31" rx="11.5" ry="10.5" fill="#F2BA52" stroke={contour} strokeWidth="2.2" />
          {renderProfileEyes(43, 52, 30, 3, !panic)}
          <path d="M51 35 L56 35 L53.5 38 Z" fill="#3A1D1B" />
          <path d="M48 39 Q53 41 56 38" stroke="#3A1D1B" strokeWidth="1.8" />
        </g>
      )}

      {/* =====================================================================
          T7: 175 Days — "Silver Hero" (Starlight Superstar Sprite)
          ===================================================================== */}
      {avatarId === 'days-175' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Flowing Stardust Hero Scarf */}
          <path
            className={active || panic ? 'pf-mascot-cape-fast' : 'pf-mascot-cape'}
            d="M28 38 C16 35 10 42 5 39 C9 48 18 51 29 46 Z"
            fill="#FFD166"
            stroke={contour}
            strokeWidth="2.2"
          />

          {/* Superstar Boots */}
          <ellipse cx="33" cy="64.5" rx="6.5" ry="4" fill="#7D451C" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="50" cy="65" rx="7.2" ry="4.2" fill="#F4A261" stroke={contour} strokeWidth="2.2" />

          {/* Swept-Back Star-Spike Crown Crest */}
          <path
            d="M26 26 L16 14 L31 19 L28 8 L41 16 L50 8 L52 21 L60 22 L54 29 Z"
            fill="#F4A261"
            stroke={contour}
            strokeWidth="2.4"
          />

          {/* Sleek Hero Body + Head */}
          <path
            d="M28 35 C28 24 35 20 45 20 C54 20 59 26 59 35 L57 55 C57 60 52 62 43 62 C33 62 28 57 28 48 Z"
            fill="#F4A261"
            stroke={contour}
            strokeWidth="2.5"
          />
          {/* Hero Star Emblem on Chest */}
          <path
            d="M46 47 L47.8 50.6 L51.8 51.2 L48.9 54 L49.6 58 L46 56 L42.4 58 L43.1 54 L40.2 51.2 L44.2 50.6 Z"
            fill="#FFD166"
            stroke={contour}
            strokeWidth="1.3"
          />

          {/* Superstar Wraparound Shades */}
          {panic ? (
            <>
              {renderProfileEyes(43, 52, 33.5, 3)}
              <path d="M36 22 L59 19 L58 25 L37 28 Z" fill="#0B0C12" stroke={contour} strokeWidth="1.8" />
              <ellipse cx="50" cy="41.5" rx="3" ry="2.4" fill="#0E0E12" stroke="#F3EFE6" strokeWidth="1.1" />
            </>
          ) : (
            <>
              <path
                d="M38 28.5 L61 27.5 L59 35 L49 35 L47 33 L44.5 35 L38 34 Z"
                fill="#0C0D14"
                stroke={contour}
                strokeWidth="2"
              />
              <path d="M40.5 30.5 L48 30.2 M51 30 L58 29.8" stroke="#FFD166" strokeWidth="1.3" opacity="0.9" />
              <path d="M46 40.5 Q52 43.5 56 39.5" stroke="#2D190C" strokeWidth="2" />
            </>
          )}
        </g>
      )}

      {/* =====================================================================
          T8: Industry Hit — "Emperor Crown" (Nandi Imperial Dragon Mascot)
          ===================================================================== */}
      {avatarId === 'days-365' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Curled Royal Dragon Tail */}
          <path
            className={active || panic ? 'pf-mascot-tail-fast' : 'pf-mascot-tail'}
            d="M27 54 C14 57 7 49 11 40 C13 35 17 37 15 41"
            stroke={contour}
            strokeWidth="6.2"
          />
          <path
            className={active || panic ? 'pf-mascot-tail-fast' : 'pf-mascot-tail'}
            d="M27 54 C14 57 7 49 11 40 C13 35 17 37 15 41"
            stroke="#D99B26"
            strokeWidth="3.2"
          />

          {/* Imperial Wing Fin */}
          <path
            className={active || panic ? 'pf-mascot-wing-fast' : 'pf-mascot-wing'}
            d="M30 37 L12 24 L17 36 L11 44 L29 47 Z"
            fill="#C84B4B"
            stroke={contour}
            strokeWidth="2.3"
          />

          {/* Golden Claws / Boots */}
          <ellipse cx="34" cy="64.5" rx="6.8" ry="4" fill="#A67617" stroke={contour} strokeWidth="2.2" />
          <ellipse cx="51" cy="65" rx="7.4" ry="4.2" fill="#FFD166" stroke={contour} strokeWidth="2.2" />

          {/* Imperial Dragon Body + Snout Profile */}
          <path
            d="M27 40 C27 29 33 23 44 23 C54 23 63 29 63 36 C63 42 58 45 55 46 C56 54 53 62 43 62 C32 62 27 54 27 40 Z"
            fill="#FFD166"
            stroke={contour}
            strokeWidth="2.5"
          />
          {/* Crimson Velvet Belly Mantle */}
          <path d="M44 45 C52 45 54 52 50 60 C44 62 39 59 38 52 C38 48 41 45 44 45 Z" fill="#B52B36" opacity="0.92" />
          <path d="M41 51 H51 M40 55 H50" stroke="#FFD166" strokeWidth="1.2" />

          {/* Ornate 3-Point Jeweled Nandi Crown */}
          <path
            d="M29 24 L27 11 L36 17 L43 7 L49 17 L57 12 L54 24 Z"
            fill="#E2A83B"
            stroke={contour}
            strokeWidth="2.2"
          />
          <circle cx="43" cy="14.5" r="2.2" fill="#FF4D4D" stroke={contour} strokeWidth="1" />
          <circle cx="31.5" cy="18.5" r="1.5" fill="#4FD1C5" />
          <circle cx="52.5" cy="18.5" r="1.5" fill="#4FD1C5" />

          {/* Blazing Imperial Eyes + Confident Dragon Grin */}
          {renderProfileEyes(43.5, 53.5, 32.5, 3.2, !panic)}
          <path d="M51 40.5 Q57 42.5 61 38.5" stroke="#4D220B" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
