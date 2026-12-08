import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { ArrowLeft } from 'lucide-react';

function useGamepadNavigation({
  enabled,
  onAction,
  enableKeyboardArrows = false
}) {
  const onActionRef = reactExports.useRef(onAction);
  onActionRef.current = onAction;
  const [controllerInfo, setControllerInfo] = reactExports.useState({
    connected: false,
    name: "",
    buttonCount: 0,
    lastAction: null
  });
  reactExports.useEffect(() => {
    var _a;
    if (!enabled) return;
    const handleConnect = (e) => {
      setControllerInfo({
        connected: true,
        name: e.gamepad.id || "Bluetooth / Handheld Gamepad",
        buttonCount: e.gamepad.buttons.length,
        lastAction: null
      });
    };
    const handleDisconnect = () => {
      var _a2;
      const active = (_a2 = navigator.getGamepads) == null ? void 0 : _a2.call(navigator).find((gp) => gp && gp.connected);
      if (active) {
        setControllerInfo({
          connected: true,
          name: active.id || "Gamepad",
          buttonCount: active.buttons.length,
          lastAction: null
        });
      } else {
        setControllerInfo({ connected: false, name: "", buttonCount: 0, lastAction: null });
      }
    };
    window.addEventListener("gamepadconnected", handleConnect);
    window.addEventListener("gamepaddisconnected", handleDisconnect);
    const existing = (_a = navigator.getGamepads) == null ? void 0 : _a.call(navigator).find((gp) => gp && gp.connected);
    if (existing) {
      setControllerInfo({
        connected: true,
        name: existing.id || "Bluetooth / Handheld Gamepad",
        buttonCount: existing.buttons.length,
        lastAction: null
      });
    }
    let rafId = 0;
    const lastFiredAt = {};
    const prevButtons = {};
    const emit = (action, cooldownMs = 185) => {
      const now = performance.now();
      if (now - (lastFiredAt[action] || 0) < cooldownMs) return;
      lastFiredAt[action] = now;
      setControllerInfo((prev) => ({ ...prev, lastAction: action }));
      onActionRef.current(action);
    };
    const poll = () => {
      var _a2, _b, _c, _d;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads.find((gp) => gp && gp.connected);
      if (pad) {
        const b = pad.buttons;
        const axisX = pad.axes[0] ?? 0;
        const axisY = pad.axes[1] ?? 0;
        if (((_a2 = b[12]) == null ? void 0 : _a2.pressed) || axisY < -0.55) emit("up", 190);
        else if (((_b = b[13]) == null ? void 0 : _b.pressed) || axisY > 0.55) emit("down", 190);
        if (((_c = b[14]) == null ? void 0 : _c.pressed) || axisX < -0.55) emit("left", 190);
        else if (((_d = b[15]) == null ? void 0 : _d.pressed) || axisX > 0.55) emit("right", 190);
        const edgeButton = (idx, action) => {
          var _a3;
          const isDown = Boolean((_a3 = b[idx]) == null ? void 0 : _a3.pressed);
          if (isDown && !prevButtons[idx]) {
            emit(action, 220);
          }
          prevButtons[idx] = isDown;
        };
        edgeButton(0, "confirm");
        edgeButton(1, "back");
        edgeButton(2, "actionX");
        edgeButton(3, "actionY");
        edgeButton(4, "prevSection");
        edgeButton(5, "nextSection");
      }
      rafId = requestAnimationFrame(poll);
    };
    rafId = requestAnimationFrame(poll);
    const handleKeyDown = (e) => {
      var _a2;
      if (!enableKeyboardArrows) return;
      const tag = (_a2 = e.target) == null ? void 0 : _a2.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        emit("left", 120);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        emit("right", 120);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        emit("up", 120);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        emit("down", 120);
      } else if (e.key === "Enter") {
        emit("confirm", 200);
      } else if (e.key === "Escape" || e.key === "Backspace") {
        emit("back", 200);
      } else if (e.key === "[") {
        emit("prevSection", 180);
      } else if (e.key === "]") {
        emit("nextSection", 180);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("gamepadconnected", handleConnect);
      window.removeEventListener("gamepaddisconnected", handleDisconnect);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, enableKeyboardArrows]);
  return controllerInfo;
}

export { useGamepadNavigation };
