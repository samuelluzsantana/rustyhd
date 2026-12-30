import React from "react";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export const GeistSwitch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className="geist-switch"
      data-checked={checked ? "true" : "false"}
      onClick={() => onChange(!checked)}
    >
      <span className="geist-switch-thumb" />
    </button>
  );
};

interface KbdProps {
  keys: string[];
}

export const GeistKbd: React.FC<KbdProps> = ({ keys }) => {
  return (
    <span className="geist-kbd-group">
      {keys.map((k, idx) => (
        <kbd key={`${k}-${idx}`} className="geist-kbd">
          {k}
        </kbd>
      ))}
    </span>
  );
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: "subtle" | "accent" | "mono" | "amber";
}

export const GeistBadge: React.FC<BadgeProps> = ({
  children,
  variant = "subtle",
}) => {
  return <span className={`geist-badge ${variant}`}>{children}</span>;
};
