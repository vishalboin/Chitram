import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyRoomManager } from '../server/partyRoomManager';
import { LocalPartySession } from './localPartySession';
import { ServerToClientMessage } from '../types/party';

test('PartyRoomManager HTTP transport creates sessions, hosts public rooms, and lists them for other HTTP clients', async () => {
  const manager = new PartyRoomManager();
  try {
    const host = manager.createHttpSession();
    assert.ok(host.clientId.startsWith('pl_'));
    assert.equal(host.events[0]?.type, 'session:welcome');
    assert.equal(host.events[1]?.type, 'rooms:list');

    manager.handleMessage(
      host.clientId,
      JSON.stringify({
        type: 'room:create',
        playerName: 'NTRFan',
        avatarId: 'trailer-cut',
        settings: { maxPlayers: 4, isPrivate: false, fillWithBots: false },
      })
    );

    const hostEvents = manager.drainImmediate(host.clientId);
    const roomStateMsg = hostEvents.find(
      (e): e is Extract<ServerToClientMessage, { type: 'room:state' }> => e.type === 'room:state'
    );
    assert.ok(roomStateMsg);
    assert.equal(roomStateMsg.state.phase, 'waiting');
    assert.equal(roomStateMsg.state.players[0]?.name, 'NTRFan');

    const guest = manager.createHttpSession();
    const roomsMsg = guest.events.find(
      (e): e is Extract<ServerToClientMessage, { type: 'rooms:list' }> => e.type === 'rooms:list'
    );
    assert.ok(roomsMsg);
    assert.equal(roomsMsg.rooms.length, 1);
    assert.equal(roomsMsg.rooms[0]?.code, roomStateMsg.state.code);

    // Join via HTTP message & wake pending poll waiter
    const pollPromise = manager.waitForHttpEvents(host.clientId, 2000);
    manager.handleMessage(
      guest.clientId,
      JSON.stringify({
        type: 'room:join',
        code: roomStateMsg.state.code,
        playerName: 'MaheshFan',
        avatarId: 'trailer-cut',
      })
    );

    const polled = await pollPromise;
    const updatedState = polled.find(
      (e): e is Extract<ServerToClientMessage, { type: 'room:state' }> => e.type === 'room:state'
    );
    assert.ok(updatedState);
    assert.equal(updatedState.state.players.length, 2);
  } finally {
    manager.dispose();
  }
});

test('PartyRoomManager HTTP quickplay soloWithBots starts countdown immediately', () => {
  const manager = new PartyRoomManager();
  try {
    const client = manager.createHttpSession();
    manager.handleMessage(
      client.clientId,
      JSON.stringify({
        type: 'room:quickplay',
        playerName: 'Vibo',
        avatarId: 'trailer-cut',
        maxPlayers: 2,
        propTheme: 'reel-burn',
        soloWithBots: true,
      })
    );
    const events = manager.drainImmediate(client.clientId);
    const roomStates = events.filter(
      (e): e is Extract<ServerToClientMessage, { type: 'room:state' }> => e.type === 'room:state'
    );
    const roomMsg = roomStates[roomStates.length - 1];
    assert.ok(roomMsg);
    assert.equal(roomMsg.state.phase, 'countdown');
    assert.equal(roomMsg.state.players.length, 2);
    assert.equal(roomMsg.state.players[1]?.isBot, true);
  } finally {
    manager.dispose();
  }
});

test('LocalPartySession launches a playable solo-vs-bots match cleanly offline', () => {
  const received: ServerToClientMessage[] = [];
  const session = new LocalPartySession((msg) => received.push(msg));
  try {
    session.startBotsMatch({
      playerName: 'Vibo',
      avatarId: 'trailer-cut',
      maxPlayers: 3,
      propTheme: 'reel-burn',
    });

    const first = received[0];
    assert.ok(first && first.type === 'room:state');
    assert.equal(first.state.phase, 'countdown');
    assert.equal(first.state.players.length, 3);
    assert.equal(first.state.players[0]?.id, session.playerId);
    assert.equal(first.state.players[1]?.isBot, true);
    assert.equal(first.state.players[2]?.isBot, true);
  } finally {
    session.dispose();
  }
});
