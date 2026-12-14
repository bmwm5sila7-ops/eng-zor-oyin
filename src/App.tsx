import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameHUD } from './components/GameHUD';
import { MainMenu } from './components/MainMenu';
import {
  AchievementsModal,
  CompleteModal,
  ControlsModal,
  HintModal,
  InspectModal,
  KeypadModal,
} from './components/PuzzleModals';
import {
  DEFAULT_ACHIEVEMENTS,
  INITIAL_PUZZLE_STATE,
  INVENTORY_ITEMS,
  ROOMS_META,
} from './data/roomsData';
import { EscapeViewport } from './three/EscapeViewport';
import {
  Achievement,
  CameraPreset,
  InspectModalData,
  KeypadModalData,
  RoomId,
  RoomPuzzleState,
  RoomRecord,
  SaveGameData,
  ScreenMode,
} from './types/game';

const STORAGE_KEY = 'escape_room_online_save_v1';

const DEFAULT_RECORDS: Record<RoomId, RoomRecord> = {
  1: { completed: false, bestTimeSeconds: null, hintsUsed: 0 },
  2: { completed: false, bestTimeSeconds: null, hintsUsed: 0 },
  3: { completed: false, bestTimeSeconds: null, hintsUsed: 0 },
};

function cloneInitialState(): RoomPuzzleState {
  return {
    ...INITIAL_PUZZLE_STATE,
    r2GearsPlaced: { ...INITIAL_PUZZLE_STATE.r2GearsPlaced },
  };
}

function loadSaveData(): SaveGameData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveGameData;
    if (!parsed || !parsed.currentRoom) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const initialSave = useMemo(() => loadSaveData(), []);

  const [screenMode, setScreenMode] = useState<ScreenMode>('menu');
  const [currentRoom, setCurrentRoom] = useState<RoomId>(initialSave?.currentRoom ?? 1);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(initialSave?.elapsedSeconds ?? 0);
  const [hintsUsedInRun, setHintsUsedInRun] = useState<number>(initialSave?.hintsUsedInRun ?? 0);
  const [inventoryIds, setInventoryIds] = useState<string[]>(initialSave?.inventoryIds ?? []);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(initialSave?.selectedItemId ?? null);
  const [puzzleState, setPuzzleState] = useState<RoomPuzzleState>(
    initialSave?.puzzleState ?? cloneInitialState()
  );
  const [roomRecords, setRoomRecords] = useState<Record<RoomId, RoomRecord>>(
    initialSave?.roomRecords ?? DEFAULT_RECORDS
  );
  const [achievements, setAchievements] = useState<Achievement[]>(
    initialSave?.achievements ?? DEFAULT_ACHIEVEMENTS
  );
  const [muted, setMuted] = useState<boolean>(initialSave?.muted ?? false);
  const [hasSavedRun, setHasSavedRun] = useState<boolean>(Boolean(initialSave && initialSave.elapsedSeconds > 0));

  // UI Overlays & Modals
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [keypadModal, setKeypadModal] = useState<KeypadModalData | null>(null);
  const [inspectModal, setInspectModal] = useState<InspectModalData | null>(null);
  const [hintModalOpen, setHintModalOpen] = useState<boolean>(false);
  const [achievementsOpen, setAchievementsOpen] = useState<boolean>(false);
  const [controlsOpen, setControlsOpen] = useState<boolean>(false);

  const [cameraPresetTrigger, setCameraPresetTrigger] = useState<{ preset: CameraPreset; seq: number } | null>(null);
  const [mobileMoveVec, setMobileMoveVec] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const toastTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Sync mute state
  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  // Persist to localStorage automatically
  useEffect(() => {
    const data: SaveGameData = {
      currentRoom,
      elapsedSeconds,
      hintsUsedInRun,
      inventoryIds,
      selectedItemId,
      puzzleState,
      roomRecords,
      achievements,
      muted,
      lastSavedAt: Date.now(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (elapsedSeconds > 0 || inventoryIds.length > 0) {
        setHasSavedRun(true);
      }
    } catch {
      // ignore quota errors
    }
  }, [currentRoom, elapsedSeconds, hintsUsedInRun, inventoryIds, selectedItemId, puzzleState, roomRecords, achievements, muted]);

  // Gameplay Timer (pauses in menu or completion)
  useEffect(() => {
    if (screenMode !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [screenMode]);

  const unlockAchievement = useCallback(
    (achId: string) => {
      setAchievements((prev) => {
        const target = prev.find((a) => a.id === achId);
        if (!target || target.unlocked) return prev;
        soundEngine.playAchievement();
        showToast(`Yutuq ochildi: ${target.title}`);
        return prev.map((a) => (a.id === achId ? { ...a, unlocked: true, unlockedAt: Date.now() } : a));
      });
    },
    [showToast]
  );

  const finishRoom = useCallback(
    (roomId: RoomId) => {
      setRoomRecords((prev) => {
        const prevRec = prev[roomId];
        const best =
          prevRec.bestTimeSeconds === null
            ? elapsedSeconds
            : Math.min(prevRec.bestTimeSeconds, elapsedSeconds);
        return {
          ...prev,
          [roomId]: {
            completed: true,
            bestTimeSeconds: best,
            hintsUsed: hintsUsedInRun,
          },
        };
      });

      if (roomId === 1) unlockAchievement('first_escape');
      if (roomId === 2) unlockAchievement('clockmaker');
      if (roomId === 3) unlockAchievement('vault_master');
      if (hintsUsedInRun === 0) unlockAchievement('no_hints');
      if (elapsedSeconds <= 180) unlockAchievement('speed_runner');

      if (completeTimerRef.current) window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = window.setTimeout(() => {
        setScreenMode(roomId === 3 ? 'gameComplete' : 'roomComplete');
      }, 1250);
    },
    [elapsedSeconds, hintsUsedInRun, unlockAchievement]
  );

  const resetRoomForPlay = useCallback((roomId: RoomId) => {
    if (completeTimerRef.current) window.clearTimeout(completeTimerRef.current);
    setCurrentRoom(roomId);
    setElapsedSeconds(0);
    setHintsUsedInRun(0);
    setInventoryIds([]);
    setSelectedItemId(null);
    setPuzzleState(cloneInitialState());
    setKeypadModal(null);
    setInspectModal(null);
    setHintModalOpen(false);
    setToastMessage(null);
    setHoveredLabel(null);
    setScreenMode('playing');
    soundEngine.startAmbience();
    soundEngine.playClick();
  }, []);

  const handleContinueGame = useCallback(() => {
    soundEngine.startAmbience();
    soundEngine.playClick();
    setScreenMode('playing');
  }, []);

  const addInventoryItem = useCallback((itemId: string) => {
    setInventoryIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
  }, []);

  const removeInventoryItem = useCallback((itemId: string) => {
    setInventoryIds((prev) => prev.filter((id) => id !== itemId));
    setSelectedItemId((prev) => (prev === itemId ? null : prev));
  }, []);

  const canUseItem = useCallback(
    (requiredId: string): { ok: boolean; wrongSelected: boolean } => {
      if (selectedItemId && selectedItemId !== requiredId) {
        return { ok: false, wrongSelected: true };
      }
      return { ok: inventoryIds.includes(requiredId), wrongSelected: false };
    },
    [inventoryIds, selectedItemId]
  );

  const handleInteract = useCallback(
    (interactId: string) => {
      if (screenMode !== 'playing') return;

      // ─── ROOM 1 ───
      if (interactId === 'r1_desk_key') {
        if (!puzzleState.r1FoundDeskKey) {
          soundEngine.playPickup();
          setPuzzleState((s) => ({ ...s, r1FoundDeskKey: true }));
          addInventoryItem('r1_desk_key');
          showToast("Tortma kaliti topildi!");
        }
        return;
      }

      if (interactId === 'r1_journal') {
        soundEngine.playClick();
        setInspectModal({
          title: "Me'morning Kundaligi",
          subtitle: '1-xona · Yozuv stoli',
          body: "Kundalik sahifasida shunday yozilgan:\n\n1. Javondagi rangli kitoblarni sanang (Qizil, Yashil, Oltin) — bu sandiqning 3 xonali kodini beradi.\n2. Devor rasmi ortida temir seyf yashirilgan.\n3. Devor soatidagi qizil raqamlar seyf kodining oxirgi ikki raqamidir.",
        });
        return;
      }

      if (interactId === 'r1_bookshelf') {
        soundEngine.playClick();
        setInspectModal({
          title: 'Kitob Javoni',
          subtitle: 'Yashirin raqamlar',
          visualType: 'books',
          body: "Yuqori tokchada kitoblar alohida ranglar bo'yicha tartiblangan:\n3 ta qizil, 5 ta yashil va 1 ta oltin kitob.\nTartib bo'yicha: 3 · 5 · 1.",
        });
        return;
      }

      if (interactId === 'r1_desk_drawer') {
        if (puzzleState.r1DeskDrawerOpen) {
          soundEngine.playClick();
          const note = INVENTORY_ITEMS.r1_note_clue;
          setInspectModal({
            title: note.inspectTitle || note.name,
            subtitle: 'Stol tortmasi',
            body: note.inspectBody || '',
          });
          return;
        }
        const check = canUseItem('r1_desk_key');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Tanlangan buyum bu qulfga mos kelmadi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Stol tortmasi qulflangan. Kichik latun kalitni toping.");
          return;
        }
        soundEngine.playKeyUnlock();
        removeInventoryItem('r1_desk_key');
        setPuzzleState((s) => ({ ...s, r1DeskDrawerOpen: true }));
        addInventoryItem('r1_note_clue');
        showToast("Tortma ochildi! Me'mor qaydi olindi.");
        return;
      }

      if (interactId === 'r1_chest') {
        if (puzzleState.r1ChestOpen) {
          soundEngine.playClick();
          const item = INVENTORY_ITEMS.r1_chest_clue;
          setInspectModal({
            title: item.inspectTitle || item.name,
            subtitle: 'Sandiq ichidagi yorliq',
            body: item.inspectBody || '',
          });
          return;
        }
        soundEngine.playClick();
        setKeypadModal({
          targetId: 'r1_chest',
          title: "Yog'och Sandiq Qulfi",
          subtitle: "Kitob javonidagi rangli kitoblar sonini kiriting (Qizil · Yashil · Oltin).",
          digits: 3,
          expectedCode: '351',
        });
        return;
      }

      if (interactId === 'r1_painting') {
        if (!puzzleState.r1PaintingSlid) {
          soundEngine.playGearClick();
          setPuzzleState((s) => ({ ...s, r1PaintingSlid: true }));
          showToast("Devor rasmi surildi — ortida temir seyf ochildi!");
        } else {
          soundEngine.playClick();
          showToast("Rasm ortida temir seyf joylashgan.");
        }
        return;
      }

      if (interactId === 'r1_clock') {
        soundEngine.playClick();
        setInspectModal({
          title: 'Qadimiy Devor Soati',
          subtitle: 'Vaqt belgisi',
          visualType: 'clock',
          body: "Soat to'xtab qolgan. Strelkalar 2 va 9 raqamlariga qadalgan, ularning atrofi esa qizil doira bilan belgilangan: 29.",
        });
        return;
      }

      if (interactId === 'r1_wall_safe') {
        if (!puzzleState.r1PaintingSlid) {
          soundEngine.playClick();
          showToast("Avval devor rasmini bosing va uni chetga suring.");
          return;
        }
        if (puzzleState.r1SafeOpen) {
          soundEngine.playClick();
          showToast("Temir seyf allaqachon ochilgan.");
          return;
        }
        soundEngine.playClick();
        setKeypadModal({
          targetId: 'r1_wall_safe',
          title: 'Temir Seyf Qulfi',
          subtitle: "Sandiqdagi 2 raqam (47) va devor soatidagi raqamlarni (29) birlashtiring.",
          digits: 4,
          expectedCode: '4729',
        });
        return;
      }

      if (interactId === 'r1_exit_door') {
        if (puzzleState.r1DoorUnlocked) return;
        const check = canUseItem('r1_exit_key');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Bu buyum chiqish eshigini ochmaydi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Chiqish eshigi qulflangan. Seyfdan asosiy kalitni toping.");
          return;
        }
        soundEngine.playDoorOpen();
        removeInventoryItem('r1_exit_key');
        setPuzzleState((s) => ({ ...s, r1DoorUnlocked: true }));
        showToast("Eshik ochildi! 1-xonadan muvaffaqiyatli chiqdingiz.");
        finishRoom(1);
        return;
      }

      // ─── ROOM 2 ───
      if (interactId === 'r2_gear_bronze') {
        if (!puzzleState.r2FoundBronzeGear) {
          soundEngine.playPickup();
          setPuzzleState((s) => ({ ...s, r2FoundBronzeGear: true }));
          addInventoryItem('r2_gear_bronze');
          showToast("Bronza tishli g'ildirak olindi!");
        }
        return;
      }

      if (interactId === 'r2_note') {
        soundEngine.playClick();
        setInspectModal({
          title: 'Soatsoz Ustasining Yozuvi',
          subtitle: '2-xona · Ish stoli',
          body: "\"Shisha shkaf qulfini ochish uchun devor chizmasidagi model raqamini ko'ring.\nUchta tishli g'ildirakni (Bronza, Po'lat, Oltin) chap devordagi mexanizmga joylashtiring — shunda chiqish kaliti ochiladi.\"",
        });
        return;
      }

      if (interactId === 'r2_blueprint') {
        soundEngine.playClick();
        setInspectModal({
          title: 'Mexanizm Chizmasi',
          subtitle: 'Orqa devor',
          visualType: 'blueprint',
          body: "Chizmaning pastki burchagida yirik harflar bilan 'MODEL 1894' deb yozilgan. Bu shisha shkaf kodi.",
        });
        return;
      }

      if (interactId === 'r2_cabinet') {
        if (puzzleState.r2CabinetOpen) {
          soundEngine.playClick();
          showToast("Shisha shkaf ochilgan.");
          return;
        }
        soundEngine.playClick();
        setKeypadModal({
          targetId: 'r2_cabinet',
          title: 'Shisha Shkaf Qulfi',
          subtitle: "Devor chizmasida ko'rsatilgan 4 xonali yil/model raqamini kiriting.",
          digits: 4,
          expectedCode: '1894',
        });
        return;
      }

      if (interactId === 'r2_chest') {
        if (puzzleState.r2ChestOpen) {
          soundEngine.playClick();
          showToast("Latun sandiq allaqachon ochilgan.");
          return;
        }
        const check = canUseItem('r2_silver_key');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Bu buyum latun sandiqqa mos kelmadi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Latun sandiq kumush kalit bilan ochiladi.");
          return;
        }
        soundEngine.playKeyUnlock();
        removeInventoryItem('r2_silver_key');
        setPuzzleState((s) => ({ ...s, r2ChestOpen: true }));
        addInventoryItem('r2_gear_gold');
        showToast("Sandiq ochildi! Oltin tishli g'ildirak topildi.");
        return;
      }

      if (interactId === 'r2_clockwork') {
        if (puzzleState.r2CompartmentOpen) {
          soundEngine.playClick();
          showToast("Mexanizm aylanmoqda va chiqish kaliti berilgan.");
          return;
        }

        const hasBronze = inventoryIds.includes('r2_gear_bronze');
        const hasSteel = inventoryIds.includes('r2_gear_steel');
        const hasGold = inventoryIds.includes('r2_gear_gold');

        let placedAny = false;
        const nextPlaced = { ...puzzleState.r2GearsPlaced };

        if (selectedItemId === 'r2_gear_bronze' && !nextPlaced.bronze) {
          nextPlaced.bronze = true;
          removeInventoryItem('r2_gear_bronze');
          placedAny = true;
        } else if (selectedItemId === 'r2_gear_steel' && !nextPlaced.steel) {
          nextPlaced.steel = true;
          removeInventoryItem('r2_gear_steel');
          placedAny = true;
        } else if (selectedItemId === 'r2_gear_gold' && !nextPlaced.gold) {
          nextPlaced.gold = true;
          removeInventoryItem('r2_gear_gold');
          placedAny = true;
        } else if (!selectedItemId) {
          if (hasBronze && !nextPlaced.bronze) {
            nextPlaced.bronze = true;
            removeInventoryItem('r2_gear_bronze');
            placedAny = true;
          }
          if (hasSteel && !nextPlaced.steel) {
            nextPlaced.steel = true;
            removeInventoryItem('r2_gear_steel');
            placedAny = true;
          }
          if (hasGold && !nextPlaced.gold) {
            nextPlaced.gold = true;
            removeInventoryItem('r2_gear_gold');
            placedAny = true;
          }
        } else {
          soundEngine.playError();
          showToast("Mexanizmga faqat tishli g'ildiraklar o'rnatiladi.");
          return;
        }

        if (!placedAny) {
          soundEngine.playClick();
          const count = [nextPlaced.bronze, nextPlaced.steel, nextPlaced.gold].filter(Boolean).length;
          showToast(`Mexanizm paneli: ${count}/3 g'ildirak o'rnatilgan. Qolgan g'ildiraklarni toping.`);
          return;
        }

        const allThree = nextPlaced.bronze && nextPlaced.steel && nextPlaced.gold;
        if (allThree) {
          soundEngine.playSuccess();
          setPuzzleState((s) => ({
            ...s,
            r2GearsPlaced: nextPlaced,
            r2CompartmentOpen: true,
          }));
          addInventoryItem('r2_exit_key');
          showToast("Barcha g'ildiraklar ishga tushdi! Ustaxona kaliti chiqdi.");
        } else {
          soundEngine.playGearClick();
          setPuzzleState((s) => ({ ...s, r2GearsPlaced: nextPlaced }));
          const count = [nextPlaced.bronze, nextPlaced.steel, nextPlaced.gold].filter(Boolean).length;
          showToast(`G'ildirak o'rnatildi (${count}/3). Qolganini ham toping.`);
        }
        return;
      }

      if (interactId === 'r2_exit_door') {
        if (puzzleState.r2DoorUnlocked) return;
        const check = canUseItem('r2_exit_key');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Bu buyum eshik qulfini ochmaydi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Eshik qulflangan. Mexanizmni ishga tushirib kalitni oling.");
          return;
        }
        soundEngine.playDoorOpen();
        removeInventoryItem('r2_exit_key');
        setPuzzleState((s) => ({ ...s, r2DoorUnlocked: true }));
        showToast("Ustaxona eshigi ochildi!");
        finishRoom(2);
        return;
      }

      // ─── ROOM 3 ───
      if (interactId === 'r3_bookshelf') {
        if (!puzzleState.r3LooseBookPulled) {
          soundEngine.playPickup();
          setPuzzleState((s) => ({ ...s, r3LooseBookPulled: true }));
          addInventoryItem('r3_chest_key');
          showToast("Bo'sh kitob tortildi — yashirin mis kalit topildi!");
        } else {
          soundEngine.playClick();
          showToast("Javonning maxfiy joyidan mis kalit olingan.");
        }
        return;
      }

      if (interactId === 'r3_chest') {
        if (puzzleState.r3ChestOpen) {
          soundEngine.playClick();
          showToast("Qimmatbaho sandiq ochilgan.");
          return;
        }
        const check = canUseItem('r3_chest_key');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Bu buyum sandiq qulfiga mos kelmadi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Sandiq mis kalit bilan ochiladi. Kitob javonini tekshiring.");
          return;
        }
        soundEngine.playKeyUnlock();
        removeInventoryItem('r3_chest_key');
        setPuzzleState((s) => ({ ...s, r3ChestOpen: true }));
        addInventoryItem('r3_prism');
        showToast("Sandiq ochildi! Kristall prizma olindi.");
        return;
      }

      if (interactId === 'r3_prism_pedestal') {
        if (puzzleState.r3PrismPlaced) {
          soundEngine.playClick();
          showToast("Prizma orqa devordagi yulduzlar xaritasini yoritmoqda.");
          return;
        }
        const check = canUseItem('r3_prism');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Taglikka faqat kristall prizma o'rnatiladi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Bu chiroq tagligiga kristall prizma qo'yish kerak.");
          return;
        }
        soundEngine.playSuccess();
        removeInventoryItem('r3_prism');
        setPuzzleState((s) => ({ ...s, r3PrismPlaced: true }));
        showToast("Prizma o'rnatildi! Yulduzlar xaritasida sirli raqamlar yorishdi.");
        return;
      }

      if (interactId === 'r3_constellation') {
        soundEngine.playClick();
        if (!puzzleState.r3PrismPlaced) {
          setInspectModal({
            title: 'Yulduzlar Xaritasi',
            subtitle: 'Qorong‘i devor rasmi',
            body: "Tasvir juda xira. Raqamlarni ko'rish uchun arxiv stolidagi chiroq tagligiga kristall prizmani joylashtiring.",
          });
        } else {
          setInspectModal({
            title: 'Yorishgan Yulduzlar Xaritasi',
            subtitle: 'Xazina qutisi kodi',
            visualType: 'runes',
            body: "Prizma nuri ostida to'rtta yulduz belgisi yorishib ko'rindi: 6 · 2 · 8 · 4.",
          });
        }
        return;
      }

      if (interactId === 'r3_vault_box') {
        if (puzzleState.r3VaultBoxOpen) {
          soundEngine.playClick();
          showToast("Xazina qutisi ochilgan.");
          return;
        }
        soundEngine.playClick();
        setKeypadModal({
          targetId: 'r3_vault_box',
          title: 'Xazina Qutisi Qulfi',
          subtitle: "Yulduzlar xaritasida yorishgan 4 xonali kodni kiriting.",
          digits: 4,
          expectedCode: '6284',
        });
        return;
      }

      if (interactId === 'r3_exit_door') {
        if (puzzleState.r3DoorUnlocked) return;
        const check = canUseItem('r3_master_key');
        if (check.wrongSelected) {
          soundEngine.playError();
          showToast("Bu buyum xazina eshigini ochmaydi.");
          return;
        }
        if (!check.ok) {
          soundEngine.playClick();
          showToast("Katta qo'sh eshik oltin asosiy kalit bilan ochiladi.");
          return;
        }
        soundEngine.playDoorOpen();
        removeInventoryItem('r3_master_key');
        setPuzzleState((s) => ({ ...s, r3DoorUnlocked: true }));
        showToast("Katta xazina eshigi ochildi!");
        finishRoom(3);
      }
    },
    [
      screenMode,
      puzzleState,
      inventoryIds,
      selectedItemId,
      canUseItem,
      addInventoryItem,
      removeInventoryItem,
      showToast,
      finishRoom,
    ]
  );

  const handleKeypadSuccess = useCallback(
    (targetId: string) => {
      setKeypadModal(null);

      if (targetId === 'r1_chest') {
        setPuzzleState((s) => ({ ...s, r1ChestOpen: true }));
        addInventoryItem('r1_chest_clue');
        const item = INVENTORY_ITEMS.r1_chest_clue;
        setInspectModal({
          title: item.inspectTitle || item.name,
          subtitle: 'Sandiq ochildi!',
          body: item.inspectBody || '',
        });
        showToast("Sandiq ochildi! Mis yorliq (47) olindi.");
      } else if (targetId === 'r1_wall_safe') {
        setPuzzleState((s) => ({ ...s, r1SafeOpen: true }));
        addInventoryItem('r1_exit_key');
        showToast("Temir seyf ochildi! Kabinet kaliti olindi.");
      } else if (targetId === 'r2_cabinet') {
        setPuzzleState((s) => ({ ...s, r2CabinetOpen: true }));
        addInventoryItem('r2_silver_key');
        addInventoryItem('r2_gear_steel');
        showToast("Shisha shkaf ochildi! Kumush kalit va po'lat g'ildirak topildi.");
      } else if (targetId === 'r3_vault_box') {
        setPuzzleState((s) => ({ ...s, r3VaultBoxOpen: true }));
        addInventoryItem('r3_master_key');
        showToast("Xazina qutisi ochildi! Oltin asosiy kalit olindi.");
      }
    },
    [addInventoryItem, showToast]
  );

  const handleInspectSelectedItem = useCallback((id: string) => {
    const item = INVENTORY_ITEMS[id];
    if (!item || !item.inspectBody) return;
    soundEngine.playClick();
    setInspectModal({
      title: item.inspectTitle || item.name,
      subtitle: 'Inventar buyumi',
      body: item.inspectBody,
    });
  }, []);

  const handleOpenHint = useCallback(() => {
    soundEngine.playClick();
    setHintsUsedInRun((h) => h + 1);
    setHintModalOpen(true);
  }, []);

  const currentHints = useMemo(() => ROOMS_META[currentRoom].hints(puzzleState), [currentRoom, puzzleState]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0c10]">
      {/* Persistent Full-Viewport 3D Scene */}
      <EscapeViewport
        roomId={currentRoom}
        puzzleState={puzzleState}
        isMenuMode={screenMode !== 'playing'}
        cameraPresetTrigger={cameraPresetTrigger}
        mobileMoveVec={mobileMoveVec}
        onInteract={handleInteract}
        onHoverChange={setHoveredLabel}
      />

      {/* Main Menu Overlay */}
      {screenMode === 'menu' && (
        <MainMenu
          hasSavedRun={hasSavedRun}
          savedRoomId={currentRoom}
          roomRecords={roomRecords}
          achievements={achievements}
          muted={muted}
          onStartNewGame={(roomId) => resetRoomForPlay(roomId)}
          onContinueGame={handleContinueGame}
          onToggleMute={() => setMuted((m) => !m)}
          onOpenAchievements={() => {
            soundEngine.playClick();
            setAchievementsOpen(true);
          }}
          onOpenControls={() => {
            soundEngine.playClick();
            setControlsOpen(true);
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {screenMode === 'playing' && (
        <GameHUD
          roomId={currentRoom}
          elapsedSeconds={elapsedSeconds}
          inventoryIds={inventoryIds}
          selectedItemId={selectedItemId}
          hoveredLabel={hoveredLabel}
          toastMessage={toastMessage}
          muted={muted}
          onSelectItem={(id) => {
            soundEngine.playClick();
            setSelectedItemId(id);
          }}
          onInspectSelectedItem={handleInspectSelectedItem}
          onSelectCameraPreset={(preset) => {
            soundEngine.playClick();
            setCameraPresetTrigger((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }));
          }}
          onMobileMove={setMobileMoveVec}
          onOpenHint={handleOpenHint}
          onRestartRoom={() => resetRoomForPlay(currentRoom)}
          onToggleMute={() => setMuted((m) => !m)}
          onReturnMenu={() => {
            soundEngine.playClick();
            setScreenMode('menu');
          }}
        />
      )}

      {/* Puzzle & System Modals */}
      {keypadModal && (
        <KeypadModal
          data={keypadModal}
          onSuccess={handleKeypadSuccess}
          onClose={() => setKeypadModal(null)}
        />
      )}

      {inspectModal && (
        <InspectModal
          data={inspectModal}
          onClose={() => setInspectModal(null)}
        />
      )}

      {hintModalOpen && (
        <HintModal
          hints={currentHints}
          onClose={() => setHintModalOpen(false)}
        />
      )}

      {(screenMode === 'roomComplete' || screenMode === 'gameComplete') && (
        <CompleteModal
          isFinalVictory={screenMode === 'gameComplete'}
          roomId={currentRoom}
          elapsedSeconds={elapsedSeconds}
          hintsUsed={hintsUsedInRun}
          onNextRoom={() => resetRoomForPlay((currentRoom + 1) as RoomId)}
          onReplayRoom={() => resetRoomForPlay(screenMode === 'gameComplete' ? 1 : currentRoom)}
          onMainMenu={() => setScreenMode('menu')}
        />
      )}

      {achievementsOpen && (
        <AchievementsModal
          achievements={achievements}
          onClose={() => setAchievementsOpen(false)}
        />
      )}

      {controlsOpen && <ControlsModal onClose={() => setControlsOpen(false)} />}
    </div>
  );
}
