import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Home,
  Lightbulb,
  Move,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { INVENTORY_ITEMS, ROOMS_META } from '../data/roomsData';
import { CameraPreset, RoomId } from '../types/game';
import { ItemIcon } from './ItemIcon';

interface GameHUDProps {
  roomId: RoomId;
  elapsedSeconds: number;
  inventoryIds: string[];
  selectedItemId: string | null;
  hoveredLabel: string | null;
  toastMessage: string | null;
  muted: boolean;
  onSelectItem: (id: string | null) => void;
  onInspectSelectedItem: (id: string) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onMobileMove: (vec: { x: number; y: number }) => void;
  onOpenHint: () => void;
  onRestartRoom: () => void;
  onToggleMute: () => void;
  onReturnMenu: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  roomId,
  elapsedSeconds,
  inventoryIds,
  selectedItemId,
  hoveredLabel,
  toastMessage,
  muted,
  onSelectItem,
  onInspectSelectedItem,
  onSelectCameraPreset,
  onMobileMove,
  onOpenHint,
  onRestartRoom,
  onToggleMute,
  onReturnMenu,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showMobilePad, setShowMobilePad] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>('overview');

  const meta = ROOMS_META[roomId];
  const selectedItem = selectedItemId ? INVENTORY_ITEMS[selectedItemId] : null;

  return (
    <>
      {/* Top Bar (Compact, solid dark surface, zero backdrop-blur) */}
      <div className="fixed top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 bg-[#11131a]/92 border border-white/10 rounded-xl min-h-[42px]">
          <span className="font-display text-xs sm:text-sm font-semibold text-[#f5efe2] truncate max-w-[160px] sm:max-w-xs">
            {meta.title}
          </span>
          <span className="text-[#5c5852]" aria-hidden="true">·</span>
          <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#d9a962] whitespace-nowrap">
            {formatTimer(elapsedSeconds)}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenHint}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#11131a]/92 text-[#f3efe6] border border-white/10 rounded-xl hover:border-[#d9a962]/60 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <Lightbulb className="w-4 h-4 text-[#d9a962]" />
            <span className="hidden sm:inline">Maslahat</span>
          </button>
          <button
            type="button"
            onClick={onRestartRoom}
            title="Xonani qayta boshlash"
            aria-label="Xonani qayta boshlash"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#11131a]/92 text-[#f3efe6] border border-white/10 rounded-xl hover:border-[#d9a962]/60 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <RotateCcw className="w-4 h-4 text-[#c4bdb0]" />
            <span className="hidden md:inline">Qayta</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
            className="flex items-center justify-center w-[42px] h-[42px] bg-[#11131a]/92 text-[#f3efe6] border border-white/10 rounded-xl hover:border-[#d9a962]/60 transition-colors shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#8c857b]" /> : <Volume2 className="w-4 h-4 text-[#d9a962]" />}
          </button>
          <button
            type="button"
            onClick={onReturnMenu}
            aria-label="Bosh menyu"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#11131a]/92 text-[#f3efe6] border border-white/10 rounded-xl hover:border-[#d9a962]/60 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <Home className="w-4 h-4 text-[#c4bdb0]" />
            <span className="hidden sm:inline">Menyu</span>
          </button>
        </div>
      </div>

      {/* Subtle Hover Target Label & Feedback Toast (never blocks center view) */}
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none max-w-[92vw]">
        {toastMessage && (
          <div className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#1b1e28]/95 text-[#f5efe2] border border-[#d9a962]/50 rounded-lg shadow-lg text-center">
            {toastMessage}
          </div>
        )}
        {hoveredLabel && (
          <div className="px-3.5 py-1.5 text-xs font-medium bg-[#11131a]/90 text-[#e7d6b5] border border-white/15 rounded-lg whitespace-nowrap">
            {hoveredLabel} · Bosish
          </div>
        )}
      </div>

      {/* Optional Touch Movement Pad (Right Bottom above Dock) */}
      {showMobilePad && !dockCollapsed && (
        <div className="fixed bottom-44 right-4 z-20 grid grid-cols-3 gap-1.5 p-2 bg-[#11131a]/92 border border-white/10 rounded-xl">
          <div />
          <button
            type="button"
            aria-label="Oldinga yurish"
            onPointerDown={() => onMobileMove({ x: 0, y: 1 })}
            onPointerUp={() => onMobileMove({ x: 0, y: 0 })}
            onPointerLeave={() => onMobileMove({ x: 0, y: 0 })}
            className="w-11 h-11 flex items-center justify-center bg-[#1c202b] border border-white/10 rounded-lg active:bg-[#d9a962] active:text-[#111216]"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Chapga yurish"
            onPointerDown={() => onMobileMove({ x: -1, y: 0 })}
            onPointerUp={() => onMobileMove({ x: 0, y: 0 })}
            onPointerLeave={() => onMobileMove({ x: 0, y: 0 })}
            className="w-11 h-11 flex items-center justify-center bg-[#1c202b] border border-white/10 rounded-lg active:bg-[#d9a962] active:text-[#111216]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Orqaga yurish"
            onPointerDown={() => onMobileMove({ x: 0, y: -1 })}
            onPointerUp={() => onMobileMove({ x: 0, y: 0 })}
            onPointerLeave={() => onMobileMove({ x: 0, y: 0 })}
            className="w-11 h-11 flex items-center justify-center bg-[#1c202b] border border-white/10 rounded-lg active:bg-[#d9a962] active:text-[#111216]"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="O'ngga yurish"
            onPointerDown={() => onMobileMove({ x: 1, y: 0 })}
            onPointerUp={() => onMobileMove({ x: 0, y: 0 })}
            onPointerLeave={() => onMobileMove({ x: 0, y: 0 })}
            className="w-11 h-11 flex items-center justify-center bg-[#1c202b] border border-white/10 rounded-lg active:bg-[#d9a962] active:text-[#111216]"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Unified Collapsible Bottom Control & Inventory Dock */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium bg-[#11131a]/92 text-[#c4bdb0] border border-white/10 rounded-t-lg hover:text-[#f3efe6] transition-colors"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? "Inventar va kamerani ko'rsatish" : 'Panelni yashirish'}</span>
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full bg-[#11131a]/94 border border-white/12 rounded-xl p-2.5 sm:p-3 flex flex-col gap-2.5">
            {/* Row 1: Camera Presets + Move Toggle */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto custom-scroll pb-0.5">
              <div className="flex items-center gap-1.5 shrink-0">
                <Camera className="w-3.5 h-3.5 text-[#d9a962] shrink-0 mr-0.5" />
                {meta.cameraPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setActivePresetId(preset.id);
                      onSelectCameraPreset(preset);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                      activePresetId === preset.id
                        ? 'bg-[#d9a962] text-[#111216]'
                        : 'bg-[#1a1d26] text-[#c4bdb0] hover:text-[#f3efe6] border border-white/8'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowMobilePad((v) => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                  showMobilePad
                    ? 'bg-[#d9a962] text-[#111216]'
                    : 'bg-[#1a1d26] text-[#c4bdb0] hover:text-[#f3efe6] border border-white/8'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                <span>Yurish tugmalari</span>
              </button>
            </div>

            {/* Row 2: Inventory Strip */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 overflow-x-auto custom-scroll flex-1 min-h-[48px]">
                <span className="text-xs text-[#8c857b] whitespace-nowrap shrink-0 pr-1">Inventar:</span>
                {inventoryIds.length === 0 ? (
                  <span className="text-xs text-[#6e685f] italic whitespace-nowrap">
                    Hozircha buyumlar yo'q — xonadagi narsalarni bosing
                  </span>
                ) : (
                  inventoryIds.map((id) => {
                    const item = INVENTORY_ITEMS[id];
                    if (!item) return null;
                    const isSelected = selectedItemId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectItem(isSelected ? null : id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                          isSelected
                            ? 'bg-[#2a2419] border-[#d9a962] text-[#f5efe2]'
                            : 'bg-[#181b24] border-white/10 text-[#d6cfc2] hover:border-white/25'
                        }`}
                      >
                        <ItemIcon type={item.icon} className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-medium">{item.name}</span>
                      </button>
                    );
                  })
                )}
              </div>

              {selectedItem && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedItem.inspectBody && (
                    <button
                      type="button"
                      onClick={() => onInspectSelectedItem(selectedItem.id)}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#d9a962] text-[#111216] rounded-lg hover:bg-[#e5b977] transition-colors whitespace-nowrap min-h-[40px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>O'qish</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
