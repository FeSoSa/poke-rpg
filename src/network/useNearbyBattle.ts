import { useEffect, useRef } from 'react';
import { useTeamStore } from '../store/teamStore';
import { useBattleStore } from '../store/battleStore';
import { getOrCreateTrainerName } from './trainerName';
import { NearbyService } from './nearbyService';
import { handleAttackChosen, toActivePokemonSnapshot } from './battleMessageHandlers';
import type { BattleMessage } from './protocol';
import type { PokemonInstance } from '../domain/types';

export interface NearbyBattleActions {
  sendLocalActiveUpdate(instance: PokemonInstance | null): void;
  sendSwitchPokemon(instance: PokemonInstance): void;
  sendAttackChosen(payload: Omit<Extract<BattleMessage, { type: 'ATTACK_CHOSEN' }>, 'type'>): void;
}

// Bridges the imperative NearbyService (native module events) to the
// reactive battleStore. Mounted once, exactly as long as the Combat tab is
// active — unmounting tears the connection down entirely (leaving the tab
// ends the session by design).
export function useNearbyBattle(): NearbyBattleActions {
  const connectedPeerIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const unsubscribers: Array<() => void> = [];

    async function start() {
      const available = await NearbyService.isAvailable();
      if (!available) {
        useBattleStore.getState().setError('nearbyUnavailable');
        return;
      }

      unsubscribers.push(
        NearbyService.onPeerFound((peer) => {
          useBattleStore.getState().addPeer(peer);
        })
      );
      unsubscribers.push(
        NearbyService.onPeerLost((peerId) => {
          useBattleStore.getState().removePeer(peerId);
        })
      );
      unsubscribers.push(
        NearbyService.onInvitationReceived((peer) => {
          useBattleStore.getState().setIncomingInvite(peer);
        })
      );
      unsubscribers.push(
        NearbyService.onConnected((peer) => {
          connectedPeerIdRef.current = peer.peerId;
          useBattleStore.getState().setConnected(peer);

          getOrCreateTrainerName().then((name) => {
            const localSessionId = useBattleStore.getState().localSessionId;
            NearbyService.sendMessage(peer.peerId, { type: 'HELLO', trainerName: name, sessionId: localSessionId });

            const localActiveId = useBattleStore.getState().localActiveInstanceId;
            const localInstance = localActiveId ? useTeamStore.getState().findInstance(localActiveId) : null;
            const snapshot = localInstance ? toActivePokemonSnapshot(localInstance.instance) : null;
            NearbyService.sendMessage(peer.peerId, { type: 'ACTIVE_POKEMON_UPDATE', snapshot });
          });
        })
      );
      unsubscribers.push(
        NearbyService.onDisconnected(() => {
          connectedPeerIdRef.current = null;
          useBattleStore.getState().setDisconnected();
        })
      );
      unsubscribers.push(
        NearbyService.onMessage(async (peerId, message: BattleMessage) => {
          const battleStore = useBattleStore.getState();

          switch (message.type) {
            case 'HELLO':
              battleStore.setRemoteSessionId(message.sessionId);
              break;

            case 'ACTIVE_POKEMON_UPDATE':
              battleStore.setRemoteSnapshot(message.snapshot);
              break;

            case 'SWITCH_POKEMON':
              // The sender just spent their turn switching — it's our turn now.
              battleStore.setRemoteSnapshot(message.snapshot);
              battleStore.setTurn(true);
              break;

            case 'ATTACK_CHOSEN': {
              // Idempotency guard: ignore a duplicate/racing attack while one
              // is already pending on this side (this device is the defender here).
              if (battleStore.pendingAttack) {
                break;
              }
              const result = await handleAttackChosen(message, {
                findInstance: useTeamStore.getState().findInstance,
                updateInstance: useTeamStore.getState().updateInstance,
                localActiveInstanceId: battleStore.localActiveInstanceId,
              });
              if (result) {
                battleStore.setLastDamageResult(result);
                await NearbyService.sendMessage(peerId, { type: 'DAMAGE_RESULT', result });

                // Stat stages the move applies to the defender (e.g. Growl
                // lowering the defender's Attack) — resolved on this device
                // since it's the one that ran resolveMoveEffect.
                const defenderStatChanges = result.statChangesApplied.filter((c) => c.target === 'defender');
                for (const change of defenderStatChanges) {
                  battleStore.applyLocalStatChange(change.stat, change.change);
                }

                const localActiveId = battleStore.localActiveInstanceId;
                const localInstance = localActiveId ? useTeamStore.getState().findInstance(localActiveId) : null;
                if (localInstance) {
                  await NearbyService.sendMessage(peerId, {
                    type: 'ACTIVE_POKEMON_UPDATE',
                    snapshot: toActivePokemonSnapshot(localInstance.instance, useBattleStore.getState().localStatStages),
                  });
                }

                // We finished resolving the attack against our own Pokémon —
                // our turn to act now.
                battleStore.setTurn(true);
              }
              break;
            }

            case 'DAMAGE_RESULT': {
              battleStore.setLastDamageResult(message.result);
              battleStore.setPendingAttack(null);

              // Apply the resolved effect on the attacker's own device: HP
              // change from drain/healing/recoil, and any stat stages the
              // move applies to the attacker itself (e.g. Swords Dance).
              const { result } = message;
              const attackerInstance = useTeamStore.getState().findInstance(result.attackerInstanceId);
              if (attackerInstance && attackerInstance.instance.currentHp !== result.attackerHpAfter) {
                useTeamStore
                  .getState()
                  .updateInstance(result.attackerInstanceId, (i) => ({ ...i, currentHp: result.attackerHpAfter, updatedAt: Date.now() }));
              }
              const attackerStatChanges = result.statChangesApplied.filter((c) => c.target === 'attacker');
              for (const change of attackerStatChanges) {
                battleStore.applyLocalStatChange(change.stat, change.change);
              }
              break;
            }
          }
        })
      );

      if (cancelled) return;

      useBattleStore.getState().setSearching();
      const trainerName = await getOrCreateTrainerName();
      try {
        await NearbyService.startAdvertisingAndDiscovery(trainerName);
      } catch {
        useBattleStore.getState().setError('permissionDenied');
      }
    }

    start();

    return () => {
      cancelled = true;
      unsubscribers.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // Ignore — best-effort cleanup.
        }
      });
      NearbyService.disconnect(connectedPeerIdRef.current ?? undefined).catch(() => {});
      NearbyService.stop().catch(() => {});
      useBattleStore.getState().reset();
    };
  }, []);

  return {
    sendLocalActiveUpdate(instance) {
      const peerId = connectedPeerIdRef.current;
      if (!peerId) return;
      NearbyService.sendMessage(peerId, {
        type: 'ACTIVE_POKEMON_UPDATE',
        snapshot: instance ? toActivePokemonSnapshot(instance) : null,
      });
    },
    sendSwitchPokemon(instance) {
      const peerId = connectedPeerIdRef.current;
      if (!peerId) return;
      NearbyService.sendMessage(peerId, {
        type: 'SWITCH_POKEMON',
        snapshot: toActivePokemonSnapshot(instance),
      });
    },
    sendAttackChosen(payload) {
      const peerId = connectedPeerIdRef.current;
      if (!peerId) return;
      NearbyService.sendMessage(peerId, { type: 'ATTACK_CHOSEN', ...payload });
    },
  };
}
