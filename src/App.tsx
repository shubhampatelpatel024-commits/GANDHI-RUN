import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio';
import {
  createInitialWorld,
  moveLane,
  returnToSelect,
  setCharacters,
  startNewRun,
  stepWorld,
  triggerJump,
  triggerSlide,
} from './game/engine';
import { renderWorld } from './game/renderer';
import {
  CHARACTER_ROSTER,
  CharacterId,
  GameHudSnapshot,
  GameWorld,
  getCharacterName,
} from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<GameWorld>(createInitialWorld());
  const touchOriginRef = useRef<{ x: number; y: number; handled: boolean } | null>(null);

  const [hud, setHud] = useState<GameHudSnapshot>(() => ({
    status: worldRef.current.status,
    runnerId: worldRef.current.runnerId,
    chaserId: worldRef.current.chaserId,
    score: worldRef.current.score,
    bestScore: worldRef.current.bestScore,
    monsterClose: worldRef.current.monsterClose,
  }));
  const [muted, setMuted] = useState(false);

  const syncHud = useCallback(() => {
    const w = worldRef.current;
    setHud((prev) => {
      if (
        prev.status === w.status &&
        prev.runnerId === w.runnerId &&
        prev.chaserId === w.chaserId &&
        prev.score === w.score &&
        prev.bestScore === w.bestScore &&
        prev.monsterClose === w.monsterClose
      ) {
        return prev;
      }
      return {
        status: w.status,
        runnerId: w.runnerId,
        chaserId: w.chaserId,
        score: w.score,
        bestScore: w.bestScore,
        monsterClose: w.monsterClose,
      };
    });
  }, []);

  const handleSelectRunner = useCallback(
    (runnerId: CharacterId) => {
      setCharacters(worldRef.current, runnerId, worldRef.current.chaserId);
      syncHud();
    },
    [syncHud]
  );

  const handleSelectChaser = useCallback(
    (chaserId: CharacterId) => {
      setCharacters(worldRef.current, worldRef.current.runnerId, chaserId);
      syncHud();
    },
    [syncHud]
  );

  const handleOpenCharacters = useCallback(() => {
    returnToSelect(worldRef.current);
    syncHud();
  }, [syncHud]);

  const handleStart = useCallback(() => {
    startNewRun(worldRef.current);
    syncHud();
  }, [syncHud]);

  const handleRestart = useCallback(() => {
    startNewRun(worldRef.current);
    syncHud();
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Main animation loop & responsive canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = stage.clientWidth;
    let height = stage.clientHeight;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = stage.clientWidth;
      height = stage.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(stage);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      stepWorld(worldRef.current, dt, width, height);
      renderWorld(ctx, worldRef.current, width, height);
      syncHud();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [syncHud]);

  // Keyboard controls for laptop/desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const world = worldRef.current;

      if (
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === ' '
      ) {
        e.preventDefault();
      }

      if (world.status !== 'PLAYING') {
        if (key === 'Enter' || key === ' ') {
          handleStart();
        }
        return;
      }

      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        moveLane(world, -1);
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        moveLane(world, 1);
      } else if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === ' ') {
        triggerJump(world);
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        triggerSlide(world);
      } else if (key === 'r' || key === 'R') {
        handleRestart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRestart, handleStart]);

  // Fast swipe detection anywhere on the playfield for mobile
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (worldRef.current.status !== 'PLAYING') return;
    const touch = e.touches[0];
    if (!touch) return;
    touchOriginRef.current = { x: touch.clientX, y: touch.clientY, handled: false };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const origin = touchOriginRef.current;
    if (!origin || origin.handled || worldRef.current.status !== 'PLAYING') return;
    const touch = e.touches[0];
    if (!touch) return;

    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    const threshold = 24;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    origin.handled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      moveLane(worldRef.current, dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      triggerJump(worldRef.current);
    } else {
      triggerSlide(worldRef.current);
    }
  };

  const handleTouchEnd = () => {
    touchOriginRef.current = null;
  };

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#081a12] text-[#f3f7f2] select-none">
      {/* Compact single-row forest HUD */}
      <header className="shrink-0 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 bg-[#0b2318] border-b border-emerald-950/80 z-20">
        <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-amber-100 whitespace-nowrap shrink-0">
          Gandhi Run
        </h1>

        <div className="flex items-center gap-3 sm:gap-5 text-sm sm:text-base whitespace-nowrap shrink-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-emerald-300/80 text-xs sm:text-sm font-medium">Score</span>
            <span className="font-mono-num text-lg sm:text-xl font-bold text-amber-300">
              {hud.score}
            </span>
          </div>
          <span className="text-emerald-700" aria-hidden="true">
            ·
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-emerald-300/80 text-xs sm:text-sm font-medium">Best</span>
            <span className="font-mono-num text-sm sm:text-base font-semibold text-emerald-100">
              {hud.bestScore}
            </span>
          </div>

          {hud.status === 'PLAYING' && hud.monsterClose && (
            <>
              <span className="hidden sm:inline text-emerald-700" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-red-300">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
                {getCharacterName(hud.chaserId)} Close
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-900/60 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {hud.status === 'IDLE' ? (
            <button
              type="button"
              onClick={handleStart}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0c1d13] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
            >
              Start
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 text-emerald-50 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Playfield */}
      <main
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 w-full overflow-hidden touch-none"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {/* Mobile danger indicator without obscuring play */}
        {hud.status === 'PLAYING' && hud.monsterClose && (
          <div className="sm:hidden pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-md bg-red-950/85 border border-red-500/40 text-red-200 text-xs font-semibold whitespace-nowrap">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
            <span>{getCharacterName(hud.chaserId)} Close</span>
          </div>
        )}

        {/* Mobile Touch Action Buttons (alongside swipe gestures) */}
        {hud.status === 'PLAYING' && (
          <div className="md:hidden pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between z-10">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  moveLane(worldRef.current, -1);
                }}
                className="w-12 h-12 rounded-xl bg-[#0b2318]/75 active:bg-emerald-700/90 border border-emerald-500/30 flex items-center justify-center text-emerald-100"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  moveLane(worldRef.current, 1);
                }}
                className="w-12 h-12 rounded-xl bg-[#0b2318]/75 active:bg-emerald-700/90 border border-emerald-500/30 flex items-center justify-center text-emerald-100"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                aria-label="Slide"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerSlide(worldRef.current);
                }}
                className="w-12 h-12 rounded-xl bg-[#0b2318]/75 active:bg-emerald-700/90 border border-emerald-500/30 flex items-center justify-center text-emerald-100"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerJump(worldRef.current);
                }}
                className="w-12 h-12 rounded-xl bg-[#0b2318]/75 active:bg-amber-600/90 border border-amber-400/40 flex items-center justify-center text-amber-200"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Start & Character Selection Overlay */}
        {hud.status === 'IDLE' && (
          <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-4 bg-[#06140d]/55 backdrop-blur-[2px] z-10">
            <div className="w-full max-w-2xl max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl bg-[#0e291c]/95 border border-emerald-800/70 p-4 sm:p-6 text-center shadow-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-100 tracking-tight">
                Gandhi Run
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-emerald-100/85">
                Pick your runner and chaser, collect gold coins, and dodge obstacles along the forest trail.
              </p>

              {/* Character Selection Grids */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                <div>
                  <div className="text-xs font-semibold text-emerald-200/90 mb-2">
                    Runner: <span className="text-amber-300">{getCharacterName(hud.runnerId)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CHARACTER_ROSTER.map((char) => {
                      const active = hud.runnerId === char.id;
                      return (
                        <button
                          key={`runner-${char.id}`}
                          type="button"
                          onClick={() => handleSelectRunner(char.id)}
                          className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500 text-[#0c1d13] font-semibold'
                              : 'bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-100 border border-emerald-800/60'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/20"
                            style={{ backgroundColor: char.accentHex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{char.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-emerald-200/90 mb-2">
                    Chaser: <span className="text-amber-300">{getCharacterName(hud.chaserId)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CHARACTER_ROSTER.map((char) => {
                      const active = hud.chaserId === char.id;
                      return (
                        <button
                          key={`chaser-${char.id}`}
                          type="button"
                          onClick={() => handleSelectChaser(char.id)}
                          className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500 text-[#0c1d13] font-semibold'
                              : 'bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-100 border border-emerald-800/60'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/20"
                            style={{ backgroundColor: char.accentHex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{char.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-emerald-800/60 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-emerald-200/80">
                <span>Move: ← → or Swipe</span>
                <span aria-hidden="true">·</span>
                <span>Jump: ↑ / Space</span>
                <span aria-hidden="true">·</span>
                <span>Slide: ↓</span>
              </div>

              <div className="mt-4 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleStart}
                  className="min-h-[44px] px-8 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-[#0c1d13] text-base font-bold transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                >
                  Start
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {hud.status === 'GAME_OVER' && (
          <div className="absolute inset-0 flex items-center justify-center p-4 bg-[#08120d]/65 backdrop-blur-[2px] z-10">
            <div className="w-full max-w-md rounded-2xl bg-[#0e291c]/95 border border-emerald-800/80 p-6 sm:p-8 text-center shadow-2xl">
              {hud.runnerId === 'gandhi' && hud.chaserId === 'godse' ? (
                <>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-red-200 tracking-tight">
                    Gandhi Ji Was Shot
                  </h2>
                  <p className="mt-3 font-display italic text-base sm:text-lg text-amber-100/95 leading-snug">
                    &ldquo;Jis rah pe tum chal rahe ho beta, ek din buri tarah phansoge.&rdquo;
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-3 text-xs text-emerald-300/80">
                    <span>Mahatma Gandhi</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => soundEngine.speakGandhiDialogue(0)}
                      className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-medium cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Replay Voice</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-red-200 tracking-tight">
                    Caught by {getCharacterName(hud.chaserId)}
                  </h2>
                  <p className="mt-2 text-sm text-emerald-200/85">
                    {getCharacterName(hud.runnerId)} was caught in the forest chase.
                  </p>
                </>
              )}

              <div className="mt-5 py-4 border-y border-emerald-800/60 flex items-center justify-center gap-8">
                <div>
                  <div className="text-xs text-emerald-300/80">Score</div>
                  <div className="font-mono-num text-3xl font-bold text-amber-300 mt-0.5">
                    {hud.score}
                  </div>
                </div>
                <div className="h-10 w-px bg-emerald-800/60" aria-hidden="true" />
                <div>
                  <div className="text-xs text-emerald-300/80">Best</div>
                  <div className="font-mono-num text-3xl font-bold text-emerald-100 mt-0.5">
                    {hud.bestScore}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenCharacters}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-800/80 hover:bg-emerald-700 text-emerald-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Characters</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="min-h-[44px] px-7 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-[#0c1d13] text-base font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Restart</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
