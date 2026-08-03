import { Platform, PermissionsAndroid } from 'react-native';
import type { Permission } from 'react-native/Libraries/PermissionsAndroid/PermissionsAndroid';
import {
  Strategy,
  isPlayServicesAvailable,
  startAdvertise,
  stopAdvertise,
  startDiscovery,
  stopDiscovery,
  requestConnection,
  acceptConnection,
  rejectConnection,
  disconnect,
  sendText,
  onPeerFound,
  onPeerLost,
  onInvitationReceived,
  onConnected,
  onDisconnected,
  onTextReceived,
  type Unsubscribe,
} from 'expo-nearby-connections';
import { encodeBattleMessage, decodeBattleMessage, type BattleMessage } from './protocol';

export interface DiscoveredPeer {
  peerId: string;
  name: string;
}

const STRATEGY = Strategy.P2P_POINT_TO_POINT;

const ANDROID_PERMISSIONS: Permission[] = [
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.BLUETOOTH_SCAN',
  'android.permission.BLUETOOTH_CONNECT',
  'android.permission.BLUETOOTH_ADVERTISE',
  'android.permission.NEARBY_WIFI_DEVICES',
];

async function ensureAndroidPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.requestMultiple(ANDROID_PERMISSIONS);
  return Object.values(granted).every((status) => status === PermissionsAndroid.RESULTS.GRANTED);
}

export const NearbyService = {
  async isAvailable(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    try {
      return await isPlayServicesAvailable();
    } catch {
      return false;
    }
  },

  async startAdvertisingAndDiscovery(localName: string): Promise<void> {
    const permitted = await ensureAndroidPermissions();
    if (!permitted) {
      throw new Error('permission-denied');
    }
    await Promise.all([startAdvertise(localName, STRATEGY), startDiscovery(localName, STRATEGY)]);
  },

  async stop(): Promise<void> {
    try {
      await stopAdvertise();
    } catch {
      // Tolerant of being called when already stopped.
    }
    try {
      await stopDiscovery();
    } catch {
      // Tolerant of being called when already stopped.
    }
  },

  requestConnection(peerId: string): Promise<void> {
    return requestConnection(peerId);
  },

  acceptConnection(peerId: string): Promise<void> {
    return acceptConnection(peerId);
  },

  rejectConnection(peerId: string): Promise<void> {
    return rejectConnection(peerId);
  },

  async disconnect(peerId?: string): Promise<void> {
    try {
      await disconnect(peerId);
    } catch {
      // Tolerant of being called when already disconnected.
    }
  },

  async sendMessage(peerId: string, message: BattleMessage): Promise<void> {
    try {
      await sendText(peerId, encodeBattleMessage(message));
    } catch (error) {
      console.warn('[NearbyService] sendMessage failed', error);
    }
  },

  onPeerFound(cb: (peer: DiscoveredPeer) => void): Unsubscribe {
    return onPeerFound((data) => cb({ peerId: data.peerId, name: data.name }));
  },

  onPeerLost(cb: (peerId: string) => void): Unsubscribe {
    return onPeerLost((data) => cb(data.peerId));
  },

  onInvitationReceived(cb: (peer: DiscoveredPeer) => void): Unsubscribe {
    return onInvitationReceived((data) => cb({ peerId: data.peerId, name: data.name }));
  },

  onConnected(cb: (peer: DiscoveredPeer) => void): Unsubscribe {
    return onConnected((data) => cb({ peerId: data.peerId, name: data.name }));
  },

  onDisconnected(cb: (peerId: string) => void): Unsubscribe {
    return onDisconnected((data) => cb(data.peerId));
  },

  onMessage(cb: (peerId: string, message: BattleMessage) => void): Unsubscribe {
    return onTextReceived((data) => {
      const message = decodeBattleMessage(data.text);
      if (!message) {
        console.warn('[NearbyService] discarded malformed message from', data.peerId);
        return;
      }
      cb(data.peerId, message);
    });
  },
};
