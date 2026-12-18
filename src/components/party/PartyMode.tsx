import { useEffect, useState } from 'react';
import { ArenaPropTheme, BoxOfficeAvatarId } from '../../types/party';
import { usePartySocket } from '../../hooks/usePartySocket';
import { PartyLobby } from './PartyLobby';
import { PartyArena } from './PartyArena';

interface PartyModeProps {
  maxStreak: number;
  muted: boolean;
  autostartBots?: boolean;
  onToggleMute: () => void;
  onExit: () => void;
}

const NAME_STORAGE_KEY = 'chitram_party_name_v1';
const AVATAR_STORAGE_KEY = 'chitram_party_avatar_v1';

export function PartyMode({
  maxStreak,
  muted,
  autostartBots = false,
  onToggleMute,
  onExit,
}: PartyModeProps) {
  const {
    connected,
    transport,
    authUser,
    signingIn,
    signIn,
    signOut,
    myPlayerId,
    roomState,
    publicRooms,
    errorMessage,
    rejection,
    send,
    clearRoomState,
  } = usePartySocket();

  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return window.localStorage.getItem(NAME_STORAGE_KEY) || 'Cinephile';
    } catch {
      return 'Cinephile';
    }
  });

  const [avatarId, setAvatarId] = useState<BoxOfficeAvatarId>(() => {
    try {
      return (
        (window.localStorage.getItem(AVATAR_STORAGE_KEY) as BoxOfficeAvatarId) ||
        'trailer-cut'
      );
    } catch {
      return 'trailer-cut';
    }
  });

  const propTheme: ArenaPropTheme = 'reel-burn';

  const [didAutostart, setDidAutostart] = useState(false);

  // Adopt Google display name automatically if player hasn't customized their stage name yet
  useEffect(() => {
    if (authUser?.displayName && playerName === 'Cinephile') {
      const cleaned = authUser.displayName.split(' ')[0]?.replace(/\s+/g, ' ').trim().slice(0, 16);
      if (cleaned && cleaned.length >= 2) {
        setPlayerName(cleaned);
      }
    }
  }, [authUser?.displayName, playerName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, playerName);
    } catch {
      // ignore
    }
  }, [playerName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, avatarId);
    } catch {
      // ignore
    }
  }, [avatarId]);

  // Support ?party=1&autostart=1 to drop straight into a 4-seat Studio Bots match
  useEffect(() => {
    if (autostartBots && !roomState && !didAutostart) {
      setDidAutostart(true);
      send({
        type: 'room:quickplay',
        playerName,
        avatarId,
        maxPlayers: 4,
        propTheme,
        soloWithBots: true,
      });
    }
  }, [autostartBots, roomState, didAutostart, send, playerName, avatarId, propTheme]);

  // Keep document.body.dataset.state & partyPhase synchronized for verification & accessibility
  useEffect(() => {
    document.body.dataset.partyPhase = roomState?.phase ?? 'lobby';
    if (!roomState) {
      document.body.dataset.state = 'party-lobby';
    } else if (roomState.phase === 'ended') {
      document.body.dataset.state = 'gameover';
    } else if (
      roomState.phase === 'playing' ||
      roomState.phase === 'pop_freeze' ||
      roomState.phase === 'prompt_swap' ||
      roomState.phase === 'countdown'
    ) {
      document.body.dataset.state = 'playing';
    } else {
      document.body.dataset.state = 'party-waiting';
    }
  }, [roomState]);

  if (roomState) {
    return (
      <PartyArena
        room={roomState}
        myPlayerId={myPlayerId}
        rejection={rejection}
        errorMessage={errorMessage}
        muted={muted}
        onToggleMute={onToggleMute}
        onSend={send}
        onLeave={() => {
          send({ type: 'room:leave' });
          clearRoomState();
        }}
      />
    );
  }

  return (
    <PartyLobby
      connected={connected}
      transport={transport}
      authUser={authUser}
      signingIn={signingIn}
      onSignIn={signIn}
      onSignOut={signOut}
      playerName={playerName}
      onChangeName={setPlayerName}
      avatarId={avatarId}
      onChangeAvatar={setAvatarId}
      maxStreak={maxStreak}
      publicRooms={publicRooms}
      errorMessage={errorMessage}
      muted={muted}
      onToggleMute={onToggleMute}
      onBackToChitram={onExit}
      onPlaySoloBots={(size) =>
        send({
          type: 'room:quickplay',
          playerName,
          avatarId,
          maxPlayers: size,
          propTheme,
          soloWithBots: true,
        })
      }
      onQuickMatch={(size) =>
        send({
          type: 'room:quickplay',
          playerName,
          avatarId,
          maxPlayers: size,
          propTheme,
          soloWithBots: false,
        })
      }
      onHostRoom={(opts) =>
        send({
          type: 'room:create',
          playerName,
          avatarId,
          settings: { ...opts, propTheme },
        })
      }
      onJoinCode={(code) =>
        send({
          type: 'room:join',
          code,
          playerName,
          avatarId,
        })
      }
      onRefreshRooms={() => send({ type: 'rooms:list' })}
    />
  );
}
