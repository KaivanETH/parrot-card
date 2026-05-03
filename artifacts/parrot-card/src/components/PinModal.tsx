import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, ShieldCheck } from "lucide-react";

export type PinModalMode = "create" | "verify";

interface PinModalProps {
  mode: PinModalMode;
  handle: string;
  loading?: boolean;
  error?: string;
  onSuccess: (pin: string) => void;
  onSkip?: () => void;
  onCancel?: () => void;
}

export function PinModal({
  mode, handle, loading = false, error, onSuccess, onSkip, onCancel,
}: PinModalProps) {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [confirmDigits, setConfirmDigits] = useState(["", "", "", ""]);
  const [step, setStep] = useState<"enter" | "confirm">("enter");
  const [mismatch, setMismatch] = useState(false);
  const [shake, setShake] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const confirmRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isConfirm = mode === "create" && step === "confirm";
  const curDigits = isConfirm ? confirmDigits : digits;
  const setCurDigits = isConfirm ? setConfirmDigits : setDigits;
  const curRefs = isConfirm ? confirmRefs : inputRefs;

  useEffect(() => {
    setTimeout(() => curRefs.current[0]?.focus(), 80);
  }, [step]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleDigit = (i: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const v = value.slice(-1);
    const next = [...curDigits];
    next[i] = v;
    setCurDigits(next);
    if (v && i < 3) curRefs.current[i + 1]?.focus();

    if (next.every((d) => d !== "")) {
      const pin = digits.join("");
      const cpin = isConfirm ? next.join("") : next.join("");

      if (mode === "create" && step === "enter") {
        setStep("confirm");
        setConfirmDigits(["", "", "", ""]);
        setMismatch(false);
        return;
      }
      if (mode === "create" && step === "confirm") {
        if (pin !== cpin) {
          setMismatch(true);
          triggerShake();
          setTimeout(() => {
            setConfirmDigits(["", "", "", ""]);
            setMismatch(false);
            confirmRefs.current[0]?.focus();
          }, 600);
          return;
        }
        onSuccess(pin);
        return;
      }
      onSuccess(cpin);
    }
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !curDigits[i] && i > 0) {
      const next = [...curDigits];
      next[i - 1] = "";
      setCurDigits(next);
      curRefs.current[i - 1]?.focus();
    }
  };

  const stepTitle = () => {
    if (mode === "verify") return "VERIFY YOUR PIN";
    if (step === "confirm") return "CONFIRM YOUR PIN";
    return "SECURE YOUR HANDLE";
  };
  const stepSub = () => {
    if (mode === "verify") return `Enter your PIN for ${handle}`;
    if (step === "confirm") return "Re-enter the PIN to confirm";
    return `Create a 4-digit PIN for ${handle}`;
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(10px)" }}
    >
      <motion.div
        initial={{ scale: 0.82, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.82, opacity: 0, y: 20 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="w-full max-w-xs rounded-2xl border flex flex-col items-center gap-5 p-7"
        style={{
          background: "linear-gradient(135deg, rgba(55,10,90,0.97) 0%, rgba(10,5,25,0.99) 100%)",
          borderColor: "rgba(168,85,247,0.55)",
          boxShadow: "0 0 60px rgba(168,85,247,0.25), 0 0 0 1px rgba(168,85,247,0.15)",
        }}
      >
        {/* Icon */}
        <motion.div
          animate={{ rotate: [0, -8, 8, 0] }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="w-14 h-14 rounded-full border-2 flex items-center justify-center"
          style={{ borderColor: "rgba(168,85,247,0.6)", background: "rgba(168,85,247,0.12)" }}
        >
          {mode === "verify"
            ? <ShieldCheck size={26} className="text-violet-400" />
            : <Lock size={26} className="text-violet-400" />
          }
        </motion.div>

        {/* Title */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="text-center"
          >
            <h2 className="font-game text-base tracking-widest text-white">{stepTitle()}</h2>
            <p className="text-zinc-400 text-[11px] mt-1">{stepSub()}</p>
          </motion.div>
        </AnimatePresence>

        {/* PIN input boxes */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: step === "confirm" ? 24 : -24 }}
            animate={shake ? { x: [-10, 10, -8, 8, -5, 5, 0], opacity: 1 } : { x: 0, opacity: 1 }}
            exit={{ opacity: 0, x: step === "confirm" ? -24 : 24 }}
            transition={shake ? { duration: 0.45 } : { type: "spring", stiffness: 300 }}
            className="flex gap-3"
          >
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="relative w-[52px] h-[60px]">
                <input
                  ref={(el) => { curRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={curDigits[i]}
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  disabled={loading}
                  className="absolute inset-0 w-full h-full rounded-xl border-2 text-center text-lg font-black focus:outline-none transition-all duration-150"
                  style={{
                    color: "transparent",
                    caretColor: "transparent",
                    background: curDigits[i] ? "rgba(168,85,247,0.15)" : "rgba(30,10,60,0.6)",
                    borderColor: (error || mismatch)
                      ? "rgba(239,68,68,0.9)"
                      : curDigits[i]
                      ? "rgba(168,85,247,0.9)"
                      : "rgba(100,70,160,0.4)",
                    boxShadow: curDigits[i] ? "0 0 12px rgba(168,85,247,0.4)" : "none",
                  }}
                />
                {/* Filled dot */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  {curDigits[i] ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ background: (error || mismatch) ? "#ef4444" : "#a78bfa" }}
                    />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-zinc-700" />
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>

        {/* Error / mismatch */}
        <AnimatePresence>
          {(error || mismatch) && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-red-400 text-[11px] font-game text-center"
            >
              {mismatch ? "PINs don't match — try again" : error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Loading spinner */}
        {loading && (
          <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
              className="w-4 h-4 rounded-full border-2 border-violet-500 border-t-transparent"
            />
            Verifying…
          </div>
        )}

        {/* Step dots (create mode) */}
        {mode === "create" && (
          <div className="flex gap-2">
            <div className="w-6 h-1.5 rounded-full bg-violet-500" />
            <div
              className="w-6 h-1.5 rounded-full transition-colors duration-300"
              style={{ background: step === "confirm" ? "rgb(139,92,246)" : "rgba(100,70,160,0.35)" }}
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-5 mt-1">
          {onSkip && (
            <button
              onClick={onSkip}
              className="text-zinc-600 hover:text-zinc-400 text-[10px] font-game tracking-wider transition-colors"
            >
              SKIP FOR NOW
            </button>
          )}
          {onCancel && (
            <button
              onClick={onCancel}
              className="text-zinc-600 hover:text-zinc-400 text-[10px] font-game tracking-wider transition-colors"
            >
              CANCEL
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
