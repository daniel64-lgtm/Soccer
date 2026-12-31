import { useEffect, useRef, useState } from "react";
import { Engine, type Snapshot } from "./game/engine";
import Hud from "./components/Hud";
import TouchControls from "./components/TouchControls";
import {
  ClearScreen,
  DesktopHint,
  GoalFlash,
  OverScreen,
  PauseScreen,
  StartScreen,
} from "./components/Screens";

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const eng = new Engine(canvas, setSnap);
    engineRef.current = eng;
    eng.init();
    return () => {
      eng.destroy();
      engineRef.current = null;
    };
  }, []);

  const eng = engineRef.current;

  return (
    <div className="game-root">
      <canvas ref={canvasRef} className="game-canvas" />
      <div className="vignette" />

      {snap && eng && <Hud snap={snap} eng={eng} />}
      {snap && <GoalFlash snap={snap} />}
      {snap && <DesktopHint snap={snap} />}
      {snap && snap.isTouch && (snap.phase === "playing" || snap.phase === "kickoff") && (
        <div className="rotate-hint absolute top-[74px] inset-x-0 z-10 justify-center pointer-events-none">
          <div className="hud-chip px-3 py-1 text-[10px] tracking-[0.2em] font-semibold text-[#ffc531]">
            ROTATE YOUR PHONE FOR THE FULL STADIUM
          </div>
        </div>
      )}
      {snap && eng && snap.isTouch && snap.phase !== "menu" && snap.phase !== "over" && snap.phase !== "clear" && (
        <TouchControls eng={eng} />
      )}

      {snap && eng && snap.phase === "menu" && (
        <StartScreen snap={snap} onStart={() => eng.startMatch()} />
      )}
      {snap && eng && snap.phase === "paused" && (
        <PauseScreen
          onResume={() => eng.resume()}
          onRestart={() => eng.restart()}
          onMenu={() => eng.toMenu()}
        />
      )}
      {snap && eng && snap.phase === "clear" && (
        <ClearScreen snap={snap} onNext={() => eng.nextLevel()} />
      )}
      {snap && eng && snap.phase === "over" && (
        <OverScreen
          snap={snap}
          onRestart={() => eng.restart()}
          onMenu={() => eng.toMenu()}
        />
      )}
    </div>
  );
}
