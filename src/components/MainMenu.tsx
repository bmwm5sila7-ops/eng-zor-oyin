import React from 'react';
import { Award, HelpCircle, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ROOMS_META } from '../data/roomsData';
import { Achievement, RoomId, RoomRecord } from '../types/game';

interface MainMenuProps {
  hasSavedRun: boolean;
  savedRoomId: RoomId;
  roomRecords: Record<RoomId, RoomRecord>;
  achievements: Achievement[];
  muted: boolean;
  onStartNewGame: (roomId: RoomId) => void;
  onContinueGame: () => void;
  onToggleMute: () => void;
  onOpenAchievements: () => void;
  onOpenControls: () => void;
}

function formatTime(sec: number | null): string {
  if (sec === null) return '--:--';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSavedRun,
  savedRoomId,
  roomRecords,
  achievements,
  muted,
  onStartNewGame,
  onContinueGame,
  onToggleMute,
  onOpenAchievements,
  onOpenControls,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-t from-[#0b0c10]/95 via-[#0b0c10]/70 to-[#0b0c10]/85 p-4 sm:p-8 overflow-y-auto custom-scroll">
      {/* Top Minimalist Bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
        <div className="text-sm font-medium tracking-widest text-[#d9a962] uppercase whitespace-nowrap shrink-0">
          3D Kvest Tajribasi
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAchievements}
            className="flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-[#f3efe6] bg-[#161820]/90 border border-white/10 rounded-lg hover:border-[#d9a962]/50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Award className="w-4 h-4 text-[#d9a962]" />
            <span>Yutuqlar ({unlockedCount}/{achievements.length})</span>
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-[#f3efe6] bg-[#161820]/90 border border-white/10 rounded-lg hover:border-[#d9a962]/50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <HelpCircle className="w-4 h-4 text-[#d9a962]" />
            <span className="hidden sm:inline">Boshqaruv</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
            className="flex items-center justify-center w-10 h-10 bg-[#161820]/90 border border-white/10 rounded-lg hover:border-[#d9a962]/50 text-[#f3efe6] transition-colors shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#a8a29e]" /> : <Volume2 className="w-4 h-4 text-[#d9a962]" />}
          </button>
        </div>
      </header>

      {/* Center Hero & Room Selector */}
      <main className="w-full max-w-5xl mx-auto my-auto py-6 sm:py-10 flex flex-col items-center text-center">
        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-wider text-[#f5efe2] mb-3" style={{ textWrap: 'balance' }}>
          ESCAPE ROOM ONLINE
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-[#c4bdb0] mb-7 sm:mb-9 leading-relaxed">
          Uchta sirli 3D xona, yashirin kalitlar, kodli seyflar va mexanik jumboqlar. Har bir detalni sinchiklab tekshiring va ozodlikka chiqing.
        </p>

        {/* Primary Action Row */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-8 sm:mb-10">
          {hasSavedRun && (
            <button
              type="button"
              onClick={onContinueGame}
              className="flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold bg-[#d9a962] text-[#111216] rounded-lg hover:bg-[#e5b977] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Davom ettirish ({savedRoomId}-xona)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onStartNewGame(1)}
            className={`flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
              hasSavedRun
                ? 'bg-[#171922]/95 text-[#f3efe6] border border-white/15 hover:border-[#d9a962]/60'
                : 'bg-[#d9a962] text-[#111216] hover:bg-[#e5b977]'
            }`}
          >
            {hasSavedRun ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{hasSavedRun ? "Yangi o'yin boshlash" : "O'yinni boshlash"}</span>
          </button>
        </div>

        {/* 3 Rooms Grid */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          {([1, 2, 3] as RoomId[]).map((id) => {
            const meta = ROOMS_META[id];
            const rec = roomRecords[id];
            return (
              <div
                key={id}
                className="flex flex-col justify-between p-5 bg-[#12141c]/90 border border-white/10 rounded-xl hover:border-[#d9a962]/45 transition-colors"
              >
                <div>
                  <div className="text-xs text-[#a8a29e] mb-1.5 flex items-center gap-2">
                    <span>{id}-bosqich</span>
                    <span aria-hidden="true">·</span>
                    <span className={rec.completed ? 'text-emerald-400' : 'text-[#d9a962]'}>
                      {rec.completed ? 'Yakunlangan' : 'Tayyor'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">Rekord: {formatTime(rec.bestTimeSeconds)}</span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#f5efe2] mb-1.5">
                    {meta.title.replace(`${id}-xona · `, '')}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#a8a29e] leading-relaxed mb-4">
                    {meta.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartNewGame(id)}
                  className="w-full py-2.5 px-4 text-xs sm:text-sm font-medium bg-[#1d202b] text-[#f3efe6] border border-white/10 rounded-lg hover:bg-[#d9a962] hover:text-[#111216] hover:border-[#d9a962] transition-colors min-h-[40px]"
                >
                  {id}-xonaga kirish
                </button>
              </div>
            );
          })}
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full max-w-6xl mx-auto text-center text-xs text-[#7c776f]">
        ESCAPE ROOM ONLINE · Sichqoncha, klaviatura (WASD) va sensorli ekranlar uchun moslashtirilgan
      </footer>
    </div>
  );
};
