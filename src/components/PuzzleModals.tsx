import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Delete, Keyboard, Lightbulb, Lock, Mouse, RotateCcw, Smartphone, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { Achievement, InspectModalData, KeypadModalData, RoomId } from '../types/game';

/* ─── KEYPAD MODAL ─── */
interface KeypadModalProps {
  data: KeypadModalData;
  onSuccess: (targetId: string) => void;
  onClose: () => void;
}

export const KeypadModal: React.FC<KeypadModalProps> = ({ data, onSuccess, onClose }) => {
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setCode('');
    setErrorMsg(null);
  }, [data]);

  const handleDigit = (d: string) => {
    if (code.length >= data.digits) return;
    soundEngine.playKeypadBeep(code.length);
    const next = code + d;
    setCode(next);
    setErrorMsg(null);
  };

  const handleDelete = () => {
    soundEngine.playClick();
    setCode((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  };

  const handleSubmit = () => {
    if (code === data.expectedCode) {
      soundEngine.playSuccess();
      onSuccess(data.targetId);
    } else {
      soundEngine.playError();
      setErrorMsg("Kod noto'g'ri. Xonadagi belgilarni qayta tekshiring.");
      setCode('');
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-sm bg-[#13151e] border border-white/15 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#d9a962] mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Kodli qulf · {data.digits} raqam</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-[#f5efe2]">{data.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1d202b] text-[#a8a29e] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#a8a29e] mb-4">{data.subtitle}</p>

        {/* Digit Display */}
        <div className="flex items-center justify-center gap-2.5 mb-4">
          {Array.from({ length: data.digits }).map((_, idx) => (
            <div
              key={idx}
              className="w-12 h-14 flex items-center justify-center bg-[#0b0d12] border border-[#d9a962]/40 rounded-lg font-mono-tabular text-2xl font-bold text-[#f5efe2]"
            >
              {code[idx] ?? '·'}
            </div>
          ))}
        </div>

        {errorMsg && <p className="text-xs text-red-400 text-center mb-3">{errorMsg}</p>}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-12 font-mono-tabular text-lg font-semibold bg-[#1c1f2b] hover:bg-[#272b3b] active:bg-[#d9a962] active:text-[#111216] text-[#f5efe2] border border-white/10 rounded-xl transition-colors"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleDelete}
            aria-label="O'chirish"
            className="h-12 flex items-center justify-center bg-[#1c1f2b] hover:bg-[#272b3b] text-[#c4bdb0] border border-white/10 rounded-xl"
          >
            <Delete className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 font-mono-tabular text-lg font-semibold bg-[#1c1f2b] hover:bg-[#272b3b] active:bg-[#d9a962] active:text-[#111216] text-[#f5efe2] border border-white/10 rounded-xl transition-colors"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-12 font-semibold text-sm bg-[#d9a962] hover:bg-[#e5b977] text-[#111216] rounded-xl transition-colors"
          >
            Ochish
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── INSPECT / CLUE MODAL ─── */
interface InspectModalProps {
  data: InspectModalData;
  onClose: () => void;
}

export const InspectModal: React.FC<InspectModalProps> = ({ data, onClose }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md bg-[#141720] border border-[#d9a962]/30 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            {data.subtitle && <div className="text-xs text-[#d9a962] mb-1">{data.subtitle}</div>}
            <h3 className="font-display text-xl font-semibold text-[#f5efe2]">{data.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1d202b] text-[#a8a29e] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Custom Visual Clues for crisp readability on phone & PC */}
        {data.visualType === 'books' && (
          <div className="mb-4 p-4 bg-[#0d0f15] border border-white/10 rounded-xl flex items-center justify-around">
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex gap-1">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="w-4 h-12 rounded-sm bg-[#9b2c2c] border border-white/15" />
                ))}
              </div>
              <span className="font-mono-tabular text-xs text-[#f3efe6]">3 Qizil</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="w-3.5 h-12 rounded-sm bg-[#226846] border border-white/15" />
                ))}
              </div>
              <span className="font-mono-tabular text-xs text-[#f3efe6]">5 Yashil</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-5 h-12 rounded-sm bg-[#d9a944] border border-white/25" />
              <span className="font-mono-tabular text-xs text-[#f3efe6]">1 Oltin</span>
            </div>
          </div>
        )}

        {data.visualType === 'clock' && (
          <div className="mb-4 p-4 bg-[#0d0f15] border border-white/10 rounded-xl flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="w-32 h-32">
              <circle cx="70" cy="70" r="62" fill="#f2ead7" stroke="#c99c4a" strokeWidth="4" />
              <circle cx="110" cy="48" r="12" fill="#9b2c2c" />
              <text x="110" y="52" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold">2</text>
              <circle cx="24" cy="70" r="12" fill="#9b2c2c" />
              <text x="24" y="74" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold">9</text>
              <line x1="70" y1="70" x2="96" y2="55" stroke="#201812" strokeWidth="4" strokeLinecap="round" />
              <line x1="70" y1="70" x2="36" y2="70" stroke="#201812" strokeWidth="3" strokeLinecap="round" />
              <circle cx="70" cy="70" r="4" fill="#201812" />
            </svg>
          </div>
        )}

        {data.visualType === 'blueprint' && (
          <div className="mb-4 p-4 bg-[#142636] border border-sky-300/25 rounded-xl text-center">
            <div className="text-xs text-sky-200/80 mb-1">MEXANIZM CHIZMASI</div>
            <div className="font-mono-tabular text-2xl font-bold tracking-widest text-[#f5d28b]">
              MODEL 1894
            </div>
          </div>
        )}

        {data.visualType === 'runes' && (
          <div className="mb-4 p-4 bg-[#170f1a] border border-[#d9a962]/40 rounded-xl flex items-center justify-around">
            {['6', '2', '8', '4'].map((num, idx) => (
              <div key={idx} className="w-11 h-12 flex items-center justify-center rounded-lg bg-[#28192c] border border-[#d9a962]/60 font-display text-xl font-bold text-[#f6d696]">
                {num}
              </div>
            ))}
          </div>
        )}

        <p className="text-sm text-[#d6cfc2] whitespace-pre-line leading-relaxed mb-5">{data.body}</p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 text-sm font-semibold bg-[#d9a962] text-[#111216] rounded-xl hover:bg-[#e5b977] transition-colors min-h-[44px]"
        >
          Tushunarli
        </button>
      </div>
    </div>
  );
};

/* ─── HINT MODAL ─── */
interface HintModalProps {
  hints: string[];
  onClose: () => void;
}

export const HintModal: React.FC<HintModalProps> = ({ hints, onClose }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
    <div className="w-full max-w-md bg-[#141720] border border-[#d9a962]/30 rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-[#d9a962]" />
          <h3 className="font-display text-lg font-semibold text-[#f5efe2]">Keyingi qadam uchun maslahat</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1d202b] text-[#a8a29e] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-2.5 mb-5">
        {hints.map((h, i) => (
          <div key={i} className="p-3.5 bg-[#0e1017] border border-white/10 rounded-xl text-sm text-[#e0d9cc] leading-relaxed">
            {h}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 px-4 text-sm font-semibold bg-[#d9a962] text-[#111216] rounded-xl hover:bg-[#e5b977] transition-colors min-h-[44px]"
      >
        O'yinni davom ettirish
      </button>
    </div>
  </div>
);

/* ─── ROOM COMPLETE / FINAL VICTORY MODAL ─── */
interface CompleteModalProps {
  isFinalVictory: boolean;
  roomId: RoomId;
  elapsedSeconds: number;
  hintsUsed: number;
  onNextRoom: () => void;
  onReplayRoom: () => void;
  onMainMenu: () => void;
}

export const CompleteModal: React.FC<CompleteModalProps> = ({
  isFinalVictory,
  roomId,
  elapsedSeconds,
  hintsUsed,
  onNextRoom,
  onReplayRoom,
  onMainMenu,
}) => {
  const m = Math.floor(elapsedSeconds / 60);
  const s = elapsedSeconds % 60;
  const formatted = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-[#141720] border border-[#d9a962]/45 rounded-2xl p-6 sm:p-7 text-center shadow-2xl">
        <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-display text-2xl font-bold text-[#f5efe2] mb-1.5">
          {isFinalVictory ? 'TABRIKLAYMIZ — OZODLIK!' : `${roomId}-XONA YAKUNLANDI!`}
        </h3>
        <p className="text-sm text-[#b8b0a2] mb-5">
          {isFinalVictory
            ? "Siz barcha uchta sirli xonaning jumboqlarini yechib, Xazina xonasidan muvaffaqiyatli chiqdingiz."
            : "Ajoyib natija! Eshik qulfi ochildi va keyingi sirli xonaga yo'l tayyor."}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="p-3 bg-[#0d0f15] border border-white/10 rounded-xl">
            <div className="text-xs text-[#8c857b] mb-1">Sarflangan vaqt</div>
            <div className="font-mono-tabular text-xl font-bold text-[#d9a962]">{formatted}</div>
          </div>
          <div className="p-3 bg-[#0d0f15] border border-white/10 rounded-xl">
            <div className="text-xs text-[#8c857b] mb-1">Maslahatlar</div>
            <div className="font-mono-tabular text-xl font-bold text-[#f3efe6]">{hintsUsed} ta</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {!isFinalVictory && (
            <button
              type="button"
              onClick={onNextRoom}
              className="w-full py-3 px-4 text-sm font-semibold bg-[#d9a962] text-[#111216] rounded-xl hover:bg-[#e5b977] transition-colors min-h-[44px]"
            >
              Keyingi xonaga o'tish ({roomId + 1}-xona)
            </button>
          )}
          <button
            type="button"
            onClick={onReplayRoom}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#1d202b] text-[#f3efe6] border border-white/10 rounded-xl hover:border-[#d9a962]/50 transition-colors flex items-center justify-center gap-2 min-h-[42px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isFinalVictory ? "1-xonadan qayta o'ynash" : 'Xonani qayta boshlash'}</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-2.5 px-4 text-sm font-medium bg-transparent text-[#a8a29e] hover:text-[#f3efe6] transition-colors min-h-[40px]"
          >
            Bosh menyuga qaytish
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── ACHIEVEMENTS MODAL ─── */
export const AchievementsModal: React.FC<{ achievements: Achievement[]; onClose: () => void }> = ({
  achievements,
  onClose,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
    <div className="w-full max-w-lg bg-[#141720] border border-white/15 rounded-2xl p-6 shadow-2xl max-h-[85vh] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#d9a962]" />
          <h3 className="font-display text-lg font-semibold text-[#f5efe2]">Yutuqlar</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1d202b] text-[#a8a29e] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-2.5 overflow-y-auto custom-scroll pr-1 mb-4">
        {achievements.map((a) => (
          <div
            key={a.id}
            className={`p-3.5 rounded-xl border flex items-start gap-3 ${
              a.unlocked
                ? 'bg-[#1a1d26] border-[#d9a962]/45'
                : 'bg-[#0e1017] border-white/8 opacity-70'
            }`}
          >
            <Award className={`w-5 h-5 shrink-0 mt-0.5 ${a.unlocked ? 'text-[#d9a962]' : 'text-[#5c5852]'}`} />
            <div>
              <div className="text-sm font-semibold text-[#f5efe2] flex items-center gap-2">
                <span>{a.title}</span>
                {a.unlocked && <span className="text-xs font-normal text-emerald-400">· Ochildi</span>}
              </div>
              <p className="text-xs text-[#a8a29e] mt-0.5">{a.description}</p>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 px-4 text-sm font-semibold bg-[#d9a962] text-[#111216] rounded-xl hover:bg-[#e5b977] transition-colors min-h-[44px]"
      >
        Yopish
      </button>
    </div>
  </div>
);

/* ─── CONTROLS GUIDE MODAL ─── */
export const ControlsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
    <div className="w-full max-w-md bg-[#141720] border border-white/15 rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-lg font-semibold text-[#f5efe2]">Boshqaruv qo'llanmasi</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1d202b] text-[#a8a29e] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-3 text-xs sm:text-sm text-[#d6cfc2] mb-5">
        <div className="p-3.5 bg-[#0e1017] border border-white/10 rounded-xl flex items-start gap-3">
          <Mouse className="w-5 h-5 text-[#d9a962] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[#f5efe2] mb-0.5">Sichqoncha (Kompyuter)</div>
            Chap tugmani bosib surish — atrofga qarash. G'ildirak — yaqinlashtirish. Buyumlarni bosish — olish yoki tekshirish.
          </div>
        </div>
        <div className="p-3.5 bg-[#0e1017] border border-white/10 rounded-xl flex items-start gap-3">
          <Keyboard className="w-5 h-5 text-[#d9a962] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[#f5efe2] mb-0.5">Klaviatura</div>
            W A S D yoki strelkalar — xona ichida yurish. Pastki paneldagi kamera tugmalari bilan burchaklarga tez o'tish mumkin.
          </div>
        </div>
        <div className="p-3.5 bg-[#0e1017] border border-white/10 rounded-xl flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-[#d9a962] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[#f5efe2] mb-0.5">Sensorli ekran (Telefon)</div>
            Bir barmoq bilan surish — qarash, ikki barmoq — yaqinlashtirish, buyumga tegish — o'zaro aloqa, "Yurish tugmalari" — harakatlanish.
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 px-4 text-sm font-semibold bg-[#d9a962] text-[#111216] rounded-xl hover:bg-[#e5b977] transition-colors min-h-[44px]"
      >
        Tushunarli
      </button>
    </div>
  </div>
);
