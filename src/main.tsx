import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "7.css/dist/7.scoped.css";
import "./styles/geist.css";
import "./styles/theme.css";
import "./styles/ps2-theme.css";
import "./styles/aero-theme.css";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
