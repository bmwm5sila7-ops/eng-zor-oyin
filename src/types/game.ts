export type RoomId = 1 | 2 | 3;

export type ScreenMode = 'menu' | 'playing' | 'roomComplete' | 'gameComplete';

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  icon: 'key' | 'brassKey' | 'silverKey' | 'goldKey' | 'lens' | 'note' | 'gearBronze' | 'gearSteel' | 'gearGold' | 'prism';
  inspectTitle?: string;
  inspectBody?: string;
}

export interface RoomPuzzleState {
  // Room 1
  r1FoundDeskKey: boolean;
  r1DeskDrawerOpen: boolean;
  r1ChestOpen: boolean;
  r1PaintingSlid: boolean;
  r1SafeOpen: boolean;
  r1DoorUnlocked: boolean;

  // Room 2
  r2FoundBronzeGear: boolean;
  r2CabinetOpen: boolean;
  r2ChestOpen: boolean;
  r2GearsPlaced: {
    bronze: boolean;
    steel: boolean;
    gold: boolean;
  };
  r2CompartmentOpen: boolean;
  r2DoorUnlocked: boolean;

  // Room 3
  r3LooseBookPulled: boolean;
  r3ChestOpen: boolean;
  r3PrismPlaced: boolean;
  r3VaultBoxOpen: boolean;
  r3DoorUnlocked: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: number;
}

export interface RoomRecord {
  completed: boolean;
  bestTimeSeconds: number | null;
  hintsUsed: number;
}

export interface SaveGameData {
  currentRoom: RoomId;
  elapsedSeconds: number;
  hintsUsedInRun: number;
  inventoryIds: string[];
  selectedItemId: string | null;
  puzzleState: RoomPuzzleState;
  roomRecords: Record<RoomId, RoomRecord>;
  achievements: Achievement[];
  muted: boolean;
  lastSavedAt: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface InspectModalData {
  title: string;
  subtitle?: string;
  body: string;
  clueCode?: string;
  visualType?: 'journal' | 'books' | 'clock' | 'blueprint' | 'runes' | 'note';
}

export interface KeypadModalData {
  targetId: string;
  title: string;
  subtitle: string;
  digits: number;
  expectedCode: string;
}
