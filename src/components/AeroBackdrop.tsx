import React from "react";

interface Props {
  enabled?: boolean;
}

export const AeroBackdrop: React.FC<Props> = ({ enabled = true }) => {
  return (
    <div
      className={`aero-backdrop ${enabled ? "animated" : "static"}`}
      aria-hidden="true"
    >
      <div className="aero-horizon-glow" />
      <div className="aero-glass-streaks" />
      {enabled && (
        <>
          <div className="aero-aurora-wave wave-1" />
          <div className="aero-aurora-wave wave-2" />
          <div className="aero-sunflare" />

          <div
            className="aero-bokeh-orb"
            style={{ width: 200, height: 200, top: "4%", left: "6%", animationDelay: "0s" }}
          />
          <div
            className="aero-bokeh-orb"
            style={{ width: 260, height: 260, bottom: "6%", right: "8%", animationDelay: "2.4s" }}
          />
          <div
            className="aero-bokeh-orb"
            style={{ width: 150, height: 150, top: "36%", right: "4%", animationDelay: "4.2s" }}
          />

          <div
            className="aero-bubble"
            style={{ width: 104, height: 104, top: "9%", right: "7%", animationDuration: "10s" }}
          />
          <div
            className="aero-bubble"
            style={{ width: 68, height: 68, bottom: "14%", left: "4%", animationDuration: "12s", animationDelay: "1.2s" }}
          />
          <div
            className="aero-bubble"
            style={{ width: 44, height: 44, top: "22%", left: "14%", animationDuration: "8.6s", animationDelay: "2s" }}
          />
          <div
            className="aero-bubble"
            style={{ width: 126, height: 126, bottom: "5%", right: "22%", animationDuration: "14s", animationDelay: "0.6s" }}
          />
          <div
            className="aero-bubble"
            style={{ width: 38, height: 38, top: "60%", left: "2.5%", animationDuration: "8s", animationDelay: "3s" }}
          />
          <div
            className="aero-bubble"
            style={{ width: 52, height: 52, top: "46%", right: "32%", animationDuration: "11.5s", animationDelay: "1.7s" }}
          />
        </>
      )}
    </div>
  );
};
