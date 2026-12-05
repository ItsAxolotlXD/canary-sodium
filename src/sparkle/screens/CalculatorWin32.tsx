import React, { useCallback, useContext, useEffect, useState } from "react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { showAppToast } from "../utils/toast";

type CalcMode = "standard" | "scientific";
type Operator = "+" | "-" | "*" | "/" | "^" | null;

interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
}

function formatNumberDisplay(val: string, digitGrouping: boolean): string {
  if (!digitGrouping) return val;
  if (val === "Error" || val === "Cannot divide by zero" || val === "Invalid input") return val;
  if (val.includes("e") || val.includes("E")) return val;
  const isNeg = val.startsWith("-");
  const unsigned = isNeg ? val.slice(1) : val;
  const parts = unsigned.split(".");
  const intFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const joined = parts.length > 1 ? `${intFormatted}.${parts[1]}` : intFormatted;
  return isNeg ? `-${joined}` : joined;
}

function cleanFloat(num: number): string {
  if (!Number.isFinite(num)) return "Error";
  const rounded = Number(num.toPrecision(12));
  return String(rounded);
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return Number.NaN;
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

interface CalcButtonProps {
  label: React.ReactNode;
  onClick: () => void;
  variant?: "digit" | "action" | "equals" | "memory" | "sci";
  colSpan?: number;
  rowSpan?: number;
  title?: string;
  disabled?: boolean;
}

const Win32CalcButton: React.FC<CalcButtonProps> = ({
  label,
  onClick,
  variant = "action",
  colSpan = 1,
  rowSpan = 1,
  title,
  disabled = false,
}) => {
  const baseGradient =
    variant === "digit"
      ? "linear-gradient(180deg, #f8fbff 0%, #ebf1f9 48%, #dde6f2 52%, #eef4fb 100%)"
      : variant === "equals"
        ? "linear-gradient(180deg, #f4f8fe 0%, #dde8f7 48%, #c9daf0 52%, #e4eefb 100%)"
        : variant === "memory"
          ? "linear-gradient(180deg, #f0f4fa 0%, #dfe7f2 48%, #d2dceb 52%, #e4ebf5 100%)"
          : "linear-gradient(180deg, #f3f6fb 0%, #e1e8f2 48%, #d4deec 52%, #e7edf6 100%)";

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        gridColumn: colSpan > 1 ? `span ${colSpan} / span ${colSpan}` : undefined,
        gridRow: rowSpan > 1 ? `span ${rowSpan} / span ${rowSpan}` : undefined,
        background: disabled ? "#e9eef5" : baseGradient,
        borderColor: variant === "equals" ? "#7b98bd" : "#8797aa",
        boxShadow: disabled ? "none" : "inset 0 1px 0 rgba(255,255,255,0.88)",
        color: disabled ? "#8c96a4" : "#1b2838",
      }}
      className="h-full min-h-[29px] rounded-[2px] border text-[12px] font-normal flex items-center justify-center cursor-pointer disabled:cursor-default active:translate-y-[0.5px] hover:brightness-[1.03] hover:border-[#d8a228] transition-[filter,border-color] duration-75 focus:outline-none"
    >
      {label}
    </button>
  );
};

export const CalculatorWin32: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
}> = ({ navigate }) => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [mode, setMode] = useState<CalcMode>("standard");
  const [angleUnit, setAngleUnit] = useState<"deg" | "rad">("deg");
  const [digitGrouping, setDigitGrouping] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [openMenu, setOpenMenu] = useState<"view" | "edit" | "help" | null>(null);
  const [showAboutDialog, setShowAboutDialog] = useState(false);

  const [display, setDisplay] = useState("0");
  const [exprLine, setExprLine] = useState("");
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<Operator>(null);
  const [resetOnNextDigit, setResetOnNextDigit] = useState(false);
  const [memoryValue, setMemoryValue] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const isErrorState =
    display === "Error" || display === "Cannot divide by zero" || display === "Invalid input";

  const computePair = useCallback((left: number, right: number, op: Exclude<Operator, null>) => {
    switch (op) {
      case "+":
        return left + right;
      case "-":
        return left - right;
      case "*":
        return left * right;
      case "/":
        return right === 0 ? Number.NaN : left / right;
      case "^":
        return Math.pow(left, right);
    }
  }, []);

  const inputDigit = useCallback(
    (digit: string) => {
      if (isErrorState || resetOnNextDigit) {
        setDisplay(digit);
        setResetOnNextDigit(false);
        return;
      }
      setDisplay((cur) => {
        if (cur === "0") return digit;
        if (cur.length >= 16) return cur;
        return cur + digit;
      });
    },
    [isErrorState, resetOnNextDigit],
  );

  const inputDecimal = useCallback(() => {
    if (isErrorState || resetOnNextDigit) {
      setDisplay("0.");
      setResetOnNextDigit(false);
      return;
    }
    setDisplay((cur) => (cur.includes(".") ? cur : `${cur}.`));
  }, [isErrorState, resetOnNextDigit]);

  const clearAll = useCallback(() => {
    setDisplay("0");
    setExprLine("");
    setPrevValue(null);
    setPendingOp(null);
    setResetOnNextDigit(false);
  }, []);

  const clearEntry = useCallback(() => {
    setDisplay("0");
    setResetOnNextDigit(false);
  }, []);

  const backspace = useCallback(() => {
    if (isErrorState || resetOnNextDigit) return;
    setDisplay((cur) => {
      if (cur.length <= 1 || (cur.length === 2 && cur.startsWith("-"))) return "0";
      return cur.slice(0, -1);
    });
  }, [isErrorState, resetOnNextDigit]);

  const applyBinaryOp = useCallback(
    (nextOp: Exclude<Operator, null>) => {
      if (isErrorState) return;
      const curNum = Number(display);
      if (prevValue !== null && pendingOp && !resetOnNextDigit) {
        if (pendingOp === "/" && curNum === 0) {
          setDisplay("Cannot divide by zero");
          setExprLine("");
          setPrevValue(null);
          setPendingOp(null);
          setResetOnNextDigit(true);
          return;
        }
        const computed = computePair(prevValue, curNum, pendingOp);
        const formatted = cleanFloat(computed);
        setPrevValue(Number(formatted));
        setDisplay(formatted);
        setExprLine(`${formatted} ${nextOp}`);
      } else {
        setPrevValue(curNum);
        setExprLine(`${display} ${nextOp}`);
      }
      setPendingOp(nextOp);
      setResetOnNextDigit(true);
    },
    [computePair, display, isErrorState, pendingOp, prevValue, resetOnNextDigit],
  );

  const evaluateEquals = useCallback(() => {
    if (isErrorState || pendingOp === null || prevValue === null) return;
    const curNum = Number(display);
    if (pendingOp === "/" && curNum === 0) {
      setDisplay("Cannot divide by zero");
      setExprLine("");
      setPrevValue(null);
      setPendingOp(null);
      setResetOnNextDigit(true);
      return;
    }
    const resultNum = computePair(prevValue, curNum, pendingOp);
    const resultStr = cleanFloat(resultNum);
    const fullExpr = `${prevValue} ${pendingOp} ${curNum} =`;
    setHistory((prev) => [
      { id: `c32-${Date.now()}-${Math.random()}`, expression: fullExpr, result: resultStr },
      ...prev.slice(0, 29),
    ]);
    setDisplay(resultStr);
    setExprLine("");
    setPrevValue(null);
    setPendingOp(null);
    setResetOnNextDigit(true);
  }, [computePair, display, isErrorState, pendingOp, prevValue]);

  const applyUnary = useCallback(
    (
      fnName: string,
      calcFn: (val: number) => number,
      customGuard?: (val: number) => string | null,
    ) => {
      if (isErrorState) return;
      const cur = Number(display);
      if (customGuard) {
        const err = customGuard(cur);
        if (err) {
          setDisplay(err);
          setExprLine("");
          setPrevValue(null);
          setPendingOp(null);
          setResetOnNextDigit(true);
          return;
        }
      }
      const next = calcFn(cur);
      if (!Number.isFinite(next) || Number.isNaN(next)) {
        setDisplay("Invalid input");
        setResetOnNextDigit(true);
        return;
      }
      const out = cleanFloat(next);
      setExprLine(`${fnName}(${display})`);
      setDisplay(out);
      setResetOnNextDigit(true);
    },
    [display, isErrorState],
  );

  const applyPercent = useCallback(() => {
    if (isErrorState) return;
    const cur = Number(display);
    const pct = prevValue !== null ? (prevValue * cur) / 100 : cur / 100;
    setDisplay(cleanFloat(pct));
    setResetOnNextDigit(true);
  }, [display, isErrorState, prevValue]);

  const handleCopy = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(display).catch(() => {});
      showAppToast("Copied display value to clipboard", { appName: "Calculator (Win32)" });
    }
  }, [display]);

  const handlePaste = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      const txt = (await navigator.clipboard.readText()).trim().replace(/,/g, "");
      if (txt && !Number.isNaN(Number(txt))) {
        setDisplay(cleanFloat(Number(txt)));
        setResetOnNextDigit(false);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  }, []);

  // Keyboard support inside Calculator (Win32)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.ctrlKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        handleCopy();
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        void handlePaste();
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setShowHistory((v) => !v);
        return;
      }
      if (e.altKey && e.key === "1") {
        e.preventDefault();
        setMode("standard");
        return;
      }
      if (e.altKey && e.key === "2") {
        e.preventDefault();
        setMode("scientific");
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        inputDigit(e.key);
      } else if (e.key === ".") {
        e.preventDefault();
        inputDecimal();
      } else if (e.key === "+" || e.key === "-" || e.key === "*" || e.key === "/") {
        e.preventDefault();
        applyBinaryOp(e.key);
      } else if (e.key === "%") {
        e.preventDefault();
        applyPercent();
      } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        evaluateEquals();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (openMenu) setOpenMenu(null);
        else clearAll();
      } else if (e.key === "Delete") {
        e.preventDefault();
        clearEntry();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    applyBinaryOp,
    applyPercent,
    backspace,
    clearAll,
    clearEntry,
    evaluateEquals,
    handleCopy,
    handlePaste,
    inputDecimal,
    inputDigit,
    openMenu,
  ]);

  const toRadians = (v: number) => (angleUnit === "deg" ? (v * Math.PI) / 180 : v);

  return (
    <div
      onClick={() => openMenu && setOpenMenu(null)}
      style={{
        background: "linear-gradient(180deg, #edf4fc 0%, #d9e4f1 100%)",
        color: "#111111",
      }}
      className={`win32-classic-surface w-full ${
        isInsideWindowFrame ? "h-full" : "h-[calc(100vh-64px)] min-h-[400px]"
      } flex flex-col select-none relative overflow-hidden font-sans`}
    >
      {/* Classic Win32 Menu Bar */}
      <div
        style={{
          background: "linear-gradient(180deg, #f8faff 0%, #e5ecf6 100%)",
          borderBottom: "1px solid #b6c4d8",
        }}
        className="h-[24px] px-1.5 flex items-center justify-between text-[11.5px] shrink-0 relative z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-0.5">
          {/* View Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "view" ? null : "view"))}
              className={`px-2 py-0.5 rounded-[2px] cursor-pointer ${
                openMenu === "view" ? "bg-[#cde2fb] border border-[#7da2ce]" : "hover:bg-[#dce8f8]"
              }`}
            >
              View
            </button>
            {openMenu === "view" && (
              <div
                style={{
                  background: "#f2f2f2",
                  border: "1px solid #979797",
                  boxShadow: "2px 2px 6px rgba(0,0,0,0.22)",
                }}
                className="absolute left-0 top-full mt-0.5 w-48 py-1 z-50 text-[11.5px] text-[#111111]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMode("standard");
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>{mode === "standard" ? "✓ Standard" : "  Standard"}</span>
                  <span className="opacity-60 text-[10px]">Alt+1</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("scientific");
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>{mode === "scientific" ? "✓ Scientific" : "  Scientific"}</span>
                  <span className="opacity-60 text-[10px]">Alt+2</span>
                </button>
                <div className="my-1 border-t border-[#d7d7d7]" />
                <button
                  type="button"
                  onClick={() => {
                    setDigitGrouping((v) => !v);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer"
                >
                  {digitGrouping ? "✓ Digit grouping" : "  Digit grouping"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowHistory((v) => !v);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>{showHistory ? "✓ History" : "  History"}</span>
                  <span className="opacity-60 text-[10px]">Ctrl+H</span>
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "edit" ? null : "edit"))}
              className={`px-2 py-0.5 rounded-[2px] cursor-pointer ${
                openMenu === "edit" ? "bg-[#cde2fb] border border-[#7da2ce]" : "hover:bg-[#dce8f8]"
              }`}
            >
              Edit
            </button>
            {openMenu === "edit" && (
              <div
                style={{
                  background: "#f2f2f2",
                  border: "1px solid #979797",
                  boxShadow: "2px 2px 6px rgba(0,0,0,0.22)",
                }}
                className="absolute left-0 top-full mt-0.5 w-44 py-1 z-50 text-[11.5px] text-[#111111]"
              >
                <button
                  type="button"
                  onClick={() => {
                    handleCopy();
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>Copy</span>
                  <span className="opacity-60 text-[10px]">Ctrl+C</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handlePaste();
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>Paste</span>
                  <span className="opacity-60 text-[10px]">Ctrl+V</span>
                </button>
                <div className="my-1 border-t border-[#d7d7d7]" />
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-5 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer"
                >
                  Clear History
                </button>
              </div>
            )}
          </div>

          {/* Help Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "help" ? null : "help"))}
              className={`px-2 py-0.5 rounded-[2px] cursor-pointer ${
                openMenu === "help" ? "bg-[#cde2fb] border border-[#7da2ce]" : "hover:bg-[#dce8f8]"
              }`}
            >
              Help
            </button>
            {openMenu === "help" && (
              <div
                style={{
                  background: "#f2f2f2",
                  border: "1px solid #979797",
                  boxShadow: "2px 2px 6px rgba(0,0,0,0.22)",
                }}
                className="absolute left-0 top-full mt-0.5 w-56 py-1 z-50 text-[11.5px] text-[#111111]"
              >
                {navigate && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      navigate("/calculator");
                    }}
                    className="w-full text-left px-4 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer"
                  >
                    Open WinUI 3 Calculator
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setShowAboutDialog(true);
                  }}
                  className="w-full text-left px-4 py-1 hover:bg-[#3399ff] hover:text-white cursor-pointer"
                >
                  About Calculator (Win32)
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10.5px] text-[#355070]">
          <span className="px-1.5 py-0.2 rounded-[2px] bg-[#dbe6f5] border border-[#b6c7de]">
            {mode === "standard" ? "Standard" : "Scientific"}
          </span>
          {navigate && (
            <button
              type="button"
              onClick={() => navigate("/calculator")}
              className="text-[#0066cc] hover:underline cursor-pointer"
              title="Open WinUI 3 version of Calculator"
            >
              WinUI 3 ↗
            </button>
          )}
        </div>
      </div>

      {/* Main Calculator Body */}
      <div className="flex-1 flex flex-col p-2.5 gap-2 min-h-0">
        {/* Optional Classic History Tape */}
        {showHistory && (
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #8e9cad",
              boxShadow: "inset 0 1px 2px rgba(0,0,0,0.08)",
            }}
            className="h-[68px] overflow-y-auto px-2 py-1 rounded-[2px] text-[11px] shrink-0"
          >
            {history.length === 0 ? (
              <div className="text-[#6b7280] italic py-1">No calculations in history yet.</div>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDisplay(item.result);
                    setResetOnNextDigit(true);
                  }}
                  className="w-full text-right py-0.5 hover:bg-[#e5f1fb] px-1 rounded-[2px] cursor-pointer flex items-center justify-between"
                >
                  <span className="text-[#5a697d] truncate">{item.expression}</span>
                  <span className="font-semibold tabular-nums ml-2">{item.result}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* Classic Windows 7 Sunken LCD Readout */}
        <div
          style={{
            background: "linear-gradient(180deg, #e5effb 0%, #f5f9ff 38%, #ffffff 100%)",
            border: "1px solid #8e9cad",
            boxShadow: "inset 0 1px 3px rgba(0,0,0,0.08)",
          }}
          className="rounded-[3px] px-2.5 py-2 shrink-0 flex flex-col justify-between min-h-[62px]"
        >
          <div className="flex items-center justify-between text-[11px] text-[#4b5b70] min-h-[16px]">
            <span className="font-semibold text-[10px] tracking-wider">
              {hasMemory ? "M" : ""}
              {mode === "scientific"
                ? hasMemory
                  ? ` · ${angleUnit.toUpperCase()}`
                  : angleUnit.toUpperCase()
                : ""}
            </span>
            <span className="truncate font-mono">{exprLine}</span>
          </div>
          <div
            data-testid="win32-calc-display"
            className={`text-right font-semibold tabular-nums tracking-tight leading-tight overflow-hidden text-ellipsis whitespace-nowrap ${
              display.length > 14 ? "text-[18px]" : "text-[25px]"
            }`}
          >
            {formatNumberDisplay(display, digitGrouping)}
          </div>
        </div>

        {/* Classic Beveled Keypad */}
        <div className="flex-1 flex gap-2 min-h-0">
          {mode === "scientific" && (
            <div className="w-[46%] flex flex-col gap-1.5">
              <div
                style={{ borderColor: "#9fb0c5", background: "#e9f0f9" }}
                className="h-[26px] px-2 rounded-[2px] border flex items-center justify-between text-[11px] shrink-0"
              >
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="win32-angle"
                    checked={angleUnit === "deg"}
                    onChange={() => setAngleUnit("deg")}
                  />
                  <span>Degrees</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="win32-angle"
                    checked={angleUnit === "rad"}
                    onChange={() => setAngleUnit("rad")}
                  />
                  <span>Radians</span>
                </label>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-1">
                <Win32CalcButton
                  label="sin"
                  variant="sci"
                  onClick={() => applyUnary("sin", (v) => Math.sin(toRadians(v)))}
                />
                <Win32CalcButton
                  label="cos"
                  variant="sci"
                  onClick={() => applyUnary("cos", (v) => Math.cos(toRadians(v)))}
                />
                <Win32CalcButton
                  label="tan"
                  variant="sci"
                  onClick={() => applyUnary("tan", (v) => Math.tan(toRadians(v)))}
                />
                <Win32CalcButton
                  label={
                    <span>
                      x<sup>2</sup>
                    </span>
                  }
                  variant="sci"
                  onClick={() => applyUnary("sqr", (v) => v * v)}
                />
                <Win32CalcButton
                  label={
                    <span>
                      x<sup>3</sup>
                    </span>
                  }
                  variant="sci"
                  onClick={() => applyUnary("cube", (v) => v * v * v)}
                />
                <Win32CalcButton
                  label={
                    <span>
                      x<sup>y</sup>
                    </span>
                  }
                  variant="sci"
                  onClick={() => applyBinaryOp("^")}
                />
                <Win32CalcButton
                  label="ln"
                  variant="sci"
                  onClick={() =>
                    applyUnary(
                      "ln",
                      (v) => Math.log(v),
                      (v) => (v <= 0 ? "Invalid input" : null),
                    )
                  }
                />
                <Win32CalcButton
                  label="log"
                  variant="sci"
                  onClick={() =>
                    applyUnary(
                      "log",
                      (v) => Math.log10(v),
                      (v) => (v <= 0 ? "Invalid input" : null),
                    )
                  }
                />
                <Win32CalcButton
                  label={
                    <span>
                      10<sup>x</sup>
                    </span>
                  }
                  variant="sci"
                  onClick={() => applyUnary("pow10", (v) => Math.pow(10, v))}
                />
                <Win32CalcButton
                  label="n!"
                  variant="sci"
                  onClick={() =>
                    applyUnary(
                      "fact",
                      (v) => factorial(v),
                      (v) => (!Number.isInteger(v) || v < 0 ? "Invalid input" : null),
                    )
                  }
                />
                <Win32CalcButton
                  label="π"
                  variant="sci"
                  onClick={() => {
                    setDisplay(cleanFloat(Math.PI));
                    setResetOnNextDigit(true);
                  }}
                />
                <Win32CalcButton
                  label="e"
                  variant="sci"
                  onClick={() => {
                    setDisplay(cleanFloat(Math.E));
                    setResetOnNextDigit(true);
                  }}
                />
              </div>
            </div>
          )}

          {/* Classic Standard 5x6 Matrix */}
          <div className="flex-1 grid grid-cols-5 grid-rows-6 gap-1">
            {/* Row 1: Memory */}
            <Win32CalcButton
              label="MC"
              variant="memory"
              disabled={!hasMemory}
              onClick={() => {
                setMemoryValue(0);
                setHasMemory(false);
              }}
            />
            <Win32CalcButton
              label="MR"
              variant="memory"
              disabled={!hasMemory}
              onClick={() => {
                setDisplay(cleanFloat(memoryValue));
                setResetOnNextDigit(true);
              }}
            />
            <Win32CalcButton
              label="MS"
              variant="memory"
              onClick={() => {
                if (isErrorState) return;
                setMemoryValue(Number(display));
                setHasMemory(true);
                setResetOnNextDigit(true);
              }}
            />
            <Win32CalcButton
              label="M+"
              variant="memory"
              onClick={() => {
                if (isErrorState) return;
                setMemoryValue((m) => m + Number(display));
                setHasMemory(true);
                setResetOnNextDigit(true);
              }}
            />
            <Win32CalcButton
              label="M-"
              variant="memory"
              onClick={() => {
                if (isErrorState) return;
                setMemoryValue((m) => m - Number(display));
                setHasMemory(true);
                setResetOnNextDigit(true);
              }}
            />

            {/* Row 2: Backspace, CE, C, ±, √ */}
            <Win32CalcButton label="←" title="Backspace" onClick={backspace} />
            <Win32CalcButton label="CE" title="Clear Entry (Delete)" onClick={clearEntry} />
            <Win32CalcButton label="C" title="Clear All (Esc)" onClick={clearAll} />
            <Win32CalcButton
              label="±"
              onClick={() => {
                if (isErrorState || display === "0") return;
                setDisplay((d) => (d.startsWith("-") ? d.slice(1) : `-${d}`));
              }}
            />
            <Win32CalcButton
              label="√"
              onClick={() =>
                applyUnary(
                  "sqrt",
                  (v) => Math.sqrt(v),
                  (v) => (v < 0 ? "Invalid input" : null),
                )
              }
            />

            {/* Row 3 */}
            <Win32CalcButton label="7" variant="digit" onClick={() => inputDigit("7")} />
            <Win32CalcButton label="8" variant="digit" onClick={() => inputDigit("8")} />
            <Win32CalcButton label="9" variant="digit" onClick={() => inputDigit("9")} />
            <Win32CalcButton label="/" onClick={() => applyBinaryOp("/")} />
            <Win32CalcButton label="%" onClick={applyPercent} />

            {/* Row 4 */}
            <Win32CalcButton label="4" variant="digit" onClick={() => inputDigit("4")} />
            <Win32CalcButton label="5" variant="digit" onClick={() => inputDigit("5")} />
            <Win32CalcButton label="6" variant="digit" onClick={() => inputDigit("6")} />
            <Win32CalcButton label="*" onClick={() => applyBinaryOp("*")} />
            <Win32CalcButton
              label="1/x"
              onClick={() =>
                applyUnary(
                  "reciproc",
                  (v) => 1 / v,
                  (v) => (v === 0 ? "Cannot divide by zero" : null),
                )
              }
            />

            {/* Row 5 */}
            <Win32CalcButton label="1" variant="digit" onClick={() => inputDigit("1")} />
            <Win32CalcButton label="2" variant="digit" onClick={() => inputDigit("2")} />
            <Win32CalcButton label="3" variant="digit" onClick={() => inputDigit("3")} />
            <Win32CalcButton label="-" onClick={() => applyBinaryOp("-")} />
            <Win32CalcButton label="=" variant="equals" rowSpan={2} onClick={evaluateEquals} />

            {/* Row 6 */}
            <Win32CalcButton
              label="0"
              variant="digit"
              colSpan={2}
              onClick={() => inputDigit("0")}
            />
            <Win32CalcButton label="." variant="digit" onClick={inputDecimal} />
            <Win32CalcButton label="+" onClick={() => applyBinaryOp("+")} />
          </div>
        </div>
      </div>

      {/* Classic Win32 About Calculator Modal */}
      {showAboutDialog && (
        <div
          className="absolute inset-0 z-50 bg-black/20 flex items-center justify-center p-4"
          onClick={() => setShowAboutDialog(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#f0f0f0",
              border: "1px solid #707070",
              boxShadow: "0 8px 24px rgba(0,0,0,0.28)",
            }}
            className="w-full max-w-[300px] rounded-[3px] p-4 space-y-3 text-[12px] text-[#111111]"
          >
            <div className="font-semibold text-[13px] border-b border-[#d0d0d0] pb-1.5">
              About Calculator (Win32)
            </div>
            <p className="leading-relaxed">
              Sodium Calculator Classic (NT 6.1 Win32 Compatibility Edition)
              <br />
              Build vNext
            </p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowAboutDialog(false)}
                style={{
                  background: "linear-gradient(180deg, #f2f2f2 0%, #dcdcdc 100%)",
                  border: "1px solid #3c7fb1",
                }}
                className="px-5 py-1 rounded-[2px] text-[11.5px] cursor-pointer hover:brightness-105"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
