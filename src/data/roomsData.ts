import { Achievement, CameraPreset, InventoryItem, RoomId, RoomPuzzleState } from '../types/game';

export interface RoomMeta {
  id: RoomId;
  title: string;
  subtitle: string;
  description: string;
  ambientHint: string;
  hints: (state: RoomPuzzleState) => string[];
  cameraPresets: CameraPreset[];
}

export const INITIAL_PUZZLE_STATE: RoomPuzzleState = {
  r1FoundDeskKey: false,
  r1DeskDrawerOpen: false,
  r1ChestOpen: false,
  r1PaintingSlid: false,
  r1SafeOpen: false,
  r1DoorUnlocked: false,

  r2FoundBronzeGear: false,
  r2CabinetOpen: false,
  r2ChestOpen: false,
  r2GearsPlaced: {
    bronze: false,
    steel: false,
    gold: false,
  },
  r2CompartmentOpen: false,
  r2DoorUnlocked: false,

  r3LooseBookPulled: false,
  r3ChestOpen: false,
  r3PrismPlaced: false,
  r3VaultBoxOpen: false,
  r3DoorUnlocked: false,
};

export const INVENTORY_ITEMS: Record<string, InventoryItem> = {
  r1_desk_key: {
    id: 'r1_desk_key',
    name: 'Tortma kaliti',
    description: "Kichik latun kalit. Yozuv stolidagi tortmani ochishga mo'ljallangan.",
    icon: 'brassKey',
  },
  r1_note_clue: {
    id: 'r1_note_clue',
    name: "Me'mor qaydi",
    description: "Stol tortmasidan topilgan chizma qog'ozi. Rasm ortidagi seyf haqida yozilgan.",
    icon: 'note',
    inspectTitle: "Me'morning Maxfiy Qaydi",
    inspectBody:
      "\"Devor rasmini suring — uning ortida temir seyf yashirilgan.\nSeyfning 4 xonali kodi ikki qismdan iborat:\n1) Sandiq ichidagi ikki raqamli yorliq.\n2) Devor soatida qizil doira bilan belgilangan soat va daqiqa raqamlari (2 va 9).\"",
  },
  r1_chest_clue: {
    id: 'r1_chest_clue',
    name: 'Seyf kodi (1-qism: 47)',
    description: "Sandiqdan topilgan mis yorliq. Ustiga '47' raqami o'yib yozilgan.",
    icon: 'lens',
    inspectTitle: 'Mis Yorliq: 47',
    inspectBody:
      "Sandiq ichidan topilgan bu mis plastinkada aniq qilib '47' raqami o'yilgan.\nEndi devor soatidagi ikkita qizil raqamni (29) qo'shib, rasm ortidagi seyfga kiriting: 4729.",
  },
  r1_exit_key: {
    id: 'r1_exit_key',
    name: 'Kabinet kaliti',
    description: "Og'ir temir kalit. 1-xonaning asosiy chiqish eshigini ochadi.",
    icon: 'key',
  },

  r2_gear_bronze: {
    id: 'r2_gear_bronze',
    name: "Bronza g'ildirak",
    description: "Ish stolidan topilgan tishli mexanizm qismi.",
    icon: 'gearBronze',
  },
  r2_gear_steel: {
    id: 'r2_gear_steel',
    name: "Po'lat g'ildirak",
    description: "Shisha shkafdan topilgan kumushrang tishli g'ildirak.",
    icon: 'gearSteel',
  },
  r2_gear_gold: {
    id: 'r2_gear_gold',
    name: "Oltin g'ildirak",
    description: "Latun sandiqdan chiqqan nozik oltin tishli g'ildirak.",
    icon: 'gearGold',
  },
  r2_silver_key: {
    id: 'r2_silver_key',
    name: 'Kumush kalit',
    description: "Latun sandiqni ochuvchi nafis kumush kalit.",
    icon: 'silverKey',
  },
  r2_exit_key: {
    id: 'r2_exit_key',
    name: 'Ustaxona kaliti',
    description: "Mexanizmdan chiqqan chiqish eshigi kaliti.",
    icon: 'key',
  },

  r3_chest_key: {
    id: 'r3_chest_key',
    name: 'Mis kalit',
    description: "Maxfiy kitob ortidan topilgan qadimiy mis kalit.",
    icon: 'brassKey',
  },
  r3_prism: {
    id: 'r3_prism',
    name: 'Kristall prizma',
    description: "Nurni sindirib yashirin belgilarni yorituvchi shaffof kristall.",
    icon: 'prism',
  },
  r3_master_key: {
    id: 'r3_master_key',
    name: 'Oltin asosiy kalit',
    description: "Xazina xonasining katta qo'sh eshigini ochadigan yakuniy kalit.",
    icon: 'goldKey',
  },
};

export const ROOMS_META: Record<RoomId, RoomMeta> = {
  1: {
    id: 1,
    title: "1-xona · Me'morning Kabineti",
    subtitle: "Yog'och kabinet va yashirin seyf",
    description:
      "Qadimiy me'morning shaxsiy ish xonasida qulflanib qoldingiz. Kitob javoni, yozuv stoli va devor rasmi ortidagi sirlarni oching.",
    ambientHint: "Barcha buyumlarni sichqoncha yoki barmoq bilan bosib tekshiring.",
    cameraPresets: [
      { id: 'overview', label: 'Umumiy', position: [0.2, 1.85, 2.55], target: [0, 1.25, -1.2] },
      { id: 'bookshelf', label: 'Javon', position: [-1.4, 1.55, -0.5], target: [-4.1, 1.35, -0.8] },
      { id: 'desk', label: 'Stol', position: [0.3, 1.65, 0.9], target: [2.4, 0.95, -0.6] },
      { id: 'backwall', label: 'Rasm va Soat', position: [0, 1.65, -0.9], target: [0, 1.7, -4.3] },
      { id: 'door', label: 'Eshik', position: [0, 1.5, 1.2], target: [0, 1.2, 4.3] },
    ],
    hints: (s) => {
      const list: string[] = [];
      if (!s.r1FoundDeskKey) {
        list.push("Kitob javonining o'rta tokchasiga qarang — u yerda kichik latun kalit yotibdi.");
      }
      if (s.r1FoundDeskKey && !s.r1DeskDrawerOpen) {
        list.push("Topilgan tortma kaliti bilan yozuv stolining chap tortmasini oching.");
      }
      if (!s.r1ChestOpen) {
        list.push("Kitob javonidagi rangli kitoblarni sanang: 3 ta qizil, 5 ta yashil, 1 ta oltin. Sandiq kodi: 351.");
      }
      if (!s.r1PaintingSlid) {
        list.push("Orqa devordagi tog' manzarali rasmni bosing — u yon tomonga suriladi!");
      }
      if (s.r1PaintingSlid && !s.r1SafeOpen) {
        list.push("Seyf kodi: sandiqdan chiqqan '47' va devor soatidagi qizil raqamlar '29' -> 4729.");
      }
      if (s.r1SafeOpen && !s.r1DoorUnlocked) {
        list.push("Seyfdan olgan kabinet kaliti bilan orqangizdagi yog'och chiqish eshigini oching.");
      }
      return list.length ? list : ["Chiqish eshigi ochildi — keying xonaga o'tishingiz mumkin!"];
    },
  },
  2: {
    id: 2,
    title: "2-xona · Soatsozning Ustaxonasi",
    subtitle: "Mexanik g'ildiraklar va chizmalar",
    description:
      "Tishli g'ildiraklar va aniqlik bilan ishlaydigan ustaxona. Uchta g'ildirakni topib devor mexanizmini ishga tushiring.",
    ambientHint: "Devor chizmasidagi raqam shisha shkafni ochishga yordam beradi.",
    cameraPresets: [
      { id: 'overview', label: 'Umumiy', position: [0.3, 1.85, 2.5], target: [0, 1.25, -1.0] },
      { id: 'workbench', label: 'Ish stoli', position: [-0.2, 1.65, 0.7], target: [-2.4, 1.0, -1.2] },
      { id: 'cabinet', label: 'Shisha shkaf', position: [0.8, 1.6, -1.1], target: [2.4, 1.4, -3.7] },
      { id: 'clockwork', label: 'Mexanizm', position: [-1.4, 1.6, 0.2], target: [-4.2, 1.55, 0.2] },
      { id: 'door', label: 'Eshik', position: [0, 1.5, 1.2], target: [0, 1.2, 4.3] },
    ],
    hints: (s) => {
      const list: string[] = [];
      if (!s.r2FoundBronzeGear) {
        list.push("Chap tarafdagi ish stoli ustida bronza tishli g'ildirak bor, uni oling.");
      }
      if (!s.r2CabinetOpen) {
        list.push("Orqa devordagi ko'k chizma rasmni tekshiring — 'MODEL 1894' yozuvi shisha shkaf kodi.");
      }
      if (s.r2CabinetOpen && !s.r2ChestOpen) {
        list.push("Shisha shkafdan olgan kumush kalit bilan o'ng burchakdagi latun sandiqni oching.");
      }
      if (
        s.r2FoundBronzeGear &&
        s.r2CabinetOpen &&
        s.r2ChestOpen &&
        (!s.r2GearsPlaced.bronze || !s.r2GearsPlaced.steel || !s.r2GearsPlaced.gold)
      ) {
        list.push("Barcha 3 ta tishli g'ildirakni chap devordagi mexanizm paneliga o'rnating.");
      }
      if (s.r2CompartmentOpen && !s.r2DoorUnlocked) {
        list.push("Mexanizm ostidagi qutidan chiqqan kalit bilan temir eshikni oching.");
      }
      return list.length ? list : ["Ustaxona eshigi ochildi!"];
    },
  },
  3: {
    id: 3,
    title: "3-xona · Sirli Xazina Xonasi",
    subtitle: "Yulduzlar xaritasi va oltin qulf",
    description:
      "So'nggi va eng qimmatli xona. Qadimiy kitoblar, kristall prizma va yulduzlar xaritasi sizni yakuniy ozodlikka olib chiqadi.",
    ambientHint: "Kristall prizmani stol ustidagi chiroq tagligiga joylashtiring.",
    cameraPresets: [
      { id: 'overview', label: 'Umumiy', position: [0, 1.85, 2.6], target: [0, 1.3, -1.2] },
      { id: 'bookshelf', label: 'Katta javon', position: [-1.4, 1.6, -0.5], target: [-4.1, 1.4, -0.6] },
      { id: 'desk', label: 'Arxiv stoli', position: [0.3, 1.65, 0.7], target: [2.4, 1.1, -0.8] },
      { id: 'vault', label: 'Xazina qulfi', position: [0, 1.6, -0.4], target: [0, 1.25, -2.8] },
      { id: 'door', label: 'Katta eshik', position: [0, 1.5, 1.2], target: [0, 1.3, 4.3] },
    ],
    hints: (s) => {
      const list: string[] = [];
      if (!s.r3LooseBookPulled) {
        list.push("Chap devordagi katta kitob javonida chiqib turgan tillarang kitobni bosing.");
      }
      if (s.r3LooseBookPulled && !s.r3ChestOpen) {
        list.push("Topilgan mis kalit bilan chap burchakdagi qimmatbaho sandiqni oching.");
      }
      if (s.r3ChestOpen && !s.r3PrismPlaced) {
        list.push("Sandiqdan olgan kristall prizmani o'ng tarafdagi arxiv stolining maxsus chiroq tagligiga qo'ying.");
      }
      if (s.r3PrismPlaced && !s.r3VaultBoxOpen) {
        list.push("Yulduzlar rasmidagi yorishgan 4 ta raqamni (6284) markazdagi xazina qutisi qulfida tering.");
      }
      if (s.r3VaultBoxOpen && !s.r3DoorUnlocked) {
        list.push("Xazina qutisidan olgan oltin asosiy kalit bilan katta qo'sh eshikni oching!");
      }
      return list.length ? list : ["Barcha xonalar muvaffaqiyatli yakunlandi!"];
    },
  },
};

export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_escape',
    title: 'Birinchi Qadam',
    description: "1-xona — Me'morning Kabinetidan muvaffaqiyatli chiqish.",
    unlocked: false,
  },
  {
    id: 'clockmaker',
    title: 'Soatsoz Ustasi',
    description: "2-xona — Ustaxona mexanizmini ishga tushirib ozod bo'lish.",
    unlocked: false,
  },
  {
    id: 'vault_master',
    title: 'Xazina Ovchisi',
    description: "Barcha 3 ta xonani yakunlab o'yinni g'alaba bilan tugatish.",
    unlocked: false,
  },
  {
    id: 'no_hints',
    title: 'Mustaqil Aql',
    description: 'Birorta ham maslahatdan foydalanmasdan xonadan chiqish.',
    unlocked: false,
  },
  {
    id: 'speed_runner',
    title: 'Tezkor Tadqiqotchi',
    description: 'Istalgan xonani 3 daqiqadan tezroq yakunlash.',
    unlocked: false,
  },
];
