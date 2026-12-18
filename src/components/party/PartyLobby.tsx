import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, HelpCircle, Lock, LogIn, LogOut, Users, Volume2, VolumeX } from 'lucide-react';
import { BOX_OFFICE_AVATARS, isAvatarUnlocked } from '../../data/boxOfficeAvatars';
import { BoxOfficeAvatarId, PublicRoomSummary } from '../../types/party';
import { PartyTransportState } from '../../hooks/usePartySocket';
import { ArenaPropCenterpiece } from './ArenaPropCenterpiece';
import { BoxOfficeAvatarBadge } from './BoxOfficeAvatarBadge';

interface PartyLobbyProps {
  connected: boolean;
  transport: PartyTransportState;
  authUser: { uid: string; displayName: string | null; photoURL: string | null } | null;
  signingIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  playerName: string;
  onChangeName: (name: string) => void;
  avatarId: BoxOfficeAvatarId;
  onChangeAvatar: (id: BoxOfficeAvatarId) => void;
  maxStreak: number;
  publicRooms: PublicRoomSummary[];
  errorMessage: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onBackToChitram: () => void;
  onPlaySoloBots: (size: number) => void;
  onQuickMatch: (size: number) => void;
  onHostRoom: (opts: { maxPlayers: number; isPrivate: boolean; fillWithBots: boolean }) => void;
  onJoinCode: (code: string) => void;
  onRefreshRooms: () => void;
}

export function PartyLobby({
  connected,
  transport,
  authUser,
  signingIn,
  onSignIn,
  onSignOut,
  playerName,
  onChangeName,
  avatarId,
  onChangeAvatar,
  maxStreak,
  publicRooms,
  errorMessage,
  muted,
  onToggleMute,
  onBackToChitram,
  onPlaySoloBots,
  onQuickMatch,
  onHostRoom,
  onJoinCode,
  onRefreshRooms,
}: PartyLobbyProps) {
  const [tableSize, setTableSize] = useState<number>(4);
  const [isPrivateHost, setIsPrivateHost] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [viewport, setViewport] = useState({ width: 1440, height: 900, mobilePropY: 224 });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const mobilePreviewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const mobilePreview = mobilePreviewRef.current;
      const mobilePropY = mobilePreview
        ? mobilePreview.offsetTop + mobilePreview.offsetHeight / 2
        : 228;
      setViewport({ width: el.clientWidth, height: el.clientHeight, mobilePropY });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const titleLabel = 'REEL BURN';
  const subtitleLabel = 'Name a Telugu film before the 35mm print melts';

  const isDesktop = viewport.width >= 1024;
  const centerX = viewport.width / 2;
  const centerY = isDesktop ? viewport.height * 0.48 : viewport.mobilePropY;

  return (
    <div
      ref={stageRef}
      className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[#0E0E11] text-[#F3EFE6]"
    >
      {/* Idling Central Prop Showcase */}
      <ArenaPropCenterpiece
        phase="waiting"
        escalationLevel={0}
        sleeping
        centerX={centerX}
        centerY={centerY}
        width={viewport.width}
        height={viewport.height}
        targetCoord={null}
        winnerCoord={null}
        lastPass={null}
        lastPop={null}
        scaleFactor={isDesktop ? 1.08 : 0.86}
      />

      {/* Compact Game Shell Header */}
      <header className="relative z-20 flex h-14 items-center justify-between gap-4 px-4 sm:px-8">
        <button
          type="button"
          onClick={onBackToChitram}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-[#96938B] transition-colors hover:bg-[#18181D] hover:text-[#F3EFE6] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Chitram</span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#96938B] transition-colors hover:bg-[#18181D] hover:text-[#F3EFE6]"
          >
            {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </button>
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-label="How to play hot potato"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#96938B] transition-colors hover:bg-[#18181D] hover:text-[#F3EFE6]"
          >
            <HelpCircle className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {/* Title Lockup */}
      <div className="relative z-20 mx-auto max-w-2xl px-4 pt-1 text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-mono-tabular text-[#96938B]">
          <span>చిత్రం</span>
          <span aria-hidden="true">·</span>
          <span>HOT POTATO PARTY</span>
          <span aria-hidden="true">·</span>
          <span>
            {connected
              ? 'LIVE ROOMS READY'
              : transport === 'auth-required'
              ? 'SIGN IN FOR LIVE'
              : transport === 'offline'
              ? 'BOTS READY'
              : 'CONNECTING…'}
          </span>
        </div>
        <h1 className="mt-1.5 font-display text-5xl tracking-[0.05em] text-[#F3EFE6] sm:text-6xl">
          {titleLabel}
        </h1>
        <p className="mt-1 text-sm text-[#96938B]">{subtitleLabel}</p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="relative z-20 mx-auto mt-3 max-w-md rounded-lg border border-[#C84B4B]/70 bg-[#231215] px-4 py-2 text-center text-xs font-medium text-[#F5B0B0]"
        >
          {errorMessage}
        </div>
      )}

      {/* Mobile / Tablet dedicated open stage window for idling prop */}
      <div
        ref={mobilePreviewRef}
        aria-hidden="true"
        className="h-44 w-full shrink-0 lg:hidden"
      />

      {/* Main 3-Zone Theater Lobby (Left Identity, Center Open Stage, Right Play & Rooms) */}
      <main className="relative z-20 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-5 px-4 pb-8 pt-2 lg:grid-cols-[384px_1fr_384px] lg:items-center lg:gap-6 lg:px-8 lg:pt-6">
        {/* LEFT COLUMN: Name & Box-Office Progression */}
        <section className="rounded-xl border border-[#282830] bg-[#14141A]/95 p-5 shadow-[0_14px_38px_rgba(0,0,0,0.55)]">
          <div>
            <label
              htmlFor="party-player-name"
              className="block text-[11px] font-mono-tabular tracking-wider text-[#96938B]"
            >
              YOUR NAME
            </label>
            <input
              id="party-player-name"
              type="text"
              maxLength={16}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Enter stage name"
              className="mt-1.5 h-11 w-full rounded-lg border border-[#2D2D38] bg-[#0E0E12] px-3.5 text-sm font-medium text-[#F3EFE6] placeholder:text-[#636058] focus:border-[#E2A83B]"
            />
          </div>

          {/* Box-Office Run Progression Selector */}
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] font-mono-tabular tracking-wider text-[#96938B]">
                BOX-OFFICE RUN
              </span>
              <span className="text-[11px] font-mono-tabular text-[#E2A83B]">
                Streak: {maxStreak}d
              </span>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-2">
              {BOX_OFFICE_AVATARS.map((item) => {
                const unlocked = isAvatarUnlocked(item.id, maxStreak);
                const selected = avatarId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!unlocked}
                    aria-pressed={selected}
                    title={
                      unlocked
                        ? `Tier ${item.tier}: ${item.name}`
                        : `${item.name} — unlock at ${item.unlockStreak}-day Chitram streak`
                    }
                    onClick={() => onChangeAvatar(item.id)}
                    className={`flex flex-col items-center rounded-lg border px-1 py-2 text-center transition-colors ${
                      selected
                        ? 'border-[#E2A83B] bg-[#211C13]'
                        : unlocked
                        ? 'border-[#282832] bg-[#101015] hover:border-[#424252]'
                        : 'border-[#1E1E26] bg-[#0D0D11] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <BoxOfficeAvatarBadge avatarId={item.id} size={46} locked={!unlocked} active={selected} />
                    <span className="mt-1 w-full whitespace-nowrap tracking-tight text-[9px] font-semibold text-[#F3EFE6] sm:text-[10px]">
                      {item.name}
                    </span>
                    <span className="text-[9px] font-mono-tabular text-[#96938B]">
                      {unlocked ? `T${item.tier}` : `${item.unlockStreak}d`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* CENTER SPACER (Leaves open negative space for the live idling Prop animation!) */}
        <div className="hidden lg:flex lg:min-h-[300px] lg:flex-col lg:items-center lg:justify-end lg:pb-2">
          <div className="whitespace-nowrap text-center text-[11px] font-mono-tabular text-[#96938B]">
            12–30s fuse · 9s floor · 600 pts = +1 Ticket
          </div>
        </div>

        {/* RIGHT COLUMN: Play Now, Host Room, Join Code & Public Rooms */}
        <section className="flex flex-col gap-4 rounded-xl border border-[#282830] bg-[#14141A]/95 p-5 shadow-[0_14px_38px_rgba(0,0,0,0.55)]">
          {/* Table Size Selector */}
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] font-mono-tabular tracking-wider text-[#96938B]">
                TABLE SIZE
              </span>
              <span className="text-[11px] font-mono-tabular text-[#96938B]">
                {tableSize} seats
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-[#0E0E12] p-1">
              {[
                { size: 2, label: '1v1' },
                { size: 3, label: '3 Seats' },
                { size: 4, label: '4 Seats' },
              ].map((opt) => (
                <button
                  key={opt.size}
                  type="button"
                  aria-pressed={tableSize === opt.size}
                  onClick={() => setTableSize(opt.size)}
                  className={`min-h-[38px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    tableSize === opt.size
                      ? 'bg-[#252530] text-[#E2A83B]'
                      : 'text-[#96938B] hover:text-[#F3EFE6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Play CTAs */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              data-start="true"
              onClick={() => onPlaySoloBots(tableSize)}
              className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E2A83B] px-4 py-2.5 text-sm font-semibold text-[#0E0E11] shadow-[0_6px_18px_rgba(226,168,59,0.18)] transition-colors hover:bg-[#ebb54f] whitespace-nowrap shrink-0"
            >
              <Bot className="h-4 w-4" />
              <span>Play vs Bots</span>
            </button>
            <button
              type="button"
              disabled={!connected}
              onClick={() => onQuickMatch(tableSize)}
              className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#3E3E4D] bg-[#1F1F29] px-4 py-2.5 text-sm font-semibold text-[#F3EFE6] transition-colors hover:border-[#E2A83B]/70 hover:bg-[#272734] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Users className="h-4 w-4 text-[#E2A83B]" />
              <span>Quick Match</span>
            </button>
          </div>

          {/* Live Multiplayer Sign-In / Connected Account Row */}
          {!connected && transport === 'auth-required' && (
            <div
              data-testid="live-rooms-auth-card"
              className="rounded-lg border border-[#E2A83B]/35 bg-[#1B1811] p-3"
            >
              <p className="text-xs leading-snug text-[#D6D0C4]">
                Sign in with Google to host private rooms, share 4-letter codes, and play live with friends.
              </p>
              <button
                type="button"
                data-testid="google-signin-btn"
                disabled={signingIn}
                onClick={onSignIn}
                className="mt-2.5 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E2A83B]/65 bg-[#262015] px-3.5 py-2 text-xs font-semibold text-[#F6D37B] transition-colors hover:bg-[#31291A] disabled:opacity-60"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{signingIn ? 'Signing in…' : 'Sign in with Google for Live Rooms'}</span>
              </button>
            </div>
          )}

          {!connected && transport === 'connecting' && (
            <p className="text-[11px] text-[#96938B]">
              Checking live room sign-in… Play vs Bots works right away.
            </p>
          )}

          {connected && authUser && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#262630] bg-[#101015] px-3 py-2">
              <span className="truncate text-[11px] text-[#B8B4AA]">
                Live rooms signed in as{' '}
                <strong className="font-semibold text-[#F3EFE6]">
                  {authUser.displayName?.split(' ')[0] || playerName}
                </strong>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#96938B] transition-colors hover:text-[#F3EFE6] whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign out</span>
              </button>
            </div>
          )}

          {/* Host & Join by Code */}
          <div className="border-t border-[#262630] pt-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!connected}
                onClick={() =>
                  onHostRoom({
                    maxPlayers: tableSize,
                    isPrivate: isPrivateHost,
                    fillWithBots: false,
                  })
                }
                className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-lg border border-[#3E3E4D] bg-[#1C1C25] px-4 py-2 text-xs font-semibold text-[#F3EFE6] transition-colors hover:border-[#E2A83B]/70 hover:bg-[#242430] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Host Room
              </button>
              <button
                type="button"
                aria-pressed={isPrivateHost}
                onClick={() => setIsPrivateHost((p) => !p)}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isPrivateHost
                    ? 'border-[#E2A83B]/60 bg-[#211C13] text-[#E2A83B]'
                    : 'border-[#2B2B36] bg-[#101015] text-[#96938B]'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{isPrivateHost ? 'Private' : 'Public'}</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCodeInput.trim().length >= 3) {
                  onJoinCode(joinCodeInput.trim());
                }
              }}
              className="mt-2.5 flex gap-2"
            >
              <label htmlFor="join-room-code" className="sr-only">
                Room code
              </label>
              <input
                id="join-room-code"
                type="text"
                maxLength={4}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="4-letter code"
                className="h-10 flex-1 rounded-lg border border-[#2D2D38] bg-[#0E0E12] px-3 font-mono-tabular text-xs uppercase tracking-widest text-[#F3EFE6] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#636058] focus:border-[#E2A83B]"
              />
              <button
                type="submit"
                disabled={!connected || joinCodeInput.trim().length < 3}
                className="min-h-[40px] rounded-lg border border-[#32323D] bg-[#1D1D25] px-4 text-xs font-semibold text-[#F3EFE6] transition-colors hover:border-[#E2A83B] disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Join
              </button>
            </form>
          </div>

          {/* Live Public Rooms List */}
          <div className="border-t border-[#262630] pt-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-tabular tracking-wider text-[#96938B]">
                PUBLIC ROOMS
              </span>
              {connected && (
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="text-[11px] font-medium text-[#E2A83B] hover:underline"
                >
                  Refresh
                </button>
              )}
            </div>

            <div className="mt-2 flex max-h-36 flex-col gap-1.5 overflow-y-auto">
              {!connected ? (
                <p className="py-3 text-center text-xs text-[#706D66]">
                  Sign in above to browse and join live public rooms.
                </p>
              ) : publicRooms.length === 0 ? (
                <p className="py-3 text-center text-xs text-[#706D66]">
                  No public rooms live. Host one or Play vs Bots!
                </p>
              ) : (
                publicRooms.map((room) => (
                  <button
                    key={room.code}
                    type="button"
                    onClick={() => onJoinCode(room.code)}
                    className="flex min-h-[40px] items-center justify-between rounded-lg border border-[#262630] bg-[#101015] px-3 py-1.5 text-left transition-colors hover:border-[#E2A83B]/60"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="font-mono-tabular text-xs font-bold text-[#E2A83B]">
                        {room.code}
                      </span>
                      <span className="truncate text-xs text-[#F3EFE6]">{room.hostName}</span>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[#96938B] shrink-0">
                      {room.playerCount}/{room.maxPlayers} ·{' '}
                      {room.phase === 'waiting' ? 'LOBBY' : 'LIVE'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* How to Play Modal */}
      {rulesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How to play Reel Burn"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#2C2C36] bg-[#14141B] p-6 shadow-2xl">
            <h2 className="font-display text-3xl text-[#F3EFE6]">How to Play</h2>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#C9C4B8]">
              <li>1. Name a valid Telugu movie for the prompt before the hidden fuse runs out.</li>
              <li>2. Passing guarantees at least 9 seconds early on—keep typing while others go, and no reusing answers.</li>
              <li>3. Rarer picks (Cinephile, Cult Fan, Banisa) fill your meter to earn an extra FDFS Ticket.</li>
              <li>4. If it blows up on your seat, you lose a Ticket. Last player seated wins!</li>
            </ol>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="min-h-[42px] rounded-lg bg-[#E2A83B] px-5 py-2 text-sm font-semibold text-[#0E0E11] hover:bg-[#ebb54f]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
