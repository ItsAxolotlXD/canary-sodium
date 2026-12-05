import React from "react";

export const Win32Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }
> = ({ primary = false, className = "", children, disabled, style, ...rest }) => (
  <button
    type="button"
    disabled={disabled}
    style={{
      background: disabled
        ? "#e8e8e8"
        : primary
          ? "linear-gradient(180deg, #f3f7fd 0%, #e4ecf7 48%, #d4e0f0 52%, #e9f0fa 100%)"
          : "linear-gradient(180deg, #f5f5f5 0%, #eaeaea 48%, #dcdcdc 52%, #ebebeb 100%)",
      borderColor: disabled ? "#b5b5b5" : primary ? "#3c7fb1" : "#707070",
      boxShadow: disabled ? "none" : "inset 0 1px 0 rgba(255,255,255,0.85)",
      color: disabled ? "#8c8c8c" : "#111111",
      ...style,
    }}
    className={`h-[24px] px-3 rounded-[2px] border text-[11.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-default hover:brightness-[1.03] active:translate-y-[0.5px] whitespace-nowrap shrink-0 ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const Win32GroupBox: React.FC<{
  title: string;
  children: React.ReactNode;
  className?: string;
}> = ({ title, children, className = "" }) => (
  <fieldset
    style={{ borderColor: "#d5d5d5", background: "#f7f7f7" }}
    className={`border rounded-[2px] px-3 pt-1.5 pb-3 ${className}`}
  >
    <legend className="px-1.5 text-[11.5px] text-[#003399] font-normal">{title}</legend>
    {children}
  </fieldset>
);
