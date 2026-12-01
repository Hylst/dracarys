import { Canvas, useThree } from '@react-three/fiber';
import { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { Dragon, type DragonAPI } from './components/Dragon';
import { SkyScene } from './components/Scene';
import { CameraRig, type CameraMode, resetMoveState } from './components/CameraRig';
import { FireBreath, FireCone } from './components/FireBreath';
import { dragonVariants, type DragonVariant } from './components/DragonTextures';
import { audioEngine } from './audio/AudioEngine';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';

function PostFX({ reducedMotion }: { reducedMotion: boolean }) {
  const { size } = useThree();
  if (reducedMotion || size.width < 768) return null;
  return (
    <EffectComposer>
      <Bloom luminanceThreshold={0.35} luminanceSmoothing={0.72} intensity={0.85} mipmapBlur />
    </EffectComposer>
  );
}

export default function App() {
  const dragonRef = useRef<DragonAPI>(null);
  const [variant, setVariant] = useState<DragonVariant>('obsidienne');
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbite');
  const [breathing, setBreathing] = useState(false);
  const [fireMeter, setFireMeter] = useState(100);
  const [showHelp, setShowHelp] = useState(true);
  const [audioStarted, setAudioStarted] = useState(false);
  const [masterVol, setMasterVol] = useState(0.55);
  const [musicVol, setMusicVol] = useState(0.28);
  const [sfxVol, setSfxVol] = useState(0.10);
  const [showCredits, setShowCredits] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const lastVolume = useRef(0.55);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => { audioEngine.setMasterVolume(masterVol); }, [masterVol]);
  useEffect(() => { audioEngine.setMusicVolume(musicVol); }, [musicVol]);
  useEffect(() => { audioEngine.setSfxVolume(sfxVol); }, [sfxVol]);

  useEffect(() => {
    if (reducedMotion && cameraMode === 'cine') setCameraMode('orbite');
  }, [reducedMotion, cameraMode]);

  const startAudio = useCallback(async () => {
    await audioEngine.init();
    setAudioStarted(true);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setFireMeter(f => {
        const next = THREE.MathUtils.clamp(f + (breathing ? -4.8 : 2.4), 0, 100);
        return Math.abs(next - f) < 0.1 ? f : next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [breathing]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (fireMeter > 8) setBreathing(true);
      }
      if (e.code === 'KeyR' && !e.repeat) audioEngine.playRoar();
      if (e.code === 'KeyH' && !e.repeat) setImmersive(v => !v);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setBreathing(false);
    };
    const onBlur = () => setBreathing(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', onBlur);
    };
  }, [fireMeter]);

  useEffect(() => {
    if (fireMeter < 3) setBreathing(false);
  }, [fireMeter]);

  const fireColor = useMemo(() => {
    const map: Record<DragonVariant, string> = {
      obsidienne: '#ff9152', embrase: '#ffb14c', givre: '#a6efff', verdoyant: '#99ffb4', aurore: '#ffc87e',
    };
    return map[variant];
  }, [variant]);

  const currentVariantMeta = dragonVariants.find(v => v.id === variant)!;
  const dragonSpec = useMemo(() => ({
    obsidienne: { span: '41 m', bones: '67 os', motion: 'Vol lourd' },
    embrase: { span: '29 m', bones: '54 os', motion: 'Chasse rapide' },
    verdoyant: { span: '24 m', bones: '61 os', motion: 'Drake terrestre' },
    givre: { span: '31 m', bones: '76 os', motion: 'Ondulation' },
    aurore: { span: '46 m', bones: '70 os', motion: 'Vol plané' },
  }[variant]), [variant]);

  // Transition classes
  const uiTransition = 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]';
  const uiHiddenLeft = immersive ? 'opacity-0 pointer-events-none -translate-x-6 scale-[0.97]' : 'opacity-100 pointer-events-auto translate-x-0 scale-100';
  const uiHiddenRight = immersive ? 'opacity-0 pointer-events-none translate-x-6 scale-[0.97]' : 'opacity-100 pointer-events-auto translate-x-0 scale-100';
  const uiHiddenTop = immersive ? 'opacity-0 pointer-events-none -translate-y-5 scale-[0.97]' : 'opacity-100 pointer-events-auto translate-y-0 scale-100';
  const uiHiddenBottom = immersive ? 'opacity-0 pointer-events-none translate-y-5 scale-[0.97]' : 'opacity-100 pointer-events-auto translate-y-0 scale-100';

  return (
    <div
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, Segoe UI, Roboto, sans-serif" }}
      className="relative h-[100dvh] w-full bg-[#f0dbc0] text-zinc-900 overflow-hidden antialiased"
    >
      <Canvas
        shadows
        camera={{ fov: 52, near: 0.12, far: 220 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
        dpr={[1, 1.5]}
        className="!absolute inset-0"
        onPointerDown={(e) => {
          if (cameraMode !== 'libre' && e.button === 0 && fireMeter > 8) {
            setBreathing(true);
            setTimeout(() => setBreathing(false), 650);
          }
        }}
      >
        <SkyScene reducedMotion={reducedMotion} />
        <Dragon ref={dragonRef} variant={variant} breathing={breathing} reducedMotion={reducedMotion} />
        <FireBreath active={breathing} originRef={dragonRef} color={fireColor} />
        <FireCone active={breathing} originRef={dragonRef} />
        <CameraRig mode={cameraMode} targetRef={dragonRef as any} reducedMotion={reducedMotion} onModeChange={(m) => { resetMoveState(); setCameraMode(m); }} />
        <PostFX reducedMotion={reducedMotion} />
      </Canvas>

      {/* ─── Audio Start Overlay ─── */}
      {!audioStarted && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-[#0f0e12]/82 backdrop-blur-md">
          <div className="text-center px-6">
            <div style={{ fontFamily: "'Fraunces', serif" }} className="text-[52px] md:text-[72px] text-amber-100 font-[700] tracking-[-0.02em] leading-[0.95]">
              Valdyr
            </div>
            <div className="mt-3 text-[15px] text-amber-200/80 max-w-[450px] mx-auto leading-relaxed">
              Sanctuaire des Dragons 3D : expérience immersive avec musique ambiante orchestrale procédurale, chœurs éthérés et effets sonores.
            </div>
            <button
              onClick={startAudio}
              className="mt-8 inline-flex items-center gap-3 rounded-[20px] bg-amber-100 text-zinc-900 px-8 py-[16px] text-[16px] font-[700] shadow-[0_12px_40px_rgba(255,200,120,0.28)] hover:bg-white transition cursor-pointer"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              Entrer dans le Sanctuaire
            </button>
            <div className="mt-6 text-[13px] text-amber-100/60 leading-relaxed">
              Créateur : <span className="text-amber-200 font-[700]">Geoffroy Streit (Hylst)</span>, avec IA<br />
              Graphismes générés par IA
            </div>
          </div>
        </div>
      )}

      {/* ─── Immersive Toggle Button (always visible) ─── */}
      <button
        onClick={() => setImmersive(v => !v)}
        aria-label={immersive ? "Afficher l'interface" : 'Activer le mode immersif'}
        title={immersive ? 'Afficher l\'interface (H)' : 'Mode immersif (H)'}
        className={`absolute z-50 min-w-11 min-h-11 rounded-[16px] shadow-lg border transition-all duration-300 flex items-center gap-2 cursor-pointer ${
          immersive
            ? 'top-3 right-3 md:top-5 md:right-5 bg-white/20 backdrop-blur-lg border-white/25 text-white hover:bg-white/30 px-3 py-2 md:px-4 md:py-3'
            : 'top-[16px] right-3 md:top-[30px] md:right-[unset] md:left-1/2 md:-translate-x-1/2 bg-zinc-900 border-zinc-700 text-amber-100 hover:bg-zinc-800 px-3 py-2 md:px-4 md:py-2.5'
        }`}
      >
        {immersive ? (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
            </svg>
            <span className="hidden md:inline text-[13px] font-[600]">Afficher UI</span>
          </>
        ) : (
          <>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>
              <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
              <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
              <line x1="2" y1="2" x2="22" y2="22"/>
            </svg>
            <span className="hidden md:inline text-[12.5px] font-[600]">Mode immersif</span>
            <kbd className="hidden md:inline-block ml-1 px-1.5 py-[1px] rounded bg-white/15 text-[10.5px]">H</kbd>
          </>
        )}
      </button>

      {/* ─── Top Bar ─── */}
      <header className={`pointer-events-none absolute inset-x-0 top-0 z-30 ${uiTransition} ${uiHiddenTop}`}>
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between px-4 md:px-10 pt-[18px] md:pt-[26px]">
          <div className="flex items-center gap-5">
            <div className="h-[40px] w-[40px] md:h-[46px] md:w-[46px] rounded-[15px] bg-[#151315] text-amber-100 flex items-center justify-center shadow-lg shadow-black/20">
              <span style={{ fontFamily: "'Fraunces', serif" }} className="text-[22px] font-[700] tracking-tight">V</span>
            </div>
            <div>
              <div className="hidden md:block text-[11px] tracking-widest text-zinc-700 font-semibold">SANCTUAIRE DES DRAGONS</div>
              <div style={{ fontFamily: "'Fraunces', serif" }} className="text-[24px] md:text-[34px] text-zinc-900 tracking-[-0.018em] leading-[1.03] font-[700]">
                Valdyr
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6 text-[11.7px]">
            <div className="text-zinc-600">v3.1 • Three.js R3F • Bloom PBR</div>
            <button
              onClick={() => setShowHelp(s => !s)}
              className="pointer-events-auto min-h-11 rounded-full border border-zinc-800/15 bg-white/72 backdrop-blur px-3.5 py-1.5 font-[600] text-zinc-800 shadow-sm hover:bg-white transition cursor-pointer"
            >
              {showHelp ? 'Masquer aide' : 'Afficher aide'}
            </button>
          </div>
        </div>
      </header>

      {/* ─── Left Info Card ─── */}
      <div className={`absolute left-3 md:left-10 top-[92px] md:top-[140px] z-20 w-[min(380px,calc(100vw-24px))] ${uiTransition} ${uiHiddenLeft}`}>
        <div className="rounded-[28px] bg-[#fdf7ef]/88 backdrop-blur-xl border border-white/80 shadow-[0_26px_80px_rgba(105,69,35,0.19)] px-4 md:px-[27px] py-4 md:py-[24px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-[700] tracking-widest text-amber-800/80">5 MORPHOLOGIES 3D</div>
              <h1 style={{ fontFamily: "'Fraunces', serif" }} className="mt-1 text-[26px] md:text-[40px] leading-[0.96] tracking-[-0.022em] text-zinc-900 font-[700]">
                {currentVariantMeta.label}<br/>
                <span className="text-zinc-600">à créer</span>
              </h1>
              <div className="mt-2 hidden md:block text-[13.7px] leading-relaxed text-zinc-600">
                Choisis un dragon vraiment différent : structure 3D, proportions, nombre d'os, ailes, queue, cornes, pattes et animation changent selon la morphologie.
              </div>
            </div>
            <div className="hidden md:block text-right pt-1 shrink-0">
              <div className="text-[11px] text-zinc-500 font-[600]">TYPE</div>
              <div className="text-[12.6px] font-[700] text-zinc-800">{currentVariantMeta.desc}</div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-[9px]">
            {dragonVariants.map(v => (
              <button
                key={v.id}
                onClick={() => setVariant(v.id)}
                className={`pointer-events-auto min-h-11 rounded-full px-2.5 md:px-3.5 py-2 text-[11.5px] md:text-[12.6px] font-[600] transition border cursor-pointer ${
                  variant === v.id
                    ? 'bg-zinc-900 text-amber-50 border-zinc-900 shadow'
                    : 'bg-white text-zinc-700 border-zinc-300/90 hover:border-zinc-400 hover:bg-zinc-50'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="mt-5 hidden md:grid grid-cols-3 gap-3 text-[11.8px]">
            {[
              { k: 'Envergure', v: dragonSpec.span },
              { k: 'Squelette', v: dragonSpec.bones },
              { k: 'Style', v: dragonSpec.motion },
            ].map((s) => (
              <div key={s.k} className="rounded-[16px] bg-white/80 border border-amber-900/10 px-3 py-[11px]">
                <div className="text-zinc-500">{s.k}</div>
                <div className="text-[16px] font-[700] text-zinc-900 -tracking-[0.01em]">{s.v}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-4">
            <button
              onMouseDown={() => fireMeter > 6 && setBreathing(true)}
              onMouseUp={() => setBreathing(false)}
              onMouseLeave={() => setBreathing(false)}
              onTouchStart={()=>{ fireMeter > 6 && setBreathing(true);}}
              onTouchEnd={()=>setBreathing(false)}
              className={`pointer-events-auto flex-1 min-h-11 rounded-[15px] px-4 py-2.5 md:py-[13px] font-[700] text-[14.3px] transition shadow-sm cursor-pointer ${
                breathing
                  ? 'bg-[#e85621] text-white shadow-orange-300/40'
                  : 'bg-zinc-900 text-amber-100 hover:bg-zinc-800'
              }`}
            >
              {breathing ? 'Souffle actif…' : 'Souffle de Braise'}
            </button>
            <div className="w-[108px]">
              <div className="text-[10.5px] font-[700] tracking-wide text-zinc-500">FLAMME</div>
              <div className="mt-1 h-[8px] rounded-full bg-zinc-200 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all" style={{ width: `${fireMeter}%` }} />
              </div>
              <div className="mt-1 text-[11px] font-[600] text-zinc-600">{Math.round(fireMeter)}%</div>
            </div>
          </div>

          <div className="mt-3 hidden md:block text-[11.35px] text-zinc-600">
            <kbd className="px-1.5 py-[2px] rounded bg-zinc-900 text-amber-100 text-[11px]">Espace</kbd> feu • <kbd className="px-1.5 py-[2px] rounded bg-zinc-900 text-amber-100 text-[11px]">R</kbd> rugir • <kbd className="px-1.5 py-[2px] rounded bg-zinc-900 text-amber-100 text-[11px]">H</kbd> immersif
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 md:hidden">
            <span className="text-[10px] text-zinc-500">Geoffroy Streit (Hylst), IA, graphismes IA</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (masterVol > 0) {
                    lastVolume.current = masterVol;
                    setMasterVol(0);
                  } else {
                    setMasterVol(lastVolume.current || 0.55);
                  }
                }}
                aria-label={masterVol > 0 ? 'Couper le son' : 'Activer le son'}
                aria-pressed={masterVol > 0}
                className="min-w-11 min-h-11 rounded-full bg-white border border-zinc-300 text-zinc-800 shadow-sm text-[15px]"
              >
                {masterVol > 0 ? '🔊' : '🔇'}
              </button>
              <button
                type="button"
                onClick={() => audioEngine.playRoar()}
                className="min-h-11 px-3 rounded-full bg-amber-700 text-amber-50 text-[11px] font-[700] shadow hover:bg-amber-800 transition"
              >
                Rugir
              </button>
            </div>
          </div>
          {reducedMotion && (
            <div className="mt-2 text-[10px] text-zinc-500">Mouvement réduit actif</div>
          )}
        </div>
      </div>

      {/* ─── Right Control Panel ─── */}
      {showHelp && (
        <aside className={`hidden md:block absolute right-5 md:right-10 top-[118px] md:top-[140px] z-20 w-[min(360px,calc(100vw-40px))] ${uiTransition} ${uiHiddenRight}`}>
          <div className="rounded-[26px] bg-zinc-950/90 text-amber-50 backdrop-blur-xl border border-white/10 shadow-[0_20px_80px_rgba(0,0,0,0.45)] px-5 py-5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-[700] tracking-widest text-amber-300/95">CONTRÔLES DE VUE</div>
              <div className="flex rounded-full bg-white/[0.07] border border-white/10 p-1 text-[11.5px] font-[600]">
                {(['orbite','libre','cine'] as CameraMode[]).map(m => (
                  <button key={m} onClick={()=> { resetMoveState(); setCameraMode(m); }}
                    disabled={reducedMotion && m === 'cine'}
                    title={reducedMotion && m === 'cine' ? 'Désactivé par le réglage mouvement réduit' : undefined}
                    className={`min-h-11 px-3 py-1 rounded-full transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${cameraMode===m ? 'bg-amber-100 text-zinc-900' : 'text-amber-100/80 hover:text-amber-50'}`}
                  >
                    {m === 'orbite' ? 'Orbite' : m === 'libre' ? 'Libre' : 'Cinéma'}
                  </button>
                ))}
              </div>
            </div>

            {cameraMode === 'orbite' ? (
              <div className="mt-3 text-[13.15px] leading-relaxed text-amber-100/90">
                <ul className="space-y-[7px]">
                  <li><b className="text-amber-200">Souris</b> : glisser pour orbiter</li>
                  <li><b className="text-amber-200">Molette</b> : zoomer / dézoomer</li>
                  <li><b className="text-amber-200">Clic droit</b> : panoramique</li>
                  <li><b className="text-amber-200">Clic gauche / Espace</b> : souffle</li>
                  <li><b className="text-amber-200">R</b> : Rugissement</li>
                  <li><b className="text-amber-200">H</b> : Mode immersif</li>
                </ul>
                <div className="mt-[11px] text-[11.5px] text-amber-200/85">Appuie sur <b>F</b> pour passer en vol libre.</div>
              </div>
            ) : cameraMode === 'libre' ? (
              <div className="mt-3 text-[13px] leading-relaxed text-amber-100/90">
                <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                  <div><span className="font-[700] text-amber-200">Z / W</span> Avancer</div>
                  <div><span className="font-[700] text-amber-200">S</span> Reculer</div>
                  <div><span className="font-[700] text-amber-200">Q / A</span> Gauche</div>
                  <div><span className="font-[700] text-amber-200">D</span> Droite</div>
                  <div><span className="font-[700] text-amber-200">E / Espace</span> Monter</div>
                  <div><span className="font-[700] text-amber-200">C / Ctrl</span> Descendre</div>
                  <div className="col-span-2"><span className="font-[700] text-amber-200">Shift</span> Sprint</div>
                  <div className="col-span-2"><span className="font-[700] text-amber-200">Souris</span> Regarder (clic pour verrouiller)</div>
                  <div className="col-span-2"><span className="font-[700] text-amber-200">R</span> Rugissement • <span className="font-[700] text-amber-200">H</span> Immersif</div>
                </div>
                <div className="mt-[10px] text-[11.5px] text-amber-200/85">Touche <b>F</b> pour revenir en Orbite • <b>C</b> pour Cinéma</div>
              </div>
            ) : (
              <div className="mt-3 text-[13px] text-amber-100/90 leading-relaxed">
                Caméra cinématique automatique, parfait pour admirer le texture mapping et l'animation d'ailes.<br/>
                <b>C</b> pour sortir • <b>R</b> rugir • <b>H</b> immersif.
              </div>
            )}
          </div>

          {/* Audio controls */}
          <div className="mt-3 rounded-[20px] bg-[#f8efe2]/92 border border-white/80 px-4 py-3 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="font-[700] text-zinc-900 text-[13px]">🎵 Audio</div>
              <button onClick={()=>setShowCredits(true)} className="min-h-11 min-w-11 inline-flex items-center justify-center text-[11px] text-zinc-500 hover:text-zinc-800 underline cursor-pointer">
                Crédits
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {[
                { label: 'Master', val: masterVol, set: setMasterVol },
                { label: 'Musique', val: musicVol, set: setMusicVol },
                { label: 'SFX', val: sfxVol, set: setSfxVol },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-3">
                  <span className="text-[11.5px] text-zinc-600 w-[52px]">{s.label}</span>
                  <input type="range" aria-label={`Volume ${s.label}`} min="0" max="1" step="0.01" value={s.val} onChange={e=>s.set(parseFloat(e.target.value))}
                    className="flex-1 h-[5px] accent-zinc-900 cursor-pointer" />
                  <span className="text-[11px] text-zinc-500 w-[32px] text-right font-[600]">{Math.round(s.val*100)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-[20px] bg-[#f8efe2]/92 border border-white/80 px-4 py-3 text-[12.4px] text-zinc-700 shadow-lg">
            <div className="font-[700] text-zinc-900">Matériaux PBR + Bloom</div>
            <div className="mt-1 text-zinc-600 leading-relaxed">
              Écailles 2048px canvas, normal map, belly plates, membranes doubles faces. Post-processing bloom, ACES tone mapping, ombres 2048px. Audio orchestral procédural.
            </div>
          </div>
        </aside>
      )}

      {/* ─── Bottom Dock ─── */}
      <div className={`hidden md:block pointer-events-none absolute bottom-0 inset-x-0 z-20 ${uiTransition} ${uiHiddenBottom}`}>
        <div className="mx-auto w-full max-w-[1320px] px-6 md:px-10 pb-7 flex flex-col md:flex-row gap-4 md:items-end md:justify-between">
          <div className="rounded-[22px] bg-zinc-950/88 text-amber-50 px-5 py-4 shadow-[0_18px_64px_rgba(0,0,0,0.42)] border border-white/10 max-w-[700px]">
            <div className="text-[11px] font-[700] tracking-widest text-amber-300">SANCTUAIRE D'OBSIDIANNE</div>
            <div style={{ fontFamily: "'Fraunces', serif" }} className="text-[21px] md:text-[23px] font-[600]">5 dragons à créer, 5 anatomies, 5 animations.</div>
            <div className="text-[12.7px] text-amber-100/80 mt-1">
              Titan cornu, wyverne brasier, drake sylvestre, serpent boréal et dragon-mirage : proportions, os, ailes, queue et mouvement sont distincts.
            </div>
            <div className="text-[11.5px] text-amber-200/60 mt-1.5">
              Créateur : <b className="text-amber-200">Geoffroy Streit (Hylst)</b>, avec IA, graphismes générés par IA
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[11.4px] text-zinc-800 flex-wrap justify-end">
            <div className="rounded-full bg-white/88 border border-zinc-300 px-3 py-[8px] shadow-sm">
              Souris : orbiter • Molette : zoom
            </div>
            <div className="hidden sm:block rounded-full bg-white/88 border border-zinc-300 px-3 py-[8px] shadow-sm">
              F : Vol libre • C : Ciné
            </div>
            <div className="rounded-full bg-zinc-900 text-amber-100 px-3 py-[8px] font-[700] shadow">
              Espace : Feu
            </div>
            <button
              onClick={() => audioEngine.playRoar()}
              className="pointer-events-auto min-h-11 rounded-full bg-amber-700 text-amber-50 px-3 py-[8px] font-[700] shadow hover:bg-amber-800 transition cursor-pointer"
            >
              R : Rugir
            </button>
          </div>
        </div>
      </div>

      {/* ─── Credits Modal ─── */}
      {showCredits && (
        <div className="absolute inset-0 z-[90] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={()=>setShowCredits(false)}>
          <div className="rounded-[28px] bg-[#fdf7ef] px-8 py-7 max-w-[440px] w-[90vw] shadow-[0_24px_80px_rgba(0,0,0,0.35)]" onClick={e=>e.stopPropagation()}>
            <div style={{ fontFamily: "'Fraunces', serif" }} className="text-[28px] font-[700] text-zinc-900">Crédits</div>
            <div className="mt-4 text-[14.5px] text-zinc-700 leading-relaxed space-y-2.5">
              <p className="text-[16px]">
                <b>Créateur :</b> <span className="text-amber-800 font-[700]">Geoffroy Streit (Hylst)</span>, avec IA
              </p>
              <p><b>Graphismes :</b> générés par IA, modèles 3D et textures procédurales.</p>
              <hr className="border-amber-200/50" />
              <p><b>Moteur 3D :</b> Three.js + React Three Fiber</p>
              <p><b>Audio :</b> Web Audio API : musique orchestrale procédurale (drones, pads, chœurs formants, arpèges pentatoniques, percussions taiko, tonnerre), reverb convolution IR</p>
              <p><b>SFX :</b> Souffle de feu multi-couches (bruit modelé + sub + crépitements), battements d'ailes stéréo, rugissement 3 oscillateurs</p>
              <p><b>Textures :</b> Canvas API 2048px procédurales, normal maps</p>
              <p><b>Post-processing :</b> Bloom HDRI, ACES Filmic Tone Mapping</p>
              <p><b>UI :</b> Tailwind CSS, Fraunces + Fragment Mono + Plus Jakarta Sans</p>
            </div>
            <button onClick={()=>setShowCredits(false)} className="mt-6 w-full rounded-[14px] bg-zinc-900 text-amber-100 py-2.5 font-[700] text-[14px] hover:bg-zinc-800 transition cursor-pointer">
              Fermer
            </button>
          </div>
        </div>
      )}

      <style>{`
      html, body, #root { height: 100%; }
      `}</style>
    </div>
  );
}
