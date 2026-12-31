import { useRef } from "react";
import type { Engine } from "../game/engine";
import { BoltIcon, BootIcon } from "./icons";

const STICK_RANGE = 56;

export default function TouchControls({ eng }: { eng: Engine }) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });

  const showStick = (x: number, y: number) => {
    if (baseRef.current && zoneRef.current) {
      const r = zoneRef.current.getBoundingClientRect();
      baseRef.current.style.left = `${x - r.left}px`;
      baseRef.current.style.top = `${y - r.top}px`;
      baseRef.current.style.opacity = "1";
      knobRef.current!.style.left = `${x - r.left}px`;
      knobRef.current!.style.top = `${y - r.top}px`;
      knobRef.current!.style.opacity = "1";
      knobRef.current!.style.marginLeft = "0px";
      knobRef.current!.style.marginTop = "0px";
    }
  };

  const hideStick = () => {
    if (baseRef.current) baseRef.current.style.opacity = "0";
    if (knobRef.current) knobRef.current.style.opacity = "0";
    eng.setTouchMove(0, 0);
    activeId.current = null;
  };

  const moveStick = (x: number, y: number) => {
    let dx = x - origin.current.x;
    let dy = y - origin.current.y;
    const len = Math.hypot(dx, dy);
    if (len > STICK_RANGE) {
      dx = (dx / len) * STICK_RANGE;
      dy = (dy / len) * STICK_RANGE;
    }
    if (knobRef.current) {
      knobRef.current.style.marginLeft = `${dx}px`;
      knobRef.current.style.marginTop = `${dy}px`;
    }
    const nx = dx / STICK_RANGE;
    const ny = dy / STICK_RANGE;
    const dead = 0.14;
    const m = Math.hypot(nx, ny);
    eng.setTouchMove(m < dead ? 0 : nx, m < dead ? 0 : ny);
  };

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none">
      {/* joystick zone (left half) */}
      <div
        ref={zoneRef}
        className="absolute left-0 bottom-0 w-[52%] h-[72%] pointer-events-auto"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          if (activeId.current !== null) return;
          activeId.current = e.pointerId;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          origin.current = { x: e.clientX, y: e.clientY };
          showStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activeId.current !== e.pointerId) return;
          moveStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activeId.current !== e.pointerId) return;
          hideStick();
        }}
        onPointerCancel={(e) => {
          if (activeId.current !== e.pointerId) return;
          hideStick();
        }}
      >
        <div ref={baseRef} className="joy-base" style={{ opacity: 0 }} />
        <div
          ref={knobRef}
          className="joy-knob transition-opacity duration-150"
          style={{ opacity: 0 }}
        />
      </div>

      {/* action buttons (right) */}
      <div className="absolute right-5 bottom-7 flex items-end gap-4 pointer-events-auto">
        <button
          className="tbtn tbtn-sprint"
          style={{ touchAction: "none" }}
          aria-label="Sprint"
          onPointerDown={(e) => {
            (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
            eng.setSprint(true);
          }}
          onPointerUp={() => eng.setSprint(false)}
          onPointerCancel={() => eng.setSprint(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <BoltIcon size={26} />
          <span className="text-[11px]">RUN</span>
        </button>
        <button
          className="tbtn tbtn-kick"
          style={{ touchAction: "none" }}
          aria-label="Kick"
          onPointerDown={(e) => {
            (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
            eng.pressKick();
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <BootIcon size={32} />
          <span className="text-[13px]">KICK</span>
        </button>
      </div>
    </div>
  );
}
