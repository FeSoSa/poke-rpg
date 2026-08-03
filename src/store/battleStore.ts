import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { INITIAL_STAT_STAGES, type EquippedMove, type StatStages } from '../domain/types';
import type { ActivePokemonSnapshot, DamageResultPayload } from '../network/protocol';

// Generated once per app session — sent via HELLO and used only as a
// deterministic tiebreaker when both sides' active Pokémon tie on Speed.
const LOCAL_SESSION_ID = uuidv4();

export interface DiscoveredPeer {
  peerId: string;
  name: string;
}

export type ConnectionState = 'idle' | 'searching' | 'inviting' | 'invited' | 'connected' | 'disconnected';

export interface BattleStoreState {
  connectionState: ConnectionState;
  discoveredPeers: DiscoveredPeer[];
  incomingInvite: DiscoveredPeer | null;
  outgoingInvitePeerId: string | null;
  connectedPeer: DiscoveredPeer | null;

  localActiveInstanceId: string | null;
  remoteActiveSnapshot: ActivePokemonSnapshot | null;

  // Temporary in-battle stat buffs/debuffs, reset on switch (see setLocalActive).
  localStatStages: StatStages;

  lastDamageResult: DamageResultPayload | null;
  pendingAttack: { move: EquippedMove } | null;

  // null until initiative is resolved (both sides have an active Pokémon
  // and the remote sessionId has arrived via HELLO).
  isMyTurn: boolean | null;
  localSessionId: string;
  remoteSessionId: string | null;

  error: string | null;

  setSearching(): void;
  reset(): void;
  setPeers(peers: DiscoveredPeer[]): void;
  addPeer(peer: DiscoveredPeer): void;
  removePeer(peerId: string): void;
  setIncomingInvite(peer: DiscoveredPeer | null): void;
  setOutgoingInvite(peerId: string | null): void;
  setConnected(peer: DiscoveredPeer): void;
  setDisconnected(): void;
  setLocalActive(instanceId: string | null): void;
  setLocalStatStages(stages: StatStages): void;
  applyLocalStatChange(stat: keyof StatStages, change: number): void;
  setRemoteSnapshot(snapshot: ActivePokemonSnapshot | null): void;
  setPendingAttack(move: EquippedMove | null): void;
  setLastDamageResult(result: DamageResultPayload | null): void;
  setTurn(isMyTurn: boolean | null): void;
  setRemoteSessionId(sessionId: string): void;
  setError(message: string | null): void;
}

const initialSessionState = {
  connectionState: 'idle' as ConnectionState,
  discoveredPeers: [] as DiscoveredPeer[],
  incomingInvite: null,
  outgoingInvitePeerId: null,
  connectedPeer: null,
  localActiveInstanceId: null,
  remoteActiveSnapshot: null,
  localStatStages: INITIAL_STAT_STAGES,
  lastDamageResult: null,
  pendingAttack: null,
  isMyTurn: null,
  remoteSessionId: null,
  error: null,
};

export const useBattleStore = create<BattleStoreState>()((set, get) => ({
  ...initialSessionState,
  localSessionId: LOCAL_SESSION_ID,

  setSearching() {
    set({ connectionState: 'searching' });
  },

  reset() {
    set({ ...initialSessionState });
  },

  setPeers(peers) {
    set({ discoveredPeers: peers });
  },

  addPeer(peer) {
    const { discoveredPeers } = get();
    if (discoveredPeers.some((p) => p.peerId === peer.peerId)) return;
    set({ discoveredPeers: [...discoveredPeers, peer] });
  },

  removePeer(peerId) {
    set({ discoveredPeers: get().discoveredPeers.filter((p) => p.peerId !== peerId) });
  },

  setIncomingInvite(peer) {
    set({ incomingInvite: peer, connectionState: peer ? 'invited' : get().connectionState });
  },

  setOutgoingInvite(peerId) {
    set({ outgoingInvitePeerId: peerId, connectionState: peerId ? 'inviting' : get().connectionState });
  },

  setConnected(peer) {
    set({
      connectionState: 'connected',
      connectedPeer: peer,
      incomingInvite: null,
      outgoingInvitePeerId: null,
      discoveredPeers: [],
      error: null,
    });
  },

  setDisconnected() {
    set({
      ...initialSessionState,
      connectionState: 'disconnected',
    });
  },

  setLocalActive(instanceId) {
    // Switching the active Pokémon clears in-battle stat stages — they never
    // carry over between Pokémon (standard rule).
    set({ localActiveInstanceId: instanceId, localStatStages: INITIAL_STAT_STAGES });
  },

  setLocalStatStages(stages) {
    set({ localStatStages: stages });
  },

  applyLocalStatChange(stat, change) {
    const current = get().localStatStages;
    const next = Math.max(-6, Math.min(6, current[stat] + change));
    set({ localStatStages: { ...current, [stat]: next } });
  },

  setRemoteSnapshot(snapshot) {
    set({ remoteActiveSnapshot: snapshot });
  },

  setPendingAttack(move) {
    set({ pendingAttack: move ? { move } : null });
  },

  setLastDamageResult(result) {
    set({ lastDamageResult: result });
  },

  setTurn(isMyTurn) {
    set({ isMyTurn });
  },

  setRemoteSessionId(sessionId) {
    set({ remoteSessionId: sessionId });
  },

  setError(message) {
    set({ error: message });
  },
}));

export function isBattleReady(state: BattleStoreState): boolean {
  return (
    state.connectionState === 'connected' &&
    state.localActiveInstanceId !== null &&
    state.remoteActiveSnapshot !== null
  );
}
