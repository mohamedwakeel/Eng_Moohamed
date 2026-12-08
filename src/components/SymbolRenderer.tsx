import React from 'react';
import { sanitizeCustomSvgMarkup } from '../library/customComponents';
import { getComponentPins, getComponentSize, transformLocalOffset } from '../sim/catalog';
import { getPotentialColor } from '../sim/solver';
import {
  CanvasTheme,
  ComponentRuntimeState,
  DrawingStandard,
  LampColor,
  Potential,
  SchematicComponent,
} from '../sim/types';

interface SymbolRendererProps {
  comp: SchematicComponent;
  runtime?: ComponentRuntimeState;
  pinPotentials: Record<string, Potential[]>;
  connectedPins?: Set<string>;
  isSimulating: boolean;
  isSelected: boolean;
  showTerminals: boolean;
  showUnusedTerminals?: boolean;
  diagnosticSeverity?: 'error' | 'warning' | null;
  wireMode: boolean;
  standard: DrawingStandard;
  canvasTheme: CanvasTheme;
  realisticHardware?: boolean;
  activeWireStart: { compId: string; pinId: string } | null;
  onPinClick: (compId: string, pinId: string, e: React.MouseEvent) => void;
  onPinHover?: (info: { compId: string; pinId: string; label: string; x: number; y: number } | null) => void;
  onCompPointerDown: (comp: SchematicComponent, e: React.PointerEvent) => void;
  onCompPointerUp: (comp: SchematicComponent, e: React.PointerEvent) => void;
  onCompClick: (comp: SchematicComponent, e: React.MouseEvent) => void;
}

const LAMP_COLORS: Record<LampColor, { stroke: string; fill: string; glow: string }> = {
  green: { stroke: '#22c55e', fill: 'rgba(34, 197, 94, 0.36)', glow: '#22c55e' },
  red: { stroke: '#ef4444', fill: 'rgba(239, 68, 68, 0.40)', glow: '#ef4444' },
  amber: { stroke: '#f59e0b', fill: 'rgba(245, 158, 11, 0.40)', glow: '#f59e0b' },
  blue: { stroke: '#38bdf8', fill: 'rgba(56, 189, 248, 0.38)', glow: '#38bdf8' },
  white: { stroke: '#e2e8f0', fill: 'rgba(226, 232, 240, 0.30)', glow: '#f8fafc' },
};

function getPinColor(
  pinPotentials: Record<string, Potential[]>,
  compId: string,
  pinId: string,
  fallback: string
): string {
  const pots = pinPotentials[`${compId}:${pinId}`];
  if (!pots || pots.length === 0) return fallback;
  const priority: Potential[] = ['L1', 'L2', 'L3', 'DC24', 'N', 'DC0', 'PE'];
  const p = priority.find((k) => pots.includes(k)) ?? pots[0];
  return getPotentialColor(p);
}

function formatIecTag(tag: string): string {
  const trimmed = (tag || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('-') ? trimmed : `-${trimmed}`;
}

export const SymbolRenderer: React.FC<SymbolRendererProps> = React.memo(({
  comp,
  runtime,
  pinPotentials,
  connectedPins,
  isSimulating,
  isSelected,
  showTerminals,
  showUnusedTerminals = false,
  diagnosticSeverity = null,
  wireMode,
  standard,
  canvasTheme,
  realisticHardware = false,
  activeWireStart,
  onPinClick,
  onPinHover,
  onCompPointerDown,
  onCompPointerUp,
  onCompClick,
}) => {
  const pins = getComponentPins(comp);
  const { width, height } = getComponentSize(comp);
  const isClosed = runtime?.isClosed ?? false;
  const energized = runtime?.energized ?? false;
  const tripped = runtime?.tripped ?? runtime?.breakerTripped ?? false;
  const isLight = canvasTheme === 'light';
  const isAnsi = standard === 'ANSI';

  // Crisp Simurelay-inspired IEC CAD inks (monochrome light-silver on dark charcoal, jet-ink on white paper)
  const ink = comp.customColor || (isLight ? '#111827' : '#e4e7ee');
  const inkSoft = comp.customColor || (isLight ? '#374151' : '#c7cdd8');
  const muted = isLight ? '#64748b' : '#8a92a0';
  const tagColor = isLight ? '#0f766e' : '#82cfa0';
  const pinLabelColor = isLight ? '#15803d' : '#7bc79a';
  const bodyFill = isLight ? '#ffffff' : '#18191d';
  const bodyPanelFill = isLight ? '#f8fafc' : '#1d1f25';
  const pinFallback = comp.customColor || (isLight ? '#1f2937' : '#dce0e8');
  const strokeW = 1.65;

  const rot = comp.rotation ?? 0;
  const symScale = comp.scale && comp.scale > 0 ? comp.scale : 1;
  const sx = (comp.flipX ? -1 : 1) * symScale;
  const sy = (comp.flipY ? -1 : 1) * symScale;
  const bodyTransform =
    rot !== 0 || sx !== 1 || sy !== 1
      ? `rotate(${rot}) scale(${sx}, ${sy})`
      : undefined;

  const isInteractiveInSim =
    isSimulating &&
    ([
      'mcb_3p',
      'mcb_1p',
      'mccb_3p',
      'rccb_4p',
      'fuse_1p',
      'gen_3p',
      'battery_24v',
      'ats_switch',
      'pb_no',
      'pb_nc',
      'estop_nc',
      'selector_2p',
      'selector_3p',
      'overload_3p',
      'overload_nc',
      'overload_no',
      'sensor_inductive',
      'sensor_capacitive',
      'sensor_photo',
      'limit_no',
      'limit_nc',
      'float_switch',
      'pressure_switch',
      'thermostat',
    ].includes(comp.type) ||
      (comp.type === 'generic_symbol' &&
        ['switch_no', 'switch_nc', 'sensor', 'pass'].includes(
          comp.params.genericBehavior ?? 'pass'
        )));

  const pinCol = (pinId: string) =>
    isSimulating ? getPinColor(pinPotentials, comp.id, pinId, pinFallback) : pinFallback;

  // Signature vertical IEC 81346 designation tag rotated -90° on the left of each symbol
  const renderVerticalTag = (x: number, y = 0, overrideColor?: string) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      transform={`rotate(-90 ${x} ${y})`}
      fill={overrideColor || tagColor}
      fontSize={10.5}
      fontWeight={600}
      fontFamily="JetBrains Mono, monospace"
    >
      {formatIecTag(comp.tag)}
    </text>
  );

  const renderSymbolBody = () => {
    switch (comp.type) {
      // ==================== POWER SOURCES (CLEAN CIRCLE + STEM) ====================
      case 'source_l1':
      case 'source_l2':
      case 'source_l3':
      case 'source_n':
      case 'source_pe':
      case 'source_24v':
      case 'source_0v': {
        const potMap: Record<string, { liveColor: string; text: string }> = {
          source_l1: { liveColor: '#ef4444', text: 'L1' },
          source_l2: { liveColor: isLight ? '#ca8a04' : '#eab308', text: 'L2' },
          source_l3: { liveColor: '#3b82f6', text: 'L3' },
          source_n: { liveColor: isLight ? '#0284c7' : '#38bdf8', text: 'N' },
          source_pe: { liveColor: '#22c55e', text: 'PE' },
          source_24v: { liveColor: '#f97316', text: '+24' },
          source_0v: { liveColor: muted, text: '0V' },
        };
        const info = potMap[comp.type];
        const col = isSimulating ? info.liveColor : ink;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={12} x2={0} y2={20} stroke={col} strokeWidth={strokeW} />
            <circle
              cx={0}
              cy={0}
              r={12}
              fill={bodyFill}
              stroke={col}
              strokeWidth={strokeW}
            />
            <text
              x={0}
              y={3.5}
              textAnchor="middle"
              fill={col}
              fontSize={info.text.length > 2 ? 8 : 9.5}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {info.text}
            </text>
          </g>
        );
      }

      // ==================== GROUPED 3-PHASE TERMINALS (L1-L2-L3 / L1-L2-L3-N) ====================
      case 'source_3p':
      case 'source_3pn': {
        const pitch = comp.params?.pinSpacing ?? 40;
        const items: Array<{ id: string; label: string; liveColor: string }> =
          comp.type === 'source_3pn'
            ? [
                { id: 'L1', label: 'L1', liveColor: '#ef4444' },
                { id: 'L2', label: 'L2', liveColor: isLight ? '#ca8a04' : '#eab308' },
                { id: 'L3', label: 'L3', liveColor: '#3b82f6' },
                { id: 'N', label: 'N', liveColor: isLight ? '#0284c7' : '#38bdf8' },
              ]
            : [
                { id: 'L1', label: 'L1', liveColor: '#ef4444' },
                { id: 'L2', label: 'L2', liveColor: isLight ? '#ca8a04' : '#eab308' },
                { id: 'L3', label: 'L3', liveColor: '#3b82f6' },
              ];
        const mid = (items.length - 1) / 2;
        const r = pitch <= 24 ? 8.5 : 10.5;
        const cy = 10;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            {items.map((item, idx) => {
              const px = Math.round((idx - mid) * pitch);
              const col = isSimulating ? item.liveColor : ink;
              return (
                <g key={item.id}>
                  <line x1={px} y1={-20} x2={px} y2={cy - r} stroke={col} strokeWidth={strokeW} />
                  <circle
                    cx={px}
                    cy={cy}
                    r={r}
                    fill={bodyFill}
                    stroke={col}
                    strokeWidth={strokeW}
                  />
                  <text
                    x={px}
                    y={cy + 3.2}
                    textAnchor="middle"
                    fill={col}
                    fontSize={pitch <= 24 ? 7.5 : 8.5}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </g>
        );
      }

      // ==================== SMPS 24V POWER SUPPLY ====================
      case 'smps_24v': {
        if (realisticHardware) {
          const live = energized && isSimulating;
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-20} y1={-40} x2={-20} y2={-30} stroke={pinCol('L')} strokeWidth={strokeW} />
              <line x1={20} y1={-40} x2={20} y2={-30} stroke={pinCol('N')} strokeWidth={strokeW} />
              <line x1={-20} y1={30} x2={-20} y2={40} stroke={pinCol('p24')} strokeWidth={strokeW} />
              <line x1={20} y1={30} x2={20} y2={40} stroke={pinCol('p0')} strokeWidth={strokeW} />
              <rect x={-38} y={-31} width={76} height={62} rx={4} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={1.3} />
              <rect x={-34} y={-24} width={68} height={48} rx={2.5} fill="url(#symBlackPlastic)" stroke="#334155" strokeWidth={0.9} />
              {/* Cooling louver slots */}
              {[-24, -14, -4, 6, 16].map((lx) => (
                <rect key={lx} x={lx} y={-19} width={5} height={11} rx={1} fill="#090d16" />
              ))}
              {/* Top & bottom screw terminal blocks */}
              <circle cx={-20} cy={-27} r={3.6} fill="url(#symBrassPin)" stroke="#0f172a" strokeWidth={0.8} />
              <circle cx={20} cy={-27} r={3.6} fill="url(#symBrassPin)" stroke="#0f172a" strokeWidth={0.8} />
              <circle cx={-20} cy={27} r={3.6} fill="url(#symBrassPin)" stroke="#0f172a" strokeWidth={0.8} />
              <circle cx={20} cy={27} r={3.6} fill="url(#symBrassPin)" stroke="#0f172a" strokeWidth={0.8} />
              {/* Front status LED & label */}
              <circle cx={-22} cy={4} r={3.2} fill={live ? '#22c55e' : '#475569'} />
              <text x={4} y={3} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                24V DC
              </text>
              <text x={4} y={14} textAnchor="middle" fill="#38bdf8" fontSize={6.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                SMPS {comp.params.ratedCurrent ?? 10}A
              </text>
              {renderVerticalTag(-48, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={-40} x2={-20} y2={-22} stroke={pinCol('L')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-22} stroke={pinCol('N')} strokeWidth={strokeW} />
            <line x1={-20} y1={22} x2={-20} y2={40} stroke={pinCol('p24')} strokeWidth={strokeW} />
            <line x1={20} y1={22} x2={20} y2={40} stroke={pinCol('p0')} strokeWidth={strokeW} />
            <rect
              x={-40}
              y={-22}
              width={80}
              height={44}
              fill={bodyFill}
              stroke={energized && isSimulating ? '#f97316' : ink}
              strokeWidth={strokeW}
            />
            <line x1={-40} y1={22} x2={40} y2={-22} stroke={muted} strokeWidth={1.1} />
            <text x={-24} y={-6} fill={inkSoft} fontSize={8.5} fontFamily="JetBrains Mono, monospace">
              AC~
            </text>
            <text
              x={8}
              y={13}
              fill={energized && isSimulating ? '#f97316' : ink}
              fontSize={9.5}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              24V=
            </text>
            {renderVerticalTag(-50, 0)}
          </g>
        );
      }

      // ==================== 3-POLE MCB BREAKER (-Q1) ====================
      case 'mcb_3p': {
        const closed = comp.params.closed !== false && !tripped;
        const poles = [
          { x: -40, top: '1', bot: '2' },
          { x: 0, top: '3', bot: '4' },
          { x: 40, top: '5', bot: '6' },
        ];
        if (realisticHardware) {
          const inA = comp.params.ratedCurrent ?? 32;
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {/* DIN Rail Molded 3-Pole Housing */}
              <rect x={-56} y={-34} width={112} height={68} rx={4} fill="url(#symDinWhite)" stroke={tripped ? '#ef4444' : '#64748b'} strokeWidth={1.4} />
              {poles.map((p) => (
                <g key={p.top}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-32} stroke={pinCol(p.top)} strokeWidth={strokeW} />
                  <line x1={p.x} y1={32} x2={p.x} y2={40} stroke={pinCol(p.bot)} strokeWidth={strokeW} />
                  {/* Module seam */}
                  <rect x={p.x - 16} y={-33} width={32} height={66} fill="none" stroke="#cbd5e1" strokeWidth={0.8} />
                  {/* Top & bottom recessed terminal screw wells */}
                  <rect x={p.x - 7} y={-32} width={14} height={9} rx={1.5} fill="#1e293b" />
                  <circle cx={p.x} cy={-27.5} r={3.2} fill="url(#symMetalSilver)" />
                  <rect x={p.x - 7} y={23} width={14} height={9} rx={1.5} fill="#1e293b" />
                  <circle cx={p.x} cy={27.5} r={3.2} fill="url(#symMetalSilver)" />
                  {/* Mechanical ON/OFF indicator window */}
                  <rect x={p.x - 6} y={-14} width={12} height={5} rx={1} fill={closed ? '#dc2626' : '#16a34a'} />
                </g>
              ))}
              {/* Linked 3P Toggle Handle */}
              <rect x={-48} y={closed ? -6 : 6} width={96} height={10} rx={2.5} fill={tripped ? '#ef4444' : '#0f172a'} stroke="#475569" strokeWidth={1} />
              <rect x={-44} y={closed ? -4.5 : 7.5} width={88} height={3} rx={1} fill="#334155" opacity={0.7} />
              <text x={0} y={closed ? 19 : -15} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                C{inA} · 6kA
              </text>
              {renderVerticalTag(-66, 0, tripped ? '#ef4444' : undefined)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line
              x1={-48}
              y1={0}
              x2={35}
              y2={0}
              stroke={tripped ? '#ef4444' : muted}
              strokeWidth={1.15}
              strokeDasharray="3 3"
            />
            {poles.map((p) => {
              const topC = pinCol(p.top);
              const botC = pinCol(p.bot);
              return (
                <g key={p.top}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-16} stroke={topC} strokeWidth={strokeW} />
                  <line x1={p.x} y1={16} x2={p.x} y2={40} stroke={botC} strokeWidth={strokeW} />
                  {isAnsi ? (
                    closed ? (
                      <path
                        d={`M ${p.x} -16 A 16 16 0 0 1 ${p.x} 16`}
                        fill="none"
                        stroke={topC}
                        strokeWidth={1.9}
                      />
                    ) : (
                      <line x1={p.x} y1={16} x2={p.x - 13} y2={-12} stroke={tripped ? '#ef4444' : ink} strokeWidth={strokeW} />
                    )
                  ) : (
                    <>
                      {/* Crisp IEC breaker X cross at top fixed contact */}
                      <line x1={p.x - 3.5} y1={-19.5} x2={p.x + 3.5} y2={-12.5} stroke={topC} strokeWidth={1.4} />
                      <line x1={p.x + 3.5} y1={-19.5} x2={p.x - 3.5} y2={-12.5} stroke={topC} strokeWidth={1.4} />
                      {closed ? (
                        <line x1={p.x} y1={-16} x2={p.x} y2={16} stroke={topC} strokeWidth={1.9} />
                      ) : (
                        <line x1={p.x} y1={16} x2={p.x - 12} y2={-13} stroke={tripped ? '#ef4444' : ink} strokeWidth={strokeW} />
                      )}
                    </>
                  )}
                </g>
              );
            })}
            {renderVerticalTag(-58, 0, tripped ? '#ef4444' : undefined)}
          </g>
        );
      }

      // ==================== 1-POLE MCB BREAKER (-Q3) ====================
      case 'mcb_1p': {
        const closed = comp.params.closed !== false && !tripped;
        const topC = pinCol('1');
        const botC = pinCol('2');
        if (realisticHardware) {
          const inA = comp.params.ratedCurrent ?? 10;
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-32} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={32} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              <rect x={-19} y={-34} width={38} height={68} rx={3.5} fill="url(#symDinWhite)" stroke={tripped ? '#ef4444' : '#64748b'} strokeWidth={1.3} />
              <rect x={-7} y={-32} width={14} height={9} rx={1.5} fill="#1e293b" />
              <circle cx={0} cy={-27.5} r={3.2} fill="url(#symMetalSilver)" />
              <rect x={-7} y={23} width={14} height={9} rx={1.5} fill="#1e293b" />
              <circle cx={0} cy={27.5} r={3.2} fill="url(#symMetalSilver)" />
              <rect x={-6} y={-14} width={12} height={5} rx={1} fill={closed ? '#dc2626' : '#16a34a'} />
              <rect x={-13} y={closed ? -6 : 6} width={26} height={10} rx={2.5} fill={tripped ? '#ef4444' : '#0f172a'} />
              <text x={0} y={closed ? 19 : -15} textAnchor="middle" fill="#0f172a" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                C{inA}
              </text>
              {renderVerticalTag(-28, 0, tripped ? '#ef4444' : undefined)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              closed ? (
                <path d="M 0 -16 A 16 16 0 0 1 0 16" fill="none" stroke={topC} strokeWidth={1.9} />
              ) : (
                <line x1={0} y1={16} x2={-11} y2={-13} stroke={tripped ? '#ef4444' : ink} strokeWidth={strokeW} />
              )
            ) : (
              <>
                <line x1={-3.5} y1={-19.5} x2={3.5} y2={-12.5} stroke={topC} strokeWidth={1.4} />
                <line x1={3.5} y1={-19.5} x2={-3.5} y2={-12.5} stroke={topC} strokeWidth={1.4} />
                {closed ? (
                  <line x1={0} y1={-16} x2={0} y2={16} stroke={topC} strokeWidth={1.9} />
                ) : (
                  <line x1={0} y1={16} x2={-11} y2={-13} stroke={tripped ? '#ef4444' : ink} strokeWidth={strokeW} />
                )}
              </>
            )}
            {renderVerticalTag(-22, 0, tripped ? '#ef4444' : undefined)}
          </g>
        );
      }

      // ==================== FUSE ====================
      case 'fuse_1p': {
        const closed = comp.params.closed !== false;
        const topC = pinCol('1');
        const botC = pinCol('2');
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-32} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={32} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              <rect x={-16} y={-33} width={32} height={66} rx={3} fill="url(#symDinWhite)" stroke={closed ? '#64748b' : '#ef4444'} strokeWidth={1.3} />
              <circle cx={0} cy={-26} r={3.2} fill="url(#symMetalSilver)" stroke="#1e293b" strokeWidth={0.8} />
              <circle cx={0} cy={26} r={3.2} fill="url(#symMetalSilver)" stroke="#1e293b" strokeWidth={0.8} />
              {/* Fuse Cartridge Window */}
              <rect x={-10} y={-15} width={20} height={30} rx={2} fill="#1e293b" />
              <rect x={-6} y={-12} width={12} height={24} rx={1.5} fill="#f8fafc" />
              <rect x={-6} y={-12} width={12} height={5} fill="url(#symMetalSilver)" />
              <rect x={-6} y={7} width={12} height={5} fill="url(#symMetalSilver)" />
              <circle cx={0} cy={0} r={2.5} fill={closed ? '#22c55e' : '#ef4444'} />
              {renderVerticalTag(-24, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-15} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={15} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              closed ? (
                <path
                  d="M 0 -15 C 10 -11, 10 -3, 0 0 C -10 3, -10 11, 0 15"
                  fill="none"
                  stroke={topC}
                  strokeWidth={strokeW}
                />
              ) : (
                <line x1={-6} y1={-6} x2={6} y2={6} stroke="#ef4444" strokeWidth={1.8} />
              )
            ) : (
              <>
                <rect
                  x={-7}
                  y={-15}
                  width={14}
                  height={30}
                  fill={bodyFill}
                  stroke={closed ? ink : '#ef4444'}
                  strokeWidth={strokeW}
                />
                {closed ? (
                  <line x1={0} y1={-15} x2={0} y2={15} stroke={topC} strokeWidth={1.5} />
                ) : (
                  <line x1={-5} y1={-5} x2={5} y2={5} stroke="#ef4444" strokeWidth={1.8} />
                )}
              </>
            )}
            {renderVerticalTag(-18, 0)}
          </g>
        );
      }

      // ==================== 3-POLE THERMAL OVERLOAD RELAY (-F1) ====================
      case 'overload_3p': {
        const poles = [
          { x: -40, top: '1', bot: '2' },
          { x: 0, top: '3', bot: '4' },
          { x: 40, top: '5', bot: '6' },
        ];
        const amps = runtime?.currentAmps ?? 0;
        const heat = runtime?.thermalPercent ?? 0;
        const isTest = runtime?.testTripped;
        if (realisticHardware) {
          const setA = comp.params.tripCurrent ?? 5.0;
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {poles.map((p) => (
                <g key={p.top}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-30} stroke={pinCol(p.top)} strokeWidth={strokeW} />
                  <line x1={p.x} y1={30} x2={p.x} y2={40} stroke={pinCol(p.bot)} strokeWidth={strokeW} />
                </g>
              ))}
              <rect x={-56} y={-32} width={112} height={64} rx={4} fill="url(#symDarkSlate)" stroke={tripped ? '#ef4444' : '#475569'} strokeWidth={1.4} />
              {poles.map((p) => (
                <g key={p.top}>
                  <circle cx={p.x} cy={-26} r={3.5} fill="url(#symMetalSilver)" stroke="#0f172a" strokeWidth={0.8} />
                  <circle cx={p.x} cy={26} r={3.5} fill="url(#symMetalSilver)" stroke="#0f172a" strokeWidth={0.8} />
                </g>
              ))}
              {/* Dial window */}
              <circle cx={-26} cy={0} r={11} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.2} />
              <line x1={-26} y1={-7} x2={-26} y2={7} stroke="#dc2626" strokeWidth={2} />
              <text x={-26} y={18} textAnchor="middle" fill="#94a3b8" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                {setA}A
              </text>
              {/* Blue RESET button & Red STOP button */}
              <rect x={-2} y={-10} width={18} height={20} rx={2.5} fill="#2563eb" stroke="#93c5fd" strokeWidth={0.8} />
              <text x={7} y={2} textAnchor="middle" fill="#ffffff" fontSize={6.2} fontWeight={800}>RST</text>
              <rect x={22} y={-10} width={18} height={20} rx={2.5} fill="#dc2626" stroke="#fca5a5" strokeWidth={0.8} />
              <text x={31} y={2} textAnchor="middle" fill="#ffffff" fontSize={6.2} fontWeight={800}>STP</text>
              {/* Thermal bar */}
              <rect x={-48} y={-18} width={96} height={4} rx={1.5} fill="#090d16" />
              <rect x={-48} y={-18} width={Math.min(96, (heat / 100) * 96)} height={4} rx={1.5} fill={tripped ? '#ef4444' : heat > 70 ? '#f59e0b' : '#22c55e'} />
              {renderVerticalTag(-66, 0, tripped ? '#ef4444' : undefined)}
              {isSimulating && (amps > 0 || tripped) && (
                <text x={0} y={53} textAnchor="middle" fill={tripped ? '#ef4444' : '#7dd3fc'} fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {tripped ? `${isTest ? 'TEST' : 'TRIP'} · ${heat}%` : `${amps.toFixed(1)}A · ${heat}%`}
                </text>
              )}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            {tripped && (
              <rect
                x={-62}
                y={-28}
                width={126}
                height={56}
                rx={4}
                fill="rgba(239, 68, 68, 0.08)"
                stroke="#ef4444"
                strokeWidth={1.4}
              />
            )}

            {/* Clean Simurelay horizontal dashed mechanical bar across thermal elements */}
            <line
              x1={-46}
              y1={0}
              x2={42}
              y2={0}
              stroke={tripped ? '#ef4444' : muted}
              strokeWidth={1.15}
              strokeDasharray="3 3"
            />

            {poles.map((p) => {
              const col = pinCol(p.top);
              return (
                <g key={p.top}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-11} stroke={col} strokeWidth={strokeW} />
                  {isAnsi ? (
                    <path
                      d={`M ${p.x} -11 L ${p.x + 6} -6 L ${p.x - 6} 0 L ${p.x + 6} 6 L ${p.x} 11`}
                      fill="none"
                      stroke={tripped ? '#ef4444' : col}
                      strokeWidth={strokeW}
                    />
                  ) : (
                    /* Iconic IEC square-wave bimetallic step matching reference -F1 / -F2 */
                    <path
                      d={`M ${p.x} -11 H ${p.x + 9} V 11 H ${p.x}`}
                      fill="none"
                      stroke={tripped ? '#ef4444' : col}
                      strokeWidth={strokeW}
                    />
                  )}
                  <line x1={p.x} y1={11} x2={p.x} y2={40} stroke={pinCol(p.bot)} strokeWidth={strokeW} />
                </g>
              );
            })}

            {renderVerticalTag(-58, 0, tripped ? '#ef4444' : undefined)}

            {isSimulating && (amps > 0 || tripped) && (
              <text
                x={0}
                y={53}
                textAnchor="middle"
                fill={tripped ? '#ef4444' : isLight ? '#0284c7' : '#7dd3fc'}
                fontSize={9.5}
                fontWeight={600}
                fontFamily="JetBrains Mono, monospace"
              >
                {tripped ? `${isTest ? 'TEST' : 'TRIP'} · ${heat}%` : `${amps.toFixed(1)}A · ${heat}%`}
              </text>
            )}
          </g>
        );
      }

      // ==================== OVERLOAD AUX NC (95-96) ====================
      case 'overload_nc': {
        const topC = pinCol('95');
        const botC = pinCol('96');
        const closed = !tripped;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {/* Thermal trip actuator stem + square step on the left */}
            <line x1={-12} y1={0} x2={0} y2={0} stroke={tripped ? '#ef4444' : muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
            <path
              d="M -18 6 V -4 H -12 V 6"
              fill="none"
              stroke={tripped ? '#ef4444' : inkSoft}
              strokeWidth={1.45}
            />
            {isAnsi ? (
              <>
                <line x1={-8} y1={-7} x2={8} y2={-7} stroke={topC} strokeWidth={strokeW} />
                <line x1={-8} y1={7} x2={8} y2={7} stroke={botC} strokeWidth={strokeW} />
                {closed && <line x1={-7} y1={10} x2={7} y2={-10} stroke={topC} strokeWidth={strokeW} />}
              </>
            ) : (
              <>
                <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />
                {closed ? (
                  <line x1={0} y1={14} x2={7} y2={-16} stroke={topC} strokeWidth={strokeW} />
                ) : (
                  <line x1={0} y1={14} x2={14} y2={-10} stroke="#ef4444" strokeWidth={strokeW} />
                )}
              </>
            )}
            {renderVerticalTag(-28, 0, tripped ? '#ef4444' : undefined)}
          </g>
        );
      }

      // ==================== OVERLOAD AUX NO (97-98) ====================
      case 'overload_no': {
        const topC = pinCol('97');
        const botC = pinCol('98');
        const closed = tripped;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <line x1={-12} y1={0} x2={-5} y2={0} stroke={tripped ? '#ef4444' : muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
            <path
              d="M -18 6 V -4 H -12 V 6"
              fill="none"
              stroke={tripped ? '#ef4444' : inkSoft}
              strokeWidth={1.45}
            />
            {isAnsi ? (
              <>
                <line x1={-8} y1={-7} x2={8} y2={-7} stroke={topC} strokeWidth={strokeW} />
                <line x1={-8} y1={7} x2={8} y2={7} stroke={botC} strokeWidth={strokeW} />
                {closed && <line x1={0} y1={-7} x2={0} y2={7} stroke={topC} strokeWidth={1.9} />}
              </>
            ) : closed ? (
              <line x1={0} y1={14} x2={0} y2={-14} stroke={topC} strokeWidth={1.9} />
            ) : (
              <line x1={0} y1={14} x2={-11} y2={-12} stroke={ink} strokeWidth={strokeW} />
            )}
            {renderVerticalTag(-28, 0, tripped ? '#ef4444' : undefined)}
          </g>
        );
      }

      // ==================== PHASE FAILURE RELAY ====================
      case 'phase_relay': {
        const healthy = runtime?.phaseHealthy ?? false;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={-40} x2={-40} y2={-20} stroke={pinCol('L1')} strokeWidth={strokeW} />
            <line x1={0} y1={-40} x2={0} y2={-20} stroke={pinCol('L2')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={40} y2={-20} stroke={pinCol('L3')} strokeWidth={strokeW} />
            <line x1={-20} y1={20} x2={-20} y2={40} stroke={pinCol('11')} strokeWidth={strokeW} />
            <line x1={20} y1={20} x2={20} y2={40} stroke={pinCol('14')} strokeWidth={strokeW} />
            <rect
              x={-50}
              y={-20}
              width={100}
              height={40}
              fill={bodyFill}
              stroke={isSimulating ? (healthy ? '#22c55e' : '#ef4444') : ink}
              strokeWidth={strokeW}
            />
            <text x={0} y={-2} textAnchor="middle" fill={ink} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              3~ PHASE
            </text>
            <text
              x={0}
              y={11}
              textAnchor="middle"
              fill={isSimulating ? (healthy ? '#22c55e' : '#ef4444') : muted}
              fontSize={8.5}
              fontWeight={600}
              fontFamily="JetBrains Mono, monospace"
            >
              {isSimulating ? (healthy ? 'OK' : 'FAULT') : 'L1-L2-L3'}
            </text>
            {renderVerticalTag(-60, 0)}
          </g>
        );
      }

      // ==================== 3-POLE CONTACTOR POWER CONTACTS (-KM1) ====================
      case 'contactor_3p': {
        const poles = [
          { x: -40, top: '1', bot: '2' },
          { x: 0, top: '3', bot: '4' },
          { x: 40, top: '5', bot: '6' },
        ];
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {poles.map((p) => (
                <g key={p.top}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-32} stroke={pinCol(p.top)} strokeWidth={strokeW} />
                  <line x1={p.x} y1={32} x2={p.x} y2={40} stroke={pinCol(p.bot)} strokeWidth={strokeW} />
                </g>
              ))}
              {/* Contactor DIN enclosure */}
              <rect x={-56} y={-34} width={112} height={68} rx={4} fill="url(#symDarkSlate)" stroke={isClosed ? '#22c55e' : '#64748b'} strokeWidth={1.4} />
              <rect x={-52} y={-16} width={104} height={32} rx={2.5} fill="url(#symDinWhite)" stroke="#94a3b8" strokeWidth={0.8} />
              {poles.map((p) => (
                <g key={p.top}>
                  <rect x={p.x - 8} y={-32} width={16} height={11} rx={1.5} fill="#0f172a" />
                  <circle cx={p.x} cy={-26.5} r={3.4} fill="url(#symMetalSilver)" />
                  <rect x={p.x - 8} y={21} width={16} height={11} rx={1.5} fill="#0f172a" />
                  <circle cx={p.x} cy={26.5} r={3.4} fill="url(#symMetalSilver)" />
                </g>
              ))}
              {/* Central mechanical armature plunger window (pulls in when energized) */}
              <rect x={-16} y={-10} width={32} height={20} rx={2} fill="#0f172a" stroke="#475569" strokeWidth={1} />
              <rect
                x={-11}
                y={isClosed ? -4 : -7}
                width={22}
                height={isClosed ? 8 : 14}
                rx={1.5}
                fill={isClosed ? '#22c55e' : '#ea580c'}
              />
              <text x={-35} y={3} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                KM
              </text>
              <text x={35} y={3} textAnchor="middle" fill={isClosed ? '#16a34a' : '#64748b'} fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {isClosed ? 'ON' : 'OFF'}
              </text>
              {renderVerticalTag(-66, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line
              x1={-46}
              y1={0}
              x2={35}
              y2={0}
              stroke={muted}
              strokeWidth={1.15}
              strokeDasharray="3 3"
            />
            {poles.map((p) => {
              const topC = pinCol(p.top);
              const botC = pinCol(p.bot);
              return (
                <g key={p.top}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-16} stroke={topC} strokeWidth={strokeW} />
                  <line x1={p.x} y1={16} x2={p.x} y2={40} stroke={botC} strokeWidth={strokeW} />
                  {isAnsi ? (
                    <>
                      <line x1={p.x - 7} y1={-8} x2={p.x + 7} y2={-8} stroke={topC} strokeWidth={strokeW} />
                      <line x1={p.x - 7} y1={8} x2={p.x + 7} y2={8} stroke={botC} strokeWidth={strokeW} />
                      {isClosed && <line x1={p.x} y1={-8} x2={p.x} y2={8} stroke={topC} strokeWidth={2} />}
                    </>
                  ) : (
                    <>
                      {/* Iconic IEC contactor semicircle arc on each top fixed contact */}
                      <path
                        d={`M ${p.x - 0.5} -16.5 A 3.8 3.8 0 0 0 ${p.x - 0.5} -9`}
                        fill="none"
                        stroke={topC}
                        strokeWidth={1.4}
                      />
                      {isClosed ? (
                        <line x1={p.x} y1={-16} x2={p.x} y2={16} stroke={topC} strokeWidth={1.9} />
                      ) : (
                        <line x1={p.x} y1={16} x2={p.x - 12} y2={-13} stroke={ink} strokeWidth={strokeW} />
                      )}
                    </>
                  )}
                </g>
              );
            })}
            {renderVerticalTag(-58, 0)}
          </g>
        );
      }

      // ==================== CONTACTOR / RELAY COIL (-KM1 / -KA1) ====================
      case 'coil_km':
      case 'coil_ka': {
        const topC = pinCol('A1');
        const botC = pinCol('A2');
        const live = energized && isSimulating;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={isAnsi ? -13 : -10} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={isAnsi ? 13 : 10} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              <>
                <circle
                  cx={0}
                  cy={0}
                  r={13}
                  fill={live ? 'rgba(34, 197, 94, 0.25)' : bodyFill}
                  stroke={live ? '#22c55e' : ink}
                  strokeWidth={strokeW}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fill={live ? '#22c55e' : ink}
                  fontSize={8.5}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {comp.type === 'coil_km' ? 'M' : 'CR'}
                </text>
              </>
            ) : (
              <>
                <rect
                  x={-16}
                  y={-10}
                  width={32}
                  height={20}
                  fill={live ? 'rgba(34, 197, 94, 0.25)' : bodyFill}
                  stroke={live ? '#22c55e' : ink}
                  strokeWidth={live ? 2 : strokeW}
                />
                {comp.type === 'coil_ka' && (
                  <line x1={-16} y1={10} x2={16} y2={-10} stroke={live ? '#22c55e' : muted} strokeWidth={1.1} />
                )}
              </>
            )}
            {renderVerticalTag(-26, 0, live ? '#4ade80' : undefined)}
          </g>
        );
      }

      // ==================== TIMERS TON & TOF (-KT1) ====================
      case 'timer_ton':
      case 'timer_tof': {
        const topC = pinCol('A1');
        const botC = pinCol('A2');
        const delay = comp.params.delaySeconds ?? 5;
        const elapsed = runtime?.timerElapsed ?? 0;
        const done = runtime?.timerDone ?? false;
        const live = energized && isSimulating;
        const strokeC = done && isSimulating ? '#22c55e' : live ? '#f59e0b' : ink;
        if (realisticHardware) {
          const rem = isSimulating && (energized || elapsed > 0) ? Math.max(0, delay - elapsed) : delay;
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-30} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={30} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              <rect x={-26} y={-31} width={52} height={62} rx={4} fill="url(#symDinWhite)" stroke={done && isSimulating ? '#22c55e' : live ? '#f59e0b' : '#64748b'} strokeWidth={1.4} />
              <circle cx={0} cy={-25} r={3} fill="url(#symMetalSilver)" stroke="#1e293b" strokeWidth={0.8} />
              <circle cx={0} cy={25} r={3} fill="url(#symMetalSilver)" stroke="#1e293b" strokeWidth={0.8} />
              <rect x={-20} y={-16} width={40} height={30} rx={2.5} fill="#090d16" stroke="#334155" strokeWidth={1} />
              <text x={0} y={-4} textAnchor="middle" fill="#94a3b8" fontSize={6.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                {comp.type === 'timer_ton' ? 'TON' : 'TOF'}
              </text>
              <text x={0} y={9} textAnchor="middle" fill={done && isSimulating ? '#4ade80' : live ? '#fbbf24' : '#38bdf8'} fontSize={11} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {rem.toFixed(1)}s
              </text>
              <circle cx={-12} cy={19} r={2.2} fill={live ? '#22c55e' : '#64748b'} />
              <circle cx={12} cy={19} r={2.2} fill={done && isSimulating ? '#ef4444' : '#64748b'} />
              {renderVerticalTag(-36, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-10} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={10} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              <>
                <circle
                  cx={0}
                  cy={0}
                  r={13}
                  fill={done && isSimulating ? 'rgba(34, 197, 94, 0.22)' : bodyFill}
                  stroke={strokeC}
                  strokeWidth={strokeW}
                />
                <text x={0} y={3.5} textAnchor="middle" fill={strokeC} fontSize={8.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {comp.type === 'timer_ton' ? 'TR' : 'TF'}
                </text>
              </>
            ) : (
              <>
                {/* Exact Simurelay -KT1 coil: [X | 10] rectangle */}
                <rect
                  x={-22}
                  y={-10}
                  width={44}
                  height={20}
                  fill={done && isSimulating ? 'rgba(34, 197, 94, 0.24)' : live ? 'rgba(245, 158, 11, 0.16)' : bodyFill}
                  stroke={strokeC}
                  strokeWidth={strokeW}
                />
                <line x1={-9} y1={-10} x2={-9} y2={10} stroke={strokeC} strokeWidth={1.3} />
                {comp.type === 'timer_ton' ? (
                  <g>
                    <line x1={-22} y1={-10} x2={-9} y2={10} stroke={strokeC} strokeWidth={1.2} />
                    <line x1={-9} y1={-10} x2={-22} y2={10} stroke={strokeC} strokeWidth={1.2} />
                  </g>
                ) : (
                  <rect x={-22} y={-10} width={13} height={20} fill={strokeC} opacity={0.55} />
                )}
                <text
                  x={6.5}
                  y={3.5}
                  textAnchor="middle"
                  fill={done && isSimulating ? '#4ade80' : live ? '#fbbf24' : ink}
                  fontSize={9}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {isSimulating && (energized || elapsed > 0)
                    ? `${Math.max(0, delay - elapsed).toFixed(0)}`
                    : `${delay}`}
                </text>
              </>
            )}
            {renderVerticalTag(-32, 0)}
          </g>
        );
      }

      // ==================== AUXILIARY CONTACTS (NO 13-14 & NC 21-22) ====================
      case 'aux_no': {
        const topC = pinCol('13');
        const botC = pinCol('14');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={isAnsi ? -7 : -14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={isAnsi ? 7 : 14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              <>
                <line x1={-9} y1={-7} x2={9} y2={-7} stroke={topC} strokeWidth={strokeW} />
                <line x1={-9} y1={7} x2={9} y2={7} stroke={botC} strokeWidth={strokeW} />
                {isClosed && <line x1={0} y1={-7} x2={0} y2={7} stroke={topC} strokeWidth={1.9} />}
              </>
            ) : isClosed ? (
              <line x1={0} y1={-14} x2={0} y2={14} stroke={topC} strokeWidth={1.9} />
            ) : (
              <line x1={0} y1={14} x2={-11} y2={-12} stroke={ink} strokeWidth={strokeW} />
            )}
            {renderVerticalTag(-20, 0)}
          </g>
        );
      }

      case 'aux_nc': {
        const topC = pinCol('21');
        const botC = pinCol('22');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={isAnsi ? -7 : -14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={isAnsi ? 7 : 14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              <>
                <line x1={-9} y1={-7} x2={9} y2={-7} stroke={topC} strokeWidth={strokeW} />
                <line x1={-9} y1={7} x2={9} y2={7} stroke={botC} strokeWidth={strokeW} />
                {isClosed && <line x1={-8} y1={10} x2={8} y2={-10} stroke={topC} strokeWidth={strokeW} />}
              </>
            ) : (
              <>
                <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />
                {isClosed ? (
                  <line x1={0} y1={14} x2={7} y2={-16} stroke={topC} strokeWidth={strokeW} />
                ) : (
                  <line x1={0} y1={14} x2={14} y2={-10} stroke={ink} strokeWidth={strokeW} />
                )}
              </>
            )}
            {renderVerticalTag(-20, 0)}
          </g>
        );
      }

      // ==================== TIMER CONTACTS (NO & NC WITH IEC UMBRELLA ARC) ====================
      case 'timer_no': {
        const topC = pinCol('57');
        const botC = pinCol('58');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <line x1={-13} y1={0} x2={-4} y2={0} stroke={muted} strokeWidth={1.15} />
            <path d="M -13 -8 A 8 8 0 0 0 -13 8" fill="none" stroke={inkSoft} strokeWidth={1.55} />
            {isAnsi ? (
              <>
                <line x1={-8} y1={-7} x2={8} y2={-7} stroke={topC} strokeWidth={strokeW} />
                <line x1={-8} y1={7} x2={8} y2={7} stroke={botC} strokeWidth={strokeW} />
                {isClosed && <line x1={0} y1={-7} x2={0} y2={7} stroke={topC} strokeWidth={1.9} />}
              </>
            ) : isClosed ? (
              <line x1={0} y1={-14} x2={0} y2={14} stroke={topC} strokeWidth={1.9} />
            ) : (
              <line x1={0} y1={14} x2={-11} y2={-12} stroke={ink} strokeWidth={strokeW} />
            )}
            {renderVerticalTag(-27, 0)}
          </g>
        );
      }

      case 'timer_nc': {
        const topC = pinCol('55');
        const botC = pinCol('56');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <line x1={-13} y1={0} x2={-1} y2={0} stroke={muted} strokeWidth={1.15} />
            <path d="M -13 -8 A 8 8 0 0 0 -13 8" fill="none" stroke={inkSoft} strokeWidth={1.55} />
            {isAnsi ? (
              <>
                <line x1={-8} y1={-7} x2={8} y2={-7} stroke={topC} strokeWidth={strokeW} />
                <line x1={-8} y1={7} x2={8} y2={7} stroke={botC} strokeWidth={strokeW} />
                {isClosed && <line x1={-7} y1={10} x2={7} y2={-10} stroke={topC} strokeWidth={strokeW} />}
              </>
            ) : (
              <>
                <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />
                {isClosed ? (
                  <line x1={0} y1={14} x2={7} y2={-16} stroke={topC} strokeWidth={strokeW} />
                ) : (
                  <line x1={0} y1={14} x2={14} y2={-10} stroke={ink} strokeWidth={strokeW} />
                )}
              </>
            )}
            {renderVerticalTag(-27, 0)}
          </g>
        );
      }

      // ==================== PUSHBUTTONS (-S1, -S2, -S3, -S4, -S5) ====================
      case 'pb_no': {
        const pressed = Boolean(comp.params.closed);
        const topC = pinCol('13');
        const botC = pinCol('14');
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-22} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={22} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              <rect x={-16} y={-23} width={32} height={46} rx={3} fill="url(#symBlackPlastic)" stroke="#475569" strokeWidth={1.1} />
              {/* 22mm Chrome Bezel + Green Actuator */}
              <circle cx={0} cy={0} r={16} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={1} />
              <circle cx={0} cy={0} r={pressed ? 11.5 : 12.5} fill={pressed ? '#16a34a' : '#22c55e'} stroke="#14532d" strokeWidth={1.2} />
              <text x={0} y={3} textAnchor="middle" fill="#ffffff" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                I
              </text>
              {renderVerticalTag(-26, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              <>
                <circle cx={0} cy={-14} r={2} fill={topC} />
                <circle cx={0} cy={14} r={2} fill={botC} />
                <line x1={pressed ? -2 : -9} y1={-15} x2={pressed ? -2 : -9} y2={15} stroke={pressed ? '#22c55e' : ink} strokeWidth={1.9} />
                <line x1={pressed ? -2 : -9} y1={0} x2={pressed ? -13 : -20} y2={0} stroke={muted} strokeWidth={1.3} />
                <line x1={pressed ? -13 : -20} y1={-7} x2={pressed ? -13 : -20} y2={7} stroke={pressed ? '#22c55e' : ink} strokeWidth={1.9} />
              </>
            ) : (
              <>
                <line x1={-18} y1={0} x2={pressed ? -1 : -6} y2={0} stroke={muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
                <path
                  d={`M ${pressed ? -15 : -18} -7 H ${pressed ? -20 : -23} V 7 H ${pressed ? -15 : -18}`}
                  fill="none"
                  stroke={pressed ? '#22c55e' : ink}
                  strokeWidth={strokeW}
                />
                {pressed ? (
                  <line x1={0} y1={-14} x2={0} y2={14} stroke={topC} strokeWidth={1.9} />
                ) : (
                  <line x1={0} y1={14} x2={-11} y2={-12} stroke={ink} strokeWidth={strokeW} />
                )}
              </>
            )}
            {renderVerticalTag(-32, 0)}
          </g>
        );
      }

      case 'pb_nc': {
        const pressed = Boolean(comp.params.closed);
        const topC = pinCol('11');
        const botC = pinCol('12');
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-22} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={22} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              <rect x={-16} y={-23} width={32} height={46} rx={3} fill="url(#symBlackPlastic)" stroke="#475569" strokeWidth={1.1} />
              <circle cx={0} cy={0} r={16} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={1} />
              <circle cx={0} cy={0} r={pressed ? 11.5 : 12.5} fill={pressed ? '#b91c1c' : '#ef4444'} stroke="#7f1d1d" strokeWidth={1.2} />
              <text x={0} y={3} textAnchor="middle" fill="#ffffff" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                O
              </text>
              {renderVerticalTag(-26, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {isAnsi ? (
              <>
                <circle cx={0} cy={-14} r={2} fill={topC} />
                <circle cx={0} cy={14} r={2} fill={botC} />
                <line x1={pressed ? 9 : 3} y1={-15} x2={pressed ? 9 : 3} y2={15} stroke={pressed ? '#ef4444' : topC} strokeWidth={1.9} />
                <line x1={pressed ? 9 : 3} y1={0} x2={-15} y2={0} stroke={muted} strokeWidth={1.3} />
                <line x1={-15} y1={-7} x2={-15} y2={7} stroke={pressed ? '#ef4444' : ink} strokeWidth={1.9} />
              </>
            ) : (
              <>
                <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />
                <line x1={-16} y1={0} x2={-1} y2={0} stroke={muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
                <path
                  d={`M ${pressed ? -13 : -16} -7 H ${pressed ? -18 : -21} V 7 H ${pressed ? -13 : -16}`}
                  fill="none"
                  stroke={pressed ? '#ef4444' : ink}
                  strokeWidth={strokeW}
                />
                {!pressed ? (
                  <line x1={0} y1={14} x2={7} y2={-16} stroke={topC} strokeWidth={strokeW} />
                ) : (
                  <line x1={0} y1={14} x2={14} y2={-10} stroke="#ef4444" strokeWidth={strokeW} />
                )}
              </>
            )}
            {renderVerticalTag(-31, 0)}
          </g>
        );
      }

      case 'estop_nc': {
        const latched = Boolean(comp.params.latched);
        const topC = pinCol('11');
        const botC = pinCol('12');
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-24} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={24} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              {/* Yellow emergency housing */}
              <rect x={-22} y={-24} width={44} height={48} rx={5} fill="#eab308" stroke="#a16207" strokeWidth={1.3} />
              <circle cx={0} cy={0} r={18} fill="#7f1d1d" />
              <circle cx={0} cy={0} r={latched ? 13 : 15} fill="#dc2626" stroke="#fca5a5" strokeWidth={1.2} />
              <path d="M -6 -2 A 6 6 0 0 1 6 -2 M 6 2 A 6 6 0 0 1 -6 2" fill="none" stroke="#ffffff" strokeWidth={1.3} />
              {renderVerticalTag(-32, 0, '#f87171')}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={-16} y1={0} x2={0} y2={0} stroke={latched ? '#ef4444' : muted} strokeWidth={1.25} strokeDasharray="2.5 2" />
            <path
              d={`M ${latched ? -13 : -17} -9 A 9 9 0 0 0 ${latched ? -13 : -17} 9 Z`}
              fill={latched ? '#ef4444' : 'rgba(239, 68, 68, 0.25)'}
              stroke="#ef4444"
              strokeWidth={1.5}
            />
            {!latched ? (
              <line x1={0} y1={14} x2={7} y2={-16} stroke={topC} strokeWidth={strokeW} />
            ) : (
              <line x1={0} y1={14} x2={14} y2={-10} stroke="#ef4444" strokeWidth={1.9} />
            )}
            {renderVerticalTag(-33, 0, '#f87171')}
          </g>
        );
      }

      case 'selector_2p': {
        const closed = Boolean(comp.params.closed);
        const topC = pinCol('13');
        const botC = pinCol('14');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <line x1={-16} y1={0} x2={-4} y2={0} stroke={muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
            <path d="M -23 -6 L -16 0 L -23 6" fill="none" stroke={closed ? '#38bdf8' : ink} strokeWidth={strokeW} />
            {closed ? (
              <line x1={0} y1={-14} x2={0} y2={14} stroke={topC} strokeWidth={1.9} />
            ) : (
              <line x1={0} y1={14} x2={-11} y2={-12} stroke={ink} strokeWidth={strokeW} />
            )}
            {renderVerticalTag(-32, 0)}
          </g>
        );
      }

      case 'selector_3p': {
        const pos = comp.params.position ?? 0;
        const cCol = pinCol('11');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={cCol} strokeWidth={strokeW} />
            <line x1={-20} y1={16} x2={-20} y2={40} stroke={pinCol('14')} strokeWidth={strokeW} />
            <line x1={20} y1={16} x2={20} y2={40} stroke={pinCol('24')} strokeWidth={strokeW} />
            <circle cx={0} cy={-16} r={2.4} fill={cCol} />
            <circle cx={-20} cy={16} r={2.4} fill={pos === 1 ? '#22c55e' : muted} />
            <circle cx={20} cy={16} r={2.4} fill={pos === 2 ? '#38bdf8' : muted} />
            <line
              x1={0}
              y1={-16}
              x2={pos === 1 ? -20 : pos === 2 ? 20 : 0}
              y2={pos === 0 ? 10 : 16}
              stroke={pos === 0 ? inkSoft : cCol}
              strokeWidth={1.9}
            />
            <text x={-27} y={9} fill={pos === 1 ? '#22c55e' : muted} fontSize={8} fontWeight={700}>
              M
            </text>
            <text x={24} y={9} fill={pos === 2 ? '#38bdf8' : muted} fontSize={8} fontWeight={700}>
              A
            </text>
            {renderVerticalTag(-34, 0)}
          </g>
        );
      }

      // ==================== 3-WIRE INDUSTRIAL SENSORS ====================
      case 'sensor_inductive':
      case 'sensor_capacitive':
      case 'sensor_photo': {
        const triggered = Boolean(comp.params.triggered);
        const typeBadge =
          comp.type === 'sensor_inductive' ? 'IND' : comp.type === 'sensor_capacitive' ? 'CAP' : 'OPT';
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke={pinCol('bn')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke={pinCol('bu')} strokeWidth={strokeW} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={pinCol('bk')} strokeWidth={strokeW} />
            <rect
              x={-28}
              y={-18}
              width={56}
              height={36}
              fill={triggered ? 'rgba(245, 158, 11, 0.14)' : bodyFill}
              stroke={energized && isSimulating ? '#f59e0b' : triggered ? '#d97706' : ink}
              strokeWidth={strokeW}
            />
            <polygon
              points="0,-11 11,0 0,11 -11,0"
              fill="none"
              stroke={triggered ? '#f59e0b' : inkSoft}
              strokeWidth={1.3}
            />
            {comp.type === 'sensor_inductive' && (
              <circle cx={0} cy={0} r={2.5} fill={triggered ? '#f59e0b' : inkSoft} />
            )}
            {comp.type === 'sensor_capacitive' && (
              <g>
                <line x1={-3} y1={-4} x2={-3} y2={4} stroke={inkSoft} strokeWidth={1.4} />
                <line x1={3} y1={-4} x2={3} y2={4} stroke={inkSoft} strokeWidth={1.4} />
              </g>
            )}
            {comp.type === 'sensor_photo' && (
              <path d="M -5 0 L 5 0 M 2 -3 L 5 0 L 2 3" fill="none" stroke="#38bdf8" strokeWidth={1.4} />
            )}
            <text x={33} y={4} fill={triggered ? '#f59e0b' : muted} fontSize={8} fontFamily="JetBrains Mono, monospace">
              {typeBadge}
            </text>
            {renderVerticalTag(-38, 0)}
          </g>
        );
      }

      // ==================== LIMIT SWITCHES (NO & NC) ====================
      case 'limit_no':
      case 'limit_nc': {
        const isNo = comp.type === 'limit_no';
        const topPin = isNo ? '13' : '11';
        const botPin = isNo ? '14' : '12';
        const topC = pinCol(topPin);
        const botC = pinCol(botPin);
        const triggered = Boolean(comp.params.triggered);
        const closed = isNo ? triggered : !triggered;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {!isNo && <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />}
            <line x1={-14} y1={0} x2={-4} y2={0} stroke={muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
            <circle
              cx={-19}
              cy={0}
              r={4.8}
              fill={triggered ? 'rgba(245, 158, 11, 0.30)' : bodyFill}
              stroke={triggered ? '#f59e0b' : ink}
              strokeWidth={1.5}
            />
            {closed ? (
              <line x1={0} y1={14} x2={isNo ? 0 : 7} y2={isNo ? -14 : -16} stroke={topC} strokeWidth={1.9} />
            ) : (
              <line x1={0} y1={14} x2={isNo ? -11 : 14} y2={-12} stroke={ink} strokeWidth={strokeW} />
            )}
            {renderVerticalTag(-32, 0)}
          </g>
        );
      }

      // ==================== FLOAT, PRESSURE, THERMOSTAT ====================
      case 'float_switch':
      case 'pressure_switch':
      case 'thermostat': {
        const topC = pinCol('11');
        const botC = pinCol('14');
        const val = comp.params.sensorValue ?? 0;
        const unit = comp.params.unit ?? '';
        const iconLabel = comp.type === 'float_switch' ? 'L' : comp.type === 'pressure_switch' ? 'P' : 'θ';
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <line x1={-13} y1={0} x2={-4} y2={0} stroke={muted} strokeWidth={1.15} strokeDasharray="2.5 2" />
            <rect x={-29} y={-9} width={16} height={18} fill={bodyFill} stroke={ink} strokeWidth={1.45} />
            <text x={-21} y={3.5} textAnchor="middle" fill={ink} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {iconLabel}
            </text>
            {isClosed ? (
              <line x1={0} y1={-14} x2={0} y2={14} stroke={topC} strokeWidth={1.9} />
            ) : (
              <line x1={0} y1={14} x2={-11} y2={-12} stroke={ink} strokeWidth={strokeW} />
            )}
            <text x={11} y={4} fill={muted} fontSize={8.5} fontFamily="JetBrains Mono, monospace">
              {val}{unit}
            </text>
            {renderVerticalTag(-39, 0)}
          </g>
        );
      }

      // ==================== 3-PHASE INDUCTION MOTOR / CENTRIFUGAL WATER PUMP (-M1 / -M2) ====================
      case 'motor_3p': {
        const running = Boolean(runtime?.motorRunning) && isSimulating;
        const dir = runtime?.motorDirection ?? 'STOPPED';
        const amps = runtime?.currentAmps ?? 0;
        const fault = Boolean(runtime?.fault) && isSimulating;
        const ringColor = fault ? '#ef4444' : running ? '#22c55e' : ink;
        if (realisticHardware) {
          const kw = comp.params.ratedPowerKw ?? 2.2;
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {/* Top conductor stems directly onto hex studs U (-40), V (0), W (+40) */}
              <line x1={-40} y1={-40} x2={-40} y2={-36} stroke={pinCol('U')} strokeWidth={strokeW} />
              <line x1={0} y1={-40} x2={0} y2={-36} stroke={pinCol('V')} strokeWidth={strokeW} />
              <line x1={40} y1={-40} x2={40} y2={-36} stroke={pinCol('W')} strokeWidth={strokeW} />

              {/* Left Centrifugal Pump Volute + Discharge/Suction Flanges */}
              {/* Top Discharge Flange & Neck */}
              <rect x={-60} y={-8} width={14} height={15} fill="url(#symPumpBlueVolute)" stroke="#0f2a5c" strokeWidth={1} />
              <ellipse cx={-53} cy={-11} rx={12} ry={4.2} fill="#2563c2" stroke="#0f2a5c" strokeWidth={1} />
              <ellipse cx={-53} cy={-11.5} rx={7} ry={2.2} fill="url(#symPumpFlangeDark)" />
              <circle cx={-62} cy={-11} r={1.1} fill="#94a3b8" />
              <circle cx={-44} cy={-11} r={1.1} fill="#94a3b8" />
              {running && (
                <path
                  d="M -53 -15 Q -53 -25 -59 -28 M -53 -15 Q -53 -24 -47 -27"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
              )}

              {/* Pump Volute Snail Casing */}
              <ellipse cx={-45} cy={14} rx={18} ry={20} fill="url(#symPumpBlueVolute)" stroke="#0f2a5c" strokeWidth={1.1} />
              {/* Front-Left Multi-Bolt Suction Flange */}
              <ellipse cx={-61} cy={15} rx={6.5} ry={14} fill="#1d4fa0" stroke="#0f2a5c" strokeWidth={1.1} />
              <ellipse cx={-62} cy={15} rx={3.6} ry={8} fill="url(#symPumpFlangeDark)" />
              {[-10, -4, 4, 10].map((by) => (
                <circle key={by} cx={-60} cy={15 + by} r={1.1} fill="#cbd5e1" />
              ))}
              {/* Pump Front Foot */}
              <polygon points="-55,33 -41,33 -37,43 -58,43" fill="#164694" stroke="#0f2a5c" strokeWidth={0.9} />
              <rect x={-59} y={41} width={23} height={3.5} rx={1} fill="#1e54ab" stroke="#0f2a5c" strokeWidth={0.8} />

              {/* Motor Mounting Feet */}
              <polygon points="-24,33 34,33 38,41 -28,41" fill="#164694" stroke="#0f2a5c" strokeWidth={0.9} />
              <rect x={-29} y={39} width={70} height={4} rx={1} fill="#1e54ab" stroke="#0f2a5c" strokeWidth={0.8} />
              <circle cx={-21} cy={41} r={1.3} fill="#090d16" />
              <circle cx={33} cy={41} r={1.3} fill="#090d16" />

              {/* Motor Stator Finned Cylinder */}
              <rect x={-32} y={-12} width={72} height={46} rx={3} fill="url(#symPumpBlueBody)" stroke="#0f2a5c" strokeWidth={1.1} />
              {/* Horizontal Cooling Fins */}
              {[-7, -2, 3, 8, 13, 18, 23, 28].map((fy) => (
                <line key={fy} x1={-31} y1={fy} x2={39} y2={fy} stroke="#0c2654" strokeWidth={1.3} />
              ))}
              {[-8, -3, 2, 7, 12, 17, 22, 27].map((fy) => (
                <line key={`hl${fy}`} x1={-31} y1={fy} x2={39} y2={fy} stroke="#60a5fa" strokeWidth={0.5} opacity={0.35} />
              ))}

              {/* Rear Curved Fan Cowl / Shroud */}
              <path
                d="M 40 -11 C 58 -11 63 0 63 11 C 63 22 58 33 40 33 Z"
                fill="url(#symPumpBlueBody)"
                stroke="#0f2a5c"
                strokeWidth={1.1}
              />
              <line x1={43} y1={-9} x2={43} y2={31} stroke="#0c2654" strokeWidth={1.4} />
              <line x1={52} y1={-5} x2={52} y2={27} stroke="#0c2654" strokeWidth={1.1} opacity={0.55} />
              {running && (
                <g transform="translate(53, 11)">
                  <g className={dir === 'CCW' ? 'motor-spin-ccw' : 'motor-spin-cw'}>
                    <circle cx={0} cy={0} r={6} fill="none" stroke="#38bdf8" strokeWidth={1.3} strokeDasharray="3 2" />
                  </g>
                </g>
              )}

              {/* Black Riveted Aluminum Motor Nameplate */}
              <rect x={-12} y={4} width={36} height={22} rx={1.5} fill="#090d16" stroke="#94a3b8" strokeWidth={0.8} />
              <text x={6} y={11} textAnchor="middle" fill="#cbd5e1" fontSize={3.6} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                3~ INDUCTION MOTOR
              </text>
              <line x1={-10} y1={13} x2={22} y2={13} stroke="#475569" strokeWidth={0.5} />
              <text x={-9} y={18} fill="#94a3b8" fontSize={3.4} fontFamily="JetBrains Mono, monospace">
                {kw}kW · 400V
              </text>
              <text x={-9} y={23} fill="#94a3b8" fontSize={3.4} fontFamily="JetBrains Mono, monospace">
                50Hz · 1450rpm
              </text>

              {/* Top Blue Terminal Junction Box + Black M20 Gland + Green PE + Orange Plate (U, V, W) */}
              <rect x={-58} y={-44} width={110} height={29} rx={3} fill="#1d56b0" stroke="#0c2654" strokeWidth={1.2} />
              <rect x={-56} y={-43} width={106} height={24} rx={2.5} fill="#2563c2" stroke="#60a5fa" strokeWidth={0.6} />
              {/* Black M20 Cable Gland on Left */}
              <rect x={-64} y={-35} width={6} height={11} rx={1.5} fill="#111827" stroke="#475569" strokeWidth={0.8} />
              <rect x={-66} y={-33} width={3} height={7} rx={1} fill="#334155" />
              {/* Bright Orange Faceplate */}
              <rect x={-47} y={-41} width={95} height={19} rx={1.8} fill="url(#symOrangePlate)" stroke="#9a3412" strokeWidth={0.8} />
              {/* Green PE Ground Indicator to the left of the orange faceplate */}
              <rect x={-55} y={-39} width={7} height={7} rx={1} fill="#0f172a" />
              <circle cx={-51.5} cy={-35.5} r={2.2} fill="#22c55e" />
              <text x={-51.5} y={-26.5} textAnchor="middle" fill="#ffffff" fontSize={4.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                PE
              </text>
              {/* Three Hex Stud Terminals aligned cleanly to U (-40), V (0), W (+40) */}
              {[
                { x: -40, lbl: 'U', pin: 'U' },
                { x: 0, lbl: 'V', pin: 'V' },
                { x: 40, lbl: 'W', pin: 'W' },
              ].map((t) => (
                <g key={t.lbl}>
                  <circle cx={t.x} cy={-34} r={5.4} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={0.9} />
                  <circle cx={t.x} cy={-34} r={2.8} fill={isSimulating ? pinCol(t.pin) : '#f8fafc'} />
                  <text x={t.x} y={-24.2} textAnchor="middle" fill="#ffffff" fontSize={6.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                    {t.lbl}
                  </text>
                </g>
              ))}

              {/* Running Sound Speaker Badge on Right (matching screenshot!) */}
              {running && (
                <g transform="translate(76, 8)">
                  <circle cx={0} cy={0} r={11.5} fill="#0c192c" stroke="#38bdf8" strokeWidth={1.6} />
                  <polygon points="-5,-2.5 -2,-2.5 2,-5.5 2,5.5 -2,2.5 -5,2.5" fill="#38bdf8" />
                  <path d="M 4 -3.2 A 4 4 0 0 1 4 3.2 M 6.2 -5 A 6.5 6.5 0 0 1 6.2 5" fill="none" stroke="#38bdf8" strokeWidth={1.3} />
                </g>
              )}

              {renderVerticalTag(-72, 10, fault ? '#ef4444' : undefined)}

              {isSimulating && (running || fault) && (
                <text
                  x={0}
                  y={55}
                  textAnchor="middle"
                  fill={fault ? '#ef4444' : isLight ? '#0284c7' : '#7dd3fc'}
                  fontSize={10}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {fault
                    ? `FAULT ${amps.toFixed(1)}A`
                    : runtime?.motorFrequencyHz && runtime.motorFrequencyHz !== 50
                      ? `${amps.toFixed(1)}A · ${runtime.motorRpm ?? 0}rpm`
                      : `${amps.toFixed(1)}A ${dir === 'CCW' ? '↺' : '↻'}`}
                </text>
              )}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            {/* Crisp vertical stems curving cleanly onto the motor circle */}
            <line x1={-40} y1={-40} x2={-40} y2={-22} stroke={pinCol('U')} strokeWidth={strokeW} />
            <line x1={-40} y1={-22} x2={-20} y2={-12} stroke={pinCol('U')} strokeWidth={strokeW} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke={pinCol('V')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={40} y2={-22} stroke={pinCol('W')} strokeWidth={strokeW} />
            <line x1={40} y1={-22} x2={20} y2={-12} stroke={pinCol('W')} strokeWidth={strokeW} />

            <circle
              cx={0}
              cy={6}
              r={28}
              fill={running ? (isLight ? 'rgba(34, 197, 94, 0.10)' : 'rgba(34, 197, 94, 0.14)') : bodyFill}
              stroke={ringColor}
              strokeWidth={running ? 2.1 : strokeW}
            />

            {running && (
              <g transform="translate(0, 6)">
                <g className={dir === 'CCW' ? 'motor-spin-ccw' : 'motor-spin-cw'}>
                  <path
                    d="M -20 -11 A 23 23 0 0 1 20 -11"
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth={1.7}
                  />
                  <polygon
                    points={dir === 'CCW' ? '-20,-11 -23,-4 -15,-7' : '20,-11 23,-4 15,-7'}
                    fill="#22c55e"
                  />
                </g>
              </g>
            )}

            <text
              x={0}
              y={11}
              textAnchor="middle"
              fill={running ? (isLight ? '#15803d' : '#bbf7d0') : ink}
              fontSize={13.5}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              M3~
            </text>

            {/* Clean PE Earth Ground Symbol bottom-right (matching reference M3~) */}
            <line x1={23} y1={22} x2={36} y2={22} stroke={inkSoft} strokeWidth={1.4} />
            <line x1={36} y1={22} x2={36} y2={28} stroke={inkSoft} strokeWidth={1.4} />
            <line x1={30} y1={28} x2={42} y2={28} stroke={inkSoft} strokeWidth={1.4} />
            <line x1={32.5} y1={31.5} x2={39.5} y2={31.5} stroke={inkSoft} strokeWidth={1.25} />
            <line x1={35} y1={35} x2={37} y2={35} stroke={inkSoft} strokeWidth={1.1} />

            {renderVerticalTag(-46, 6, fault ? '#ef4444' : undefined)}

            {isSimulating && (running || fault) && (
              <text
                x={0}
                y={49}
                textAnchor="middle"
                fill={fault ? '#ef4444' : isLight ? '#0284c7' : '#7dd3fc'}
                fontSize={10}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
              >
                {fault
                  ? `FAULT ${amps.toFixed(1)}A`
                  : runtime?.motorFrequencyHz && runtime.motorFrequencyHz !== 50
                    ? `${amps.toFixed(1)}A · ${runtime.motorRpm ?? 0}rpm`
                    : `${amps.toFixed(1)}A ${dir === 'CCW' ? '↺' : '↻'}`}
              </text>
            )}
          </g>
        );
      }

      // ==================== 6-TERMINAL STAR-DELTA MOTOR ====================
      case 'motor_3p_6': {
        const running = Boolean(runtime?.motorRunning) && isSimulating;
        const mMode = runtime?.motorMode ?? 'OFF';
        const amps = runtime?.currentAmps ?? 0;
        const ringColor = running ? (mMode === 'DELTA' ? '#22c55e' : '#38bdf8') : ink;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-40} y1={-40} x2={-40} y2={-36} stroke={pinCol('U1')} strokeWidth={strokeW} />
              <line x1={0} y1={-40} x2={0} y2={-36} stroke={pinCol('V1')} strokeWidth={strokeW} />
              <line x1={40} y1={-40} x2={40} y2={-36} stroke={pinCol('W1')} strokeWidth={strokeW} />
              <line x1={-40} y1={40} x2={-40} y2={35} stroke={pinCol('W2')} strokeWidth={strokeW} />
              <line x1={0} y1={40} x2={0} y2={35} stroke={pinCol('U2')} strokeWidth={strokeW} />
              <line x1={40} y1={40} x2={40} y2={35} stroke={pinCol('V2')} strokeWidth={strokeW} />

              {/* Left Centrifugal Pump Head */}
              <ellipse cx={-48} cy={6} rx={16} ry={18} fill="url(#symPumpBlueVolute)" stroke="#0f2a5c" strokeWidth={1.1} />
              <ellipse cx={-63} cy={7} rx={5.5} ry={12} fill="#1d4fa0" stroke="#0f2a5c" strokeWidth={1} />
              <ellipse cx={-64} cy={7} rx={3} ry={6.5} fill="url(#symPumpFlangeDark)" />

              {/* Main Finned Blue Stator */}
              <rect x={-35} y={-14} width={76} height={42} rx={3} fill="url(#symPumpBlueBody)" stroke="#0f2a5c" strokeWidth={1.1} />
              {[-9, -4, 1, 6, 11, 16, 21].map((fy) => (
                <line key={fy} x1={-34} y1={fy} x2={40} y2={fy} stroke="#0c2654" strokeWidth={1.2} />
              ))}
              {/* Rear Shroud */}
              <path d="M 41 -13 C 58 -13 62 -2 62 7 C 62 16 58 27 41 27 Z" fill="url(#symPumpBlueBody)" stroke="#0f2a5c" strokeWidth={1.1} />
              <rect x={-10} y={-2} width={34} height={18} rx={1.5} fill="#090d16" stroke="#94a3b8" strokeWidth={0.8} />
              <text x={7} y={9.5} textAnchor="middle" fill={mMode === 'DELTA' ? '#22c55e' : mMode === 'STAR' ? '#38bdf8' : '#e2e8f0'} fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {mMode === 'STAR' ? 'STAR Y' : mMode === 'DELTA' ? 'DELTA Δ' : 'Y / Δ'}
              </text>

              {/* Top & Bottom Orange Terminal Strips */}
              <rect x={-49} y={-43} width={98} height={24} rx={2.5} fill="#1d56b0" stroke="#0c2654" strokeWidth={1.1} />
              <rect x={-46} y={-41} width={92} height={19} rx={1.8} fill="url(#symOrangePlate)" />
              {[
                { x: -40, lbl: 'U1', pin: 'U1' },
                { x: 0, lbl: 'V1', pin: 'V1' },
                { x: 40, lbl: 'W1', pin: 'W1' },
              ].map((t) => (
                <g key={t.lbl}>
                  <circle cx={t.x} cy={-34} r={4.6} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={0.8} />
                  <circle cx={t.x} cy={-34} r={2.3} fill={isSimulating ? pinCol(t.pin) : '#f8fafc'} />
                  <text x={t.x} y={-24.2} textAnchor="middle" fill="#ffffff" fontSize={5.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                    {t.lbl}
                  </text>
                </g>
              ))}
              <rect x={-49} y={26} width={98} height={17} rx={2} fill="#1d56b0" stroke="#0c2654" strokeWidth={1.1} />
              {[
                { x: -40, lbl: 'W2', pin: 'W2' },
                { x: 0, lbl: 'U2', pin: 'U2' },
                { x: 40, lbl: 'V2', pin: 'V2' },
              ].map((t) => (
                <g key={t.lbl}>
                  <circle cx={t.x} cy={34.5} r={4.2} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={0.8} />
                  <circle cx={t.x} cy={34.5} r={2} fill={isSimulating ? pinCol(t.pin) : '#f8fafc'} />
                </g>
              ))}
              {running && (
                <g transform="translate(75, 7)">
                  <circle cx={0} cy={0} r={10.5} fill="#0c192c" stroke="#38bdf8" strokeWidth={1.5} />
                  <polygon points="-4.5,-2 -1.8,-2 1.8,-4.5 1.8,4.5 -1.8,2 -4.5,2" fill="#38bdf8" />
                  <path d="M 3.6 -2.8 A 3.5 3.5 0 0 1 3.6 2.8" fill="none" stroke="#38bdf8" strokeWidth={1.2} />
                </g>
              )}
              {renderVerticalTag(-72, 6)}
              {running && (
                <text x={42} y={-19} fill="#7dd3fc" fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {amps.toFixed(1)}A
                </text>
              )}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={-40} x2={-20} y2={-20} stroke={pinCol('U1')} strokeWidth={strokeW} />
            <line x1={0} y1={-40} x2={0} y2={-28} stroke={pinCol('V1')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={20} y2={-20} stroke={pinCol('W1')} strokeWidth={strokeW} />
            <line x1={-40} y1={40} x2={-20} y2={20} stroke={pinCol('W2')} strokeWidth={strokeW} />
            <line x1={0} y1={40} x2={0} y2={28} stroke={pinCol('U2')} strokeWidth={strokeW} />
            <line x1={40} y1={40} x2={20} y2={20} stroke={pinCol('V2')} strokeWidth={strokeW} />

            <circle
              cx={0}
              cy={0}
              r={28}
              fill={running ? (mMode === 'DELTA' ? 'rgba(34, 197, 94, 0.14)' : 'rgba(56, 189, 248, 0.12)') : bodyFill}
              stroke={ringColor}
              strokeWidth={running ? 2.1 : strokeW}
            />
            {running && (
              <g className="motor-spin-cw">
                <path d="M -20 -11 A 23 23 0 0 1 20 -11" fill="none" stroke={ringColor} strokeWidth={1.7} />
              </g>
            )}
            <text x={0} y={-1} textAnchor="middle" fill={ink} fontSize={12.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              M3~
            </text>
            <text
              x={0}
              y={13}
              textAnchor="middle"
              fill={mMode === 'DELTA' ? '#22c55e' : mMode === 'STAR' ? '#38bdf8' : muted}
              fontSize={9}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {mMode === 'STAR' ? 'Y' : mMode === 'DELTA' ? 'Δ' : 'Y/Δ'}
            </text>
            {renderVerticalTag(-46, 0)}
            {running && (
              <text x={42} y={4} fill={isLight ? '#0284c7' : '#7dd3fc'} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                {amps.toFixed(1)}A
              </text>
            )}
          </g>
        );
      }

      // ==================== SINGLE-PHASE MOTOR / BOOSTER PUMP ====================
      case 'motor_1p': {
        const running = Boolean(runtime?.motorRunning) && isSimulating;
        const amps = runtime?.currentAmps ?? 0;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-20} y1={-40} x2={-20} y2={-36} stroke={pinCol('L')} strokeWidth={strokeW} />
              <line x1={20} y1={-40} x2={20} y2={-36} stroke={pinCol('N')} strokeWidth={strokeW} />
              {/* Compact Royal-Blue Centrifugal Booster Pump */}
              <ellipse cx={-30} cy={14} rx={12} ry={16} fill="url(#symPumpBlueVolute)" stroke="#0f2a5c" strokeWidth={1} />
              <ellipse cx={-42} cy={14} rx={4.5} ry={10} fill="#1d4fa0" stroke="#0f2a5c" strokeWidth={0.9} />
              <ellipse cx={-43} cy={14} rx={2.5} ry={5.5} fill="url(#symPumpFlangeDark)" />
              <rect x={-35} y={-6} width={10} height={11} fill="url(#symPumpBlueVolute)" stroke="#0f2a5c" strokeWidth={0.9} />
              <ellipse cx={-30} cy={-8} rx={9} ry={3.2} fill="#2563c2" stroke="#0f2a5c" strokeWidth={0.9} />
              <rect x={-20} y={-8} width={48} height={38} rx={3} fill="url(#symPumpBlueBody)" stroke="#0f2a5c" strokeWidth={1} />
              {[-3, 2, 7, 12, 17, 22].map((fy) => (
                <line key={fy} x1={-19} y1={fy} x2={27} y2={fy} stroke="#0c2654" strokeWidth={1.1} />
              ))}
              <path d="M 28 -7 C 40 -7 44 2 44 11 C 44 20 40 29 28 29 Z" fill="url(#symPumpBlueBody)" stroke="#0f2a5c" strokeWidth={1} />
              <rect x={-16} y={30} width={46} height={7} rx={1.5} fill="#164694" stroke="#0f2a5c" strokeWidth={0.9} />
              {/* Top Orange Terminal Box */}
              <rect x={-29} y={-43} width={58} height={24} rx={2.5} fill="#1d56b0" stroke="#0c2654" strokeWidth={1} />
              <rect x={-26} y={-41} width={52} height={19} rx={1.8} fill="url(#symOrangePlate)" />
              <circle cx={-20} cy={-34} r={4.5} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={0.8} />
              <circle cx={-20} cy={-34} r={2.2} fill={isSimulating ? pinCol('L') : '#f8fafc'} />
              <text x={-20} y={-24.2} textAnchor="middle" fill="#ffffff" fontSize={5.5} fontWeight={800}>L</text>
              <circle cx={20} cy={-34} r={4.5} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={0.8} />
              <circle cx={20} cy={-34} r={2.2} fill={isSimulating ? pinCol('N') : '#f8fafc'} />
              <text x={20} y={-24.2} textAnchor="middle" fill="#ffffff" fontSize={5.5} fontWeight={800}>N</text>
              {running && (
                <g transform="translate(55, 11)">
                  <circle cx={0} cy={0} r={9.5} fill="#0c192c" stroke="#38bdf8" strokeWidth={1.4} />
                  <polygon points="-4,-1.8 -1.5,-1.8 1.5,-4 1.5,4 -1.5,1.8 -4,1.8" fill="#38bdf8" />
                  <path d="M 3.2 -2.4 A 3 3 0 0 1 3.2 2.4" fill="none" stroke="#38bdf8" strokeWidth={1.1} />
                </g>
              )}
              {renderVerticalTag(-50, 8)}
              {running && (
                <text x={0} y={48} textAnchor="middle" fill="#7dd3fc" fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {amps.toFixed(1)}A
                </text>
              )}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={-40} x2={-13} y2={-18} stroke={pinCol('L')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={13} y2={-18} stroke={pinCol('N')} strokeWidth={strokeW} />
            <circle
              cx={0}
              cy={5}
              r={24}
              fill={running ? 'rgba(34, 197, 94, 0.14)' : bodyFill}
              stroke={running ? '#22c55e' : ink}
              strokeWidth={strokeW}
            />
            <text x={0} y={9} textAnchor="middle" fill={ink} fontSize={12.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              M1~
            </text>
            {renderVerticalTag(-34, 5)}
            {running && (
              <text x={0} y={43} textAnchor="middle" fill={isLight ? '#0284c7' : '#7dd3fc'} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                {amps.toFixed(1)}A
              </text>
            )}
          </g>
        );
      }

      // ==================== PILOT INDICATOR LAMP (-H1 .. -H6) ====================
      case 'lamp': {
        const colorKey: LampColor = comp.params.lampColor ?? 'green';
        const palette = LAMP_COLORS[colorKey];
        const topC = pinCol('X1');
        const botC = pinCol('X2');
        const live = energized && isSimulating;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-20} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={20} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              {live && !isLight && (
                <circle cx={0} cy={0} r={22} fill={palette.fill} filter={colorKey === 'green' ? 'url(#greenGlow)' : 'url(#redFaultGlow)'} />
              )}
              <circle cx={0} cy={0} r={17} fill="url(#symMetalSilver)" stroke="#475569" strokeWidth={1.1} />
              <circle cx={0} cy={0} r={13} fill={live ? palette.stroke : palette.fill} stroke="#1e293b" strokeWidth={1} />
              <ellipse cx={-4} cy={-4.5} rx={4.5} ry={2.5} fill="#ffffff" opacity={live ? 0.65 : 0.28} />
              {renderVerticalTag(-25, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-12} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={12} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {live && !isLight && (
              <circle
                cx={0}
                cy={0}
                r={18}
                fill={palette.fill}
                filter={colorKey === 'green' ? 'url(#greenGlow)' : 'url(#redFaultGlow)'}
              />
            )}
            <circle
              cx={0}
              cy={0}
              r={12}
              fill={live ? palette.fill : bodyFill}
              stroke={live ? palette.stroke : ink}
              strokeWidth={live ? 2 : strokeW}
            />
            <line x1={-8.4} y1={-8.4} x2={8.4} y2={8.4} stroke={live ? palette.stroke : ink} strokeWidth={1.45} />
            <line x1={8.4} y1={-8.4} x2={-8.4} y2={8.4} stroke={live ? palette.stroke : ink} strokeWidth={1.45} />
            {renderVerticalTag(-22, 0)}
          </g>
        );
      }

      // ==================== ALARM BUZZER (-H3 / -H5) ====================
      case 'buzzer': {
        const topC = pinCol('X1');
        const botC = pinCol('X2');
        const live = energized && isSimulating;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={0} y1={-40} x2={0} y2={-20} stroke={topC} strokeWidth={strokeW} />
              <line x1={0} y1={20} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
              <circle cx={0} cy={0} r={17} fill="url(#symBlackPlastic)" stroke={live ? '#ef4444' : '#475569'} strokeWidth={1.3} />
              <circle cx={0} cy={0} r={12.5} fill={live ? '#dc2626' : '#1e293b'} />
              <circle cx={0} cy={0} r={6} fill="#090d16" />
              {live && <path d="M 21 -8 A 10 10 0 0 1 21 8 M 25 -11 A 14 14 0 0 1 25 11" fill="none" stroke="#ef4444" strokeWidth={1.6} />}
              {renderVerticalTag(-25, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-12} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={12} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            {/* Clean IEC lamp/sounder circle + bell cup on right (matching reference -H5 / -H3) */}
            <circle
              cx={0}
              cy={0}
              r={12}
              fill={live ? 'rgba(239, 68, 68, 0.28)' : bodyFill}
              stroke={live ? '#ef4444' : ink}
              strokeWidth={strokeW}
            />
            <line x1={-8.4} y1={-8.4} x2={8.4} y2={8.4} stroke={live ? '#ef4444' : ink} strokeWidth={1.4} />
            <line x1={8.4} y1={-8.4} x2={-8.4} y2={8.4} stroke={live ? '#ef4444' : ink} strokeWidth={1.4} />
            <path
              d="M 12 -5 H 17 A 4 5 0 0 1 17 5 H 12"
              fill={live ? 'rgba(239, 68, 68, 0.35)' : 'none'}
              stroke={live ? '#ef4444' : ink}
              strokeWidth={1.5}
            />
            {live && (
              <path d="M 24 -7 A 10 10 0 0 1 24 7" fill="none" stroke="#ef4444" strokeWidth={1.5} />
            )}
            {renderVerticalTag(-22, 0)}
          </g>
        );
      }

      // ==================== SOLENOID VALVE ====================
      case 'solenoid': {
        const topC = pinCol('A1');
        const botC = pinCol('A2');
        const live = energized && isSimulating;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-11} stroke={topC} strokeWidth={strokeW} />
            <line x1={0} y1={11} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
            <rect
              x={-16}
              y={-11}
              width={32}
              height={22}
              fill={live ? 'rgba(56, 189, 248, 0.25)' : bodyFill}
              stroke={live ? '#38bdf8' : ink}
              strokeWidth={strokeW}
            />
            <line x1={-10} y1={11} x2={10} y2={-11} stroke={live ? '#38bdf8' : inkSoft} strokeWidth={1.4} />
            {renderVerticalTag(-26, 0)}
          </g>
        );
      }

      // ==================== VFD AC DRIVE ====================
      case 'vfd_drive': {
        const running = Boolean(runtime?.vfdRunning) && isSimulating;
        const hz = runtime?.vfdOutputHz ?? (comp.params.vfdFrequencyHz ?? 50);
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-40} y1={-40} x2={-40} y2={-34} stroke={pinCol('L1')} strokeWidth={strokeW} />
              <line x1={0} y1={-40} x2={0} y2={-34} stroke={pinCol('L2')} strokeWidth={strokeW} />
              <line x1={40} y1={-40} x2={40} y2={-34} stroke={pinCol('L3')} strokeWidth={strokeW} />
              <line x1={-40} y1={34} x2={-40} y2={40} stroke={pinCol('U')} strokeWidth={strokeW} />
              <line x1={0} y1={34} x2={0} y2={40} stroke={pinCol('V')} strokeWidth={strokeW} />
              <line x1={40} y1={34} x2={40} y2={40} stroke={pinCol('W')} strokeWidth={strokeW} />
              <line x1={52} y1={-20} x2={60} y2={-20} stroke={pinCol('FWD')} strokeWidth={strokeW} />
              <line x1={52} y1={20} x2={60} y2={20} stroke={pinCol('COM')} strokeWidth={strokeW} />
              {/* Industrial AC Variable Frequency Drive Chassis */}
              <rect x={-52} y={-35} width={104} height={70} rx={5} fill="url(#symDarkSlate)" stroke={running ? '#22c55e' : energized && isSimulating ? '#38bdf8' : '#64748b'} strokeWidth={1.4} />
              <rect x={-46} y={-28} width={92} height={56} rx={3} fill="#1e293b" stroke="#475569" strokeWidth={0.9} />
              {/* 7-Segment LED Display */}
              <rect x={-36} y={-23} width={72} height={22} rx={2.5} fill="#050811" stroke="#334155" strokeWidth={1} />
              <text x={0} y={-8} textAnchor="middle" fill={running ? '#ef4444' : '#38bdf8'} fontSize={12.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {isSimulating ? `${running ? hz.toFixed(1) : '00.0'}Hz` : 'VFD 3~'}
              </text>
              {/* Keypad Buttons + Run/Stop */}
              <circle cx={-26} cy={12} r={5} fill="#16a34a" stroke="#bbf7d0" strokeWidth={0.8} />
              <circle cx={-10} cy={12} r={5} fill="#dc2626" stroke="#fecaca" strokeWidth={0.8} />
              <circle cx={14} cy={12} r={6} fill="#0f172a" stroke="#94a3b8" strokeWidth={1} />
              <circle cx={34} cy={12} r={3} fill={running ? '#22c55e' : '#64748b'} />
              {renderVerticalTag(-62, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={-40} x2={-40} y2={-26} stroke={pinCol('L1')} strokeWidth={strokeW} />
            <line x1={0} y1={-40} x2={0} y2={-26} stroke={pinCol('L2')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={40} y2={-26} stroke={pinCol('L3')} strokeWidth={strokeW} />
            <line x1={-40} y1={26} x2={-40} y2={40} stroke={pinCol('U')} strokeWidth={strokeW} />
            <line x1={0} y1={26} x2={0} y2={40} stroke={pinCol('V')} strokeWidth={strokeW} />
            <line x1={40} y1={26} x2={40} y2={40} stroke={pinCol('W')} strokeWidth={strokeW} />
            <line x1={50} y1={-20} x2={60} y2={-20} stroke={pinCol('FWD')} strokeWidth={strokeW} />
            <line x1={50} y1={20} x2={60} y2={20} stroke={pinCol('COM')} strokeWidth={strokeW} />
            <rect
              x={-50}
              y={-26}
              width={100}
              height={52}
              fill={bodyFill}
              stroke={running ? '#22c55e' : energized && isSimulating ? '#38bdf8' : ink}
              strokeWidth={strokeW}
            />
            <text
              x={0}
              y={-2}
              textAnchor="middle"
              fill={running ? '#22c55e' : ink}
              fontSize={11}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {isSimulating ? `${running ? hz.toFixed(1) : '0.0'}Hz` : 'VFD 3~'}
            </text>
            <text x={0} y={14} textAnchor="middle" fill={muted} fontSize={8} fontFamily="JetBrains Mono, monospace">
              {running ? 'RUN' : 'AC/AC'}
            </text>
            {renderVerticalTag(-60, 0)}
          </g>
        );
      }

      // ==================== COMPACT PLC UNIT ====================
      case 'plc_unit': {
        const ins = runtime?.plcInputs ?? { i0: false, i1: false };
        const outs = runtime?.plcOutputs ?? { q0: false, q1: false };
        const prog = comp.params.plcProgram ?? 'DIRECT';
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-40} y1={-40} x2={-40} y2={-33} stroke={pinCol('V24')} strokeWidth={strokeW} />
              <line x1={-20} y1={-40} x2={-20} y2={-33} stroke={pinCol('V0')} strokeWidth={strokeW} />
              <line x1={20} y1={-40} x2={20} y2={-33} stroke={pinCol('I0')} strokeWidth={strokeW} />
              <line x1={40} y1={-40} x2={40} y2={-33} stroke={pinCol('I1')} strokeWidth={strokeW} />
              <line x1={-20} y1={33} x2={-20} y2={40} stroke={pinCol('Q0')} strokeWidth={strokeW} />
              <line x1={20} y1={33} x2={20} y2={40} stroke={pinCol('Q1')} strokeWidth={strokeW} />
              <rect x={-56} y={-34} width={112} height={68} rx={4} fill="url(#symDarkSlate)" stroke={energized && isSimulating ? '#38bdf8' : '#64748b'} strokeWidth={1.3} />
              {/* Top & Bottom Green Terminal Strips */}
              <rect x={-50} y={-32} width={100} height={11} rx={1.5} fill="#065f46" />
              <rect x={-50} y={21} width={100} height={11} rx={1.5} fill="#065f46" />
              {[-40, -20, 20, 40].map((tx) => (
                <circle key={`ti${tx}`} cx={tx} cy={-26.5} r={2.6} fill="url(#symBrassPin)" />
              ))}
              {[-20, 20].map((tx) => (
                <circle key={`to${tx}`} cx={tx} cy={26.5} r={2.6} fill="url(#symBrassPin)" />
              ))}
              {/* Central PLC Screen & LED Array */}
              <rect x={-48} y={-16} width={96} height={32} rx={2} fill="#0f172a" stroke="#334155" strokeWidth={0.9} />
              <text x={-42} y={-5} fill="#38bdf8" fontSize={7.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                PLC · {prog}
              </text>
              <circle cx={20} cy={-8} r={2.8} fill={ins.i0 && isSimulating ? '#22c55e' : '#475569'} />
              <circle cx={38} cy={-8} r={2.8} fill={ins.i1 && isSimulating ? '#22c55e' : '#475569'} />
              <circle cx={-20} cy={9} r={3} fill={outs.q0 && isSimulating ? '#f59e0b' : '#475569'} />
              <circle cx={20} cy={9} r={3} fill={outs.q1 && isSimulating ? '#f59e0b' : '#475569'} />
              <text x={0} y={10} textAnchor="middle" fill={energized && isSimulating ? '#22c55e' : '#64748b'} fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {energized && isSimulating ? 'RUN' : 'STOP'}
              </text>
              {renderVerticalTag(-66, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={-40} x2={-40} y2={-26} stroke={pinCol('V24')} strokeWidth={strokeW} />
            <line x1={-20} y1={-40} x2={-20} y2={-26} stroke={pinCol('V0')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-26} stroke={pinCol('I0')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={40} y2={-26} stroke={pinCol('I1')} strokeWidth={strokeW} />
            <line x1={-20} y1={26} x2={-20} y2={40} stroke={pinCol('Q0')} strokeWidth={strokeW} />
            <line x1={20} y1={26} x2={20} y2={40} stroke={pinCol('Q1')} strokeWidth={strokeW} />
            <rect
              x={-54}
              y={-26}
              width={108}
              height={52}
              fill={bodyFill}
              stroke={energized && isSimulating ? '#38bdf8' : ink}
              strokeWidth={strokeW}
            />
            <text x={-44} y={-9} fill={ink} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              PLC · {prog}
            </text>
            <circle cx={20} cy={-14} r={3} fill={ins.i0 && isSimulating ? '#22c55e' : muted} />
            <circle cx={40} cy={-14} r={3} fill={ins.i1 && isSimulating ? '#22c55e' : muted} />
            <circle cx={-20} cy={14} r={3.5} fill={outs.q0 && isSimulating ? '#f59e0b' : muted} />
            <circle cx={20} cy={14} r={3.5} fill={outs.q1 && isSimulating ? '#f59e0b' : muted} />
            <text x={0} y={4} textAnchor="middle" fill={energized && isSimulating ? '#22c55e' : muted} fontSize={8.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {energized && isSimulating ? 'RUN' : 'STOP'}
            </text>
            {renderVerticalTag(-64, 0)}
          </g>
        );
      }

      // ==================== DIGITAL UP COUNTER ====================
      case 'counter_up': {
        const val = runtime?.counterValue ?? 0;
        const target = comp.params.countTarget ?? 3;
        const done = Boolean(runtime?.counterDone) && isSimulating;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke={pinCol('A1')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke={pinCol('R')} strokeWidth={strokeW} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={pinCol('A2')} strokeWidth={strokeW} />
            <rect
              x={-32}
              y={-18}
              width={64}
              height={36}
              fill={done ? 'rgba(34, 197, 94, 0.2)' : bodyFill}
              stroke={done ? '#22c55e' : ink}
              strokeWidth={strokeW}
            />
            <text x={0} y={-3} textAnchor="middle" fill={muted} fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              CTU
            </text>
            <text x={0} y={10} textAnchor="middle" fill={done ? '#22c55e' : ink} fontSize={10.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {val}/{target}
            </text>
            {renderVerticalTag(-42, 0)}
          </g>
        );
      }

      // ==================== DIGITAL PANEL VOLTMETER ====================
      case 'panel_meter': {
        const volts = runtime?.measuredVoltage ?? 0;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={-40} x2={-20} y2={-16} stroke={pinCol('V1')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-16} stroke={pinCol('V2')} strokeWidth={strokeW} />
            <circle
              cx={0}
              cy={2}
              r={22}
              fill={bodyFill}
              stroke={volts > 0 && isSimulating ? '#22c55e' : ink}
              strokeWidth={strokeW}
            />
            <text
              x={0}
              y={6}
              textAnchor="middle"
              fill={volts > 0 && isSimulating ? '#22c55e' : ink}
              fontSize={isSimulating && volts > 0 ? 10.5 : 12.5}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {isSimulating ? `${volts}V` : 'V'}
            </text>
            {renderVerticalTag(-32, 2)}
          </g>
        );
      }

      // ==================== 5/2 PNEUMATIC SOLENOID VALVE ====================
      case 'pneumatic_valve': {
        const live = energized && isSimulating;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-15} stroke={pinCol('A1')} strokeWidth={strokeW} />
            <line x1={0} y1={15} x2={0} y2={40} stroke={pinCol('A2')} strokeWidth={strokeW} />
            <rect x={-30} y={-15} width={30} height={30} fill={live ? 'rgba(56, 189, 248, 0.2)' : bodyFill} stroke={live ? '#38bdf8' : ink} strokeWidth={strokeW} />
            <rect x={0} y={-15} width={30} height={30} fill={bodyFill} stroke={ink} strokeWidth={strokeW} />
            <path d="M -21 7 L -9 -7 M -9 7 L -21 -7" stroke={live ? '#38bdf8' : inkSoft} strokeWidth={1.4} />
            <path d="M 9 7 L 9 -7 M 21 -7 L 21 7" stroke={inkSoft} strokeWidth={1.4} />
            {renderVerticalTag(-40, 0)}
          </g>
        );
      }

      // ==================== DOUBLE-ACTING PNEUMATIC CYLINDER ====================
      case 'pneumatic_cylinder': {
        const extended = Boolean(runtime?.cylinderExtended) && isSimulating;
        const shift = extended ? 24 : 0;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <rect x={-50} y={-16} width={68} height={32} fill={bodyFill} stroke={extended ? '#38bdf8' : ink} strokeWidth={strokeW} />
            {extended && <rect x={-48} y={-14} width={36} height={28} fill="rgba(56, 189, 248, 0.2)" />}
            <rect x={-42 + shift} y={-14} width={9} height={28} fill={extended ? '#38bdf8' : inkSoft} />
            <rect x={-33 + shift} y={-3} width={62} height={6} fill={ink} />
            <rect x={29 + shift} y={-8} width={7} height={16} fill={extended ? '#22c55e' : muted} />
            <text x={-16} y={-22} textAnchor="middle" fill={tagColor} fontSize={10} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              {formatIecTag(comp.tag)} {extended ? '→' : ''}
            </text>
          </g>
        );
      }

      // ==================== 3-PHASE GENERATOR (GS3~) ====================
      case 'gen_3p': {
        const gMode = comp.params.generatorMode ?? 'RUN';
        const running = Boolean(runtime?.generatorRunning ?? gMode === 'RUN') && isSimulating;
        const kva = comp.params.generatorKva ?? 50;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={40} x2={-22} y2={20} stroke={pinCol('L1')} strokeWidth={strokeW} />
            <line x1={-20} y1={40} x2={-9} y2={25} stroke={pinCol('L2')} strokeWidth={strokeW} />
            <line x1={20} y1={40} x2={9} y2={25} stroke={pinCol('L3')} strokeWidth={strokeW} />
            <line x1={40} y1={40} x2={22} y2={20} stroke={pinCol('N')} strokeWidth={strokeW} />
            <circle
              cx={0}
              cy={-4}
              r={28}
              fill={running ? 'rgba(34, 197, 94, 0.14)' : bodyFill}
              stroke={running ? '#22c55e' : ink}
              strokeWidth={running ? 2.1 : strokeW}
            />
            <text x={0} y={-2} textAnchor="middle" fill={ink} fontSize={12.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              GS3~
            </text>
            <text x={0} y={12} textAnchor="middle" fill={running ? '#22c55e' : muted} fontSize={8.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              {gMode} · {kva}kVA
            </text>
            {renderVerticalTag(-40, -4)}
          </g>
        );
      }

      // ==================== CONTROL ISOLATION TRANSFORMER ====================
      case 'transformer_1p': {
        const pv = comp.params.transformerPrimaryV ?? 400;
        const sv = comp.params.transformerSecondaryV ?? 230;
        const live = energized && isSimulating;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke={pinCol('P1')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke={pinCol('P2')} strokeWidth={strokeW} />
            <line x1={-20} y1={18} x2={-20} y2={40} stroke={pinCol('S1')} strokeWidth={strokeW} />
            <line x1={20} y1={18} x2={20} y2={40} stroke={pinCol('S2')} strokeWidth={strokeW} />
            <circle cx={0} cy={-10} r={13} fill="none" stroke={live ? '#f97316' : ink} strokeWidth={strokeW} />
            <circle cx={0} cy={10} r={13} fill="none" stroke={live ? '#22c55e' : ink} strokeWidth={strokeW} />
            <text x={22} y={4} fill={muted} fontSize={8} fontFamily="JetBrains Mono, monospace">
              {pv}/{sv}V
            </text>
            {renderVerticalTag(-30, 0)}
          </g>
        );
      }

      // ==================== 24V DC BATTERY ====================
      case 'battery_24v': {
        const closed = comp.params.closed !== false;
        const ah = comp.params.batteryAh ?? 12;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-20} y1={40} x2={-20} y2={8} stroke={pinCol('p24')} strokeWidth={strokeW} />
            <line x1={20} y1={40} x2={20} y2={8} stroke={pinCol('p0')} strokeWidth={strokeW} />
            <line x1={-20} y1={8} x2={-10} y2={8} stroke={pinCol('p24')} strokeWidth={strokeW} />
            <line x1={10} y1={8} x2={20} y2={8} stroke={pinCol('p0')} strokeWidth={strokeW} />
            <line x1={-10} y1={-12} x2={-10} y2={22} stroke={closed && isSimulating ? '#f97316' : ink} strokeWidth={1.8} />
            <line x1={-2} y1={-5} x2={-2} y2={15} stroke={ink} strokeWidth={3} />
            <line x1={4} y1={-12} x2={4} y2={22} stroke={closed && isSimulating ? '#f97316' : ink} strokeWidth={1.8} />
            <line x1={11} y1={-5} x2={11} y2={15} stroke={ink} strokeWidth={3} />
            <text x={-16} y={-15} fill={ink} fontSize={9.5} fontWeight={700}>+</text>
            <text x={10} y={-15} fill={muted} fontSize={9.5} fontWeight={700}>−</text>
            <text x={0} y={-22} textAnchor="middle" fill={tagColor} fontSize={9.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              {formatIecTag(comp.tag)} 24V/{ah}Ah
            </text>
          </g>
        );
      }

      // ==================== WIRE JUNCTION NODE ====================
      case 'junction_node': {
        const jCol = pinCol('T') !== pinFallback ? pinCol('T') : pinCol('L');
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-20} x2={0} y2={20} stroke={jCol} strokeWidth={strokeW} />
            <line x1={-20} y1={0} x2={20} y2={0} stroke={jCol} strokeWidth={strokeW} />
            <circle cx={0} cy={0} r={4} fill={jCol} />
          </g>
        );
      }

      // ==================== 3P MCCB BREAKER ====================
      case 'mccb_3p': {
        const closed = Boolean(comp.params.closed) && !tripped;
        const polesX = [-40, 0, 40];
        const inA = comp.params.ratedCurrent ?? 100;
        const curve = comp.params.tripCurve ?? 'D';
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {polesX.map((px, i) => (
                <g key={px}>
                  <line x1={px} y1={-40} x2={px} y2={-34} stroke={pinCol(['1', '3', '5'][i])} strokeWidth={strokeW} />
                  <line x1={px} y1={34} x2={px} y2={40} stroke={pinCol(['2', '4', '6'][i])} strokeWidth={strokeW} />
                </g>
              ))}
              <rect x={-56} y={-35} width={112} height={70} rx={4} fill="url(#symDarkSlate)" stroke={tripped ? '#ef4444' : '#64748b'} strokeWidth={1.4} />
              {polesX.map((px) => (
                <g key={px}>
                  <circle cx={px} cy={-29} r={3.6} fill="url(#symBrassPin)" />
                  <circle cx={px} cy={29} r={3.6} fill="url(#symBrassPin)" />
                </g>
              ))}
              <rect x={-18} y={-14} width={36} height={28} rx={3} fill="#090d16" stroke="#475569" strokeWidth={1} />
              <rect x={-12} y={closed ? -11 : 1} width={24} height={10} rx={2} fill={tripped ? '#ef4444' : '#334155'} stroke="#94a3b8" strokeWidth={0.8} />
              <text x={-36} y={3} textAnchor="middle" fill="#e2e8f0" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                MCCB
              </text>
              <text x={36} y={3} textAnchor="middle" fill={tripped ? '#ef4444' : '#38bdf8'} fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {tripped ? 'TRIP' : `${inA}A`}
              </text>
              {renderVerticalTag(-66, 0, tripped ? '#ef4444' : undefined)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-48} y1={0} x2={42} y2={0} stroke={tripped ? '#ef4444' : muted} strokeWidth={1.15} strokeDasharray="3 3" />
            {polesX.map((px, i) => {
              const topPin = ['1', '3', '5'][i];
              const botPin = ['2', '4', '6'][i];
              return (
                <g key={px}>
                  <line x1={px} y1={-40} x2={px} y2={-16} stroke={pinCol(topPin)} strokeWidth={strokeW} />
                  <line x1={px} y1={16} x2={px} y2={40} stroke={pinCol(botPin)} strokeWidth={strokeW} />
                  <rect x={px - 4.5} y={-19} width={9} height={6} fill="none" stroke={tripped ? '#ef4444' : ink} strokeWidth={1.35} />
                  {closed ? (
                    <line x1={px} y1={-13} x2={px} y2={16} stroke={pinCol(topPin)} strokeWidth={2} />
                  ) : (
                    <line x1={px} y1={16} x2={px - 12} y2={-12} stroke={tripped ? '#ef4444' : ink} strokeWidth={strokeW} />
                  )}
                </g>
              );
            })}
            {renderVerticalTag(-58, 0, tripped ? '#ef4444' : undefined)}
            <text x={52} y={4} fill={tripped ? '#ef4444' : muted} fontSize={8.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              {tripped ? 'TRIP' : `${curve}${inA}`}
            </text>
          </g>
        );
      }

      // ==================== 4P RCCB BREAKER ====================
      case 'rccb_4p': {
        const closed = Boolean(comp.params.closed) && !tripped;
        const poles = [
          { x: -60, t: '1', b: '2' },
          { x: -20, t: '3', b: '4' },
          { x: 20, t: '5', b: '6' },
          { x: 60, t: 'N1', b: 'N2' },
        ];
        const ma = comp.params.residualCurrentMa ?? 30;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {poles.map((p) => (
                <g key={p.t}>
                  <line x1={p.x} y1={-40} x2={p.x} y2={-33} stroke={pinCol(p.t)} strokeWidth={strokeW} />
                  <line x1={p.x} y1={33} x2={p.x} y2={40} stroke={pinCol(p.b)} strokeWidth={strokeW} />
                </g>
              ))}
              <rect x={-74} y={-34} width={148} height={68} rx={4} fill="url(#symDinWhite)" stroke={tripped ? '#ef4444' : '#64748b'} strokeWidth={1.3} />
              {poles.map((p) => (
                <g key={p.t}>
                  <circle cx={p.x} cy={-27.5} r={3} fill="url(#symMetalSilver)" stroke="#1e293b" strokeWidth={0.8} />
                  <circle cx={p.x} cy={27.5} r={3} fill="url(#symMetalSilver)" stroke="#1e293b" strokeWidth={0.8} />
                </g>
              ))}
              {/* Blue/Yellow Test Button + Linked Handle */}
              <rect x={46} y={-14} width={20} height={12} rx={2} fill="#2563eb" />
              <text x={56} y={-5.5} textAnchor="middle" fill="#ffffff" fontSize={7} fontWeight={800}>T</text>
              <rect x={-66} y={closed ? -6 : 6} width={104} height={10} rx={2.5} fill={tripped ? '#ef4444' : '#0f172a'} />
              <text x={-14} y={19} textAnchor="middle" fill="#0f172a" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                RCCB · {ma}mA
              </text>
              {renderVerticalTag(-84, 0, tripped ? '#ef4444' : undefined)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-66} y1={0} x2={64} y2={0} stroke={tripped ? '#ef4444' : muted} strokeWidth={1.15} strokeDasharray="3 3" />
            <ellipse cx={0} cy={25} rx={66} ry={5.5} fill="none" stroke={tripped ? '#ef4444' : muted} strokeWidth={1.2} strokeDasharray="3 2" />
            {poles.map((p) => (
              <g key={p.t}>
                <line x1={p.x} y1={-40} x2={p.x} y2={-15} stroke={pinCol(p.t)} strokeWidth={strokeW} />
                <line x1={p.x} y1={15} x2={p.x} y2={40} stroke={pinCol(p.b)} strokeWidth={strokeW} />
                <line x1={p.x - 3.5} y1={-18.5} x2={p.x + 3.5} y2={-11.5} stroke={pinCol(p.t)} strokeWidth={1.35} />
                <line x1={p.x + 3.5} y1={-18.5} x2={p.x - 3.5} y2={-11.5} stroke={pinCol(p.t)} strokeWidth={1.35} />
                {closed ? (
                  <line x1={p.x} y1={-15} x2={p.x} y2={15} stroke={pinCol(p.t)} strokeWidth={1.9} />
                ) : (
                  <line x1={p.x} y1={15} x2={p.x - 11} y2={-12} stroke={tripped ? '#ef4444' : ink} strokeWidth={strokeW} />
                )}
              </g>
            ))}
            {renderVerticalTag(-76, 0, tripped ? '#ef4444' : undefined)}
            <text x={72} y={4} fill={tripped ? '#ef4444' : muted} fontSize={8.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
              {tripped ? 'TRIP' : `Δ${ma}mA`}
            </text>
          </g>
        );
      }

      // ==================== STAR-DELTA TIMER (Y-Δ) ====================
      case 'timer_star_delta': {
        const delay = comp.params.delaySeconds ?? 6;
        const elapsed = runtime?.timerElapsed ?? 0;
        const starOn = Boolean(runtime?.starClosed) && isSimulating;
        const deltaOn = Boolean(runtime?.deltaClosed) && isSimulating;
        const deadTime = Boolean(runtime?.inDeadTime) && isSimulating;
        const borderC = deltaOn ? '#22c55e' : starOn ? '#38bdf8' : energized && isSimulating ? '#f59e0b' : ink;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-40} y1={-40} x2={-40} y2={-32} stroke={pinCol('A1')} strokeWidth={strokeW} />
              <line x1={-40} y1={32} x2={-40} y2={40} stroke={pinCol('A2')} strokeWidth={strokeW} />
              <line x1={20} y1={-40} x2={20} y2={-32} stroke={pinCol('17')} strokeWidth={strokeW} />
              <line x1={0} y1={32} x2={0} y2={40} stroke={pinCol('18')} strokeWidth={strokeW} />
              <line x1={40} y1={32} x2={40} y2={40} stroke={pinCol('28')} strokeWidth={strokeW} />
              <rect x={-52} y={-32} width={104} height={64} rx={4} fill="url(#symDinWhite)" stroke={borderC} strokeWidth={1.3} />
              <rect x={-44} y={-18} width={88} height={36} rx={2.5} fill="#090d16" />
              <text x={-18} y={4} textAnchor="middle" fill="#38bdf8" fontSize={10} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                Y-Δ {delay}s
              </text>
              <text x={24} y={4} textAnchor="middle" fill={deltaOn ? '#22c55e' : starOn ? '#38bdf8' : '#f59e0b'} fontSize={10} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {deadTime ? 'WAIT' : deltaOn ? 'Δ' : starOn ? 'Y' : `${elapsed.toFixed(0)}s`}
              </text>
              {renderVerticalTag(-62, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={-40} x2={-40} y2={-16} stroke={pinCol('A1')} strokeWidth={strokeW} />
            <line x1={-40} y1={16} x2={-40} y2={40} stroke={pinCol('A2')} strokeWidth={strokeW} />
            <line x1={20} y1={-40} x2={20} y2={-16} stroke={pinCol('17')} strokeWidth={strokeW} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={pinCol('18')} strokeWidth={strokeW} />
            <line x1={40} y1={16} x2={40} y2={40} stroke={pinCol('28')} strokeWidth={strokeW} />
            <rect x={-52} y={-16} width={104} height={32} fill={bodyFill} stroke={borderC} strokeWidth={strokeW} />
            <line x1={-16} y1={-16} x2={-16} y2={16} stroke={borderC} strokeWidth={1.2} />
            <text x={-34} y={3.5} textAnchor="middle" fill={ink} fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              Y-Δ
            </text>
            <text x={18} y={-1} textAnchor="middle" fill={deltaOn ? '#22c55e' : starOn ? '#38bdf8' : deadTime ? '#f59e0b' : ink} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {deadTime ? 'WAIT' : deltaOn ? 'Δ' : starOn ? 'Y' : `${delay}s`}
            </text>
            <text x={18} y={10} textAnchor="middle" fill={muted} fontSize={7.8} fontFamily="JetBrains Mono, monospace">
              {isSimulating && energized ? `${elapsed.toFixed(1)}s` : `${comp.params.deadTimeMs ?? 100}ms`}
            </text>
            {renderVerticalTag(-62, 0)}
          </g>
        );
      }

      // ==================== 3-PHASE SOFT STARTER ====================
      case 'soft_starter': {
        const running = Boolean(runtime?.softStarterRunning) && isSimulating;
        const pct = Math.round(runtime?.softStarterPercent ?? 0);
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-40} y1={-40} x2={-40} y2={-34} stroke={pinCol('L1')} strokeWidth={strokeW} />
              <line x1={0} y1={-40} x2={0} y2={-34} stroke={pinCol('L2')} strokeWidth={strokeW} />
              <line x1={40} y1={-40} x2={40} y2={-34} stroke={pinCol('L3')} strokeWidth={strokeW} />
              <line x1={-40} y1={34} x2={-40} y2={40} stroke={pinCol('T1')} strokeWidth={strokeW} />
              <line x1={0} y1={34} x2={0} y2={40} stroke={pinCol('T2')} strokeWidth={strokeW} />
              <line x1={40} y1={34} x2={40} y2={40} stroke={pinCol('T3')} strokeWidth={strokeW} />
              <line x1={52} y1={-20} x2={60} y2={-20} stroke={pinCol('RUN')} strokeWidth={strokeW} />
              <line x1={52} y1={20} x2={60} y2={20} stroke={pinCol('COM')} strokeWidth={strokeW} />
              <rect x={-52} y={-35} width={104} height={70} rx={4} fill="url(#symDarkSlate)" stroke={running ? '#38bdf8' : '#64748b'} strokeWidth={1.3} />
              <rect x={-44} y={-22} width={88} height={44} rx={2.5} fill="#090d16" />
              <text x={0} y={-3} textAnchor="middle" fill={running ? '#22c55e' : '#38bdf8'} fontSize={12} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {isSimulating ? `${pct}% V` : 'SOFT START'}
              </text>
              <rect x={-36} y={7} width={72} height={6} rx={2} fill="#1e293b" />
              <rect x={-36} y={7} width={(pct / 100) * 72} height={6} rx={2} fill="#38bdf8" />
              {renderVerticalTag(-62, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-40} y1={-40} x2={-40} y2={-26} stroke={pinCol('L1')} strokeWidth={strokeW} />
            <line x1={0} y1={-40} x2={0} y2={-26} stroke={pinCol('L2')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={40} y2={-26} stroke={pinCol('L3')} strokeWidth={strokeW} />
            <line x1={-40} y1={26} x2={-40} y2={40} stroke={pinCol('T1')} strokeWidth={strokeW} />
            <line x1={0} y1={26} x2={0} y2={40} stroke={pinCol('T2')} strokeWidth={strokeW} />
            <line x1={40} y1={26} x2={40} y2={40} stroke={pinCol('T3')} strokeWidth={strokeW} />
            <line x1={50} y1={-20} x2={60} y2={-20} stroke={pinCol('RUN')} strokeWidth={strokeW} />
            <line x1={50} y1={20} x2={60} y2={20} stroke={pinCol('COM')} strokeWidth={strokeW} />
            <rect
              x={-50}
              y={-26}
              width={100}
              height={52}
              fill={bodyFill}
              stroke={running ? '#38bdf8' : ink}
              strokeWidth={strokeW}
            />
            <polygon points="-28,-8 -16,-8 -22,6" fill="none" stroke={running ? '#38bdf8' : inkSoft} strokeWidth={1.4} />
            <polygon points="-14,6 -2,6 -8,-8" fill="none" stroke={running ? '#38bdf8' : inkSoft} strokeWidth={1.4} />
            <text x={20} y={-2} textAnchor="middle" fill={running ? '#22c55e' : ink} fontSize={10.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {isSimulating ? `${pct}%V` : 'SOFT'}
            </text>
            <text x={20} y={11} textAnchor="middle" fill={muted} fontSize={8} fontFamily="JetBrains Mono, monospace">
              {running ? (pct >= 100 ? 'BYPASS' : 'RAMP') : 'START'}
            </text>
            {renderVerticalTag(-60, 0)}
          </g>
        );
      }

      // ==================== AUTOMATIC TRANSFER SWITCH (ATS 3P) ====================
      case 'ats_switch': {
        const src = runtime?.atsActiveSource ?? 'OFF';
        const cd = runtime?.atsCountdown ?? 0;
        const borderC = isSimulating ? (src === 'MAINS' ? '#22c55e' : src === 'GEN' ? '#f59e0b' : ink) : ink;
        if (realisticHardware) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              <line x1={-80} y1={-40} x2={-80} y2={-34} stroke={pinCol('M1')} strokeWidth={strokeW} />
              <line x1={-60} y1={-40} x2={-60} y2={-34} stroke={pinCol('M2')} strokeWidth={strokeW} />
              <line x1={-40} y1={-40} x2={-40} y2={-34} stroke={pinCol('M3')} strokeWidth={strokeW} />
              <line x1={40} y1={-40} x2={40} y2={-34} stroke={pinCol('G1')} strokeWidth={strokeW} />
              <line x1={60} y1={-40} x2={60} y2={-34} stroke={pinCol('G2')} strokeWidth={strokeW} />
              <line x1={80} y1={-40} x2={80} y2={-34} stroke={pinCol('G3')} strokeWidth={strokeW} />
              <line x1={-40} y1={34} x2={-40} y2={40} stroke={pinCol('O1')} strokeWidth={strokeW} />
              <line x1={0} y1={34} x2={0} y2={40} stroke={pinCol('O2')} strokeWidth={strokeW} />
              <line x1={40} y1={34} x2={40} y2={40} stroke={pinCol('O3')} strokeWidth={strokeW} />
              <rect x={-88} y={-35} width={176} height={70} rx={5} fill="url(#symDarkSlate)" stroke={borderC} strokeWidth={1.4} />
              <rect x={-82} y={-28} width={164} height={56} rx={3} fill="url(#symDinWhite)" />
              <rect x={-34} y={-22} width={68} height={24} rx={2.5} fill="#090d16" />
              <text x={0} y={-6} textAnchor="middle" fill={src === 'MAINS' ? '#22c55e' : src === 'GEN' ? '#f59e0b' : '#38bdf8'} fontSize={9.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {cd > 0 && isSimulating ? `T-${cd.toFixed(1)}s` : `ATS: ${src}`}
              </text>
              <circle cx={-58} cy={0} r={11} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.2} />
              <line x1={-64} y1={0} x2={-52} y2={0} stroke="#fef08a" strokeWidth={3} transform={src === 'MAINS' ? 'rotate(-35 -58 0)' : src === 'GEN' ? 'rotate(35 -58 0)' : ''} />
              <circle cx={58} cy={-8} r={4} fill={src === 'MAINS' && isSimulating ? '#22c55e' : '#94a3b8'} />
              <circle cx={58} cy={8} r={4} fill={src === 'GEN' && isSimulating ? '#f59e0b' : '#94a3b8'} />
              {renderVerticalTag(-98, 0)}
            </g>
          );
        }
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={-80} y1={-40} x2={-80} y2={-26} stroke={pinCol('M1')} strokeWidth={strokeW} />
            <line x1={-60} y1={-40} x2={-60} y2={-26} stroke={pinCol('M2')} strokeWidth={strokeW} />
            <line x1={-40} y1={-40} x2={-40} y2={-26} stroke={pinCol('M3')} strokeWidth={strokeW} />
            <line x1={40} y1={-40} x2={40} y2={-26} stroke={pinCol('G1')} strokeWidth={strokeW} />
            <line x1={60} y1={-40} x2={60} y2={-26} stroke={pinCol('G2')} strokeWidth={strokeW} />
            <line x1={80} y1={-40} x2={80} y2={-26} stroke={pinCol('G3')} strokeWidth={strokeW} />
            <line x1={-40} y1={26} x2={-40} y2={40} stroke={pinCol('O1')} strokeWidth={strokeW} />
            <line x1={0} y1={26} x2={0} y2={40} stroke={pinCol('O2')} strokeWidth={strokeW} />
            <line x1={40} y1={26} x2={40} y2={40} stroke={pinCol('O3')} strokeWidth={strokeW} />
            <rect x={-86} y={-26} width={172} height={52} fill={bodyFill} stroke={borderC} strokeWidth={strokeW} />
            <text x={-58} y={-12} textAnchor="middle" fill={src === 'MAINS' && isSimulating ? '#22c55e' : muted} fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              MAINS
            </text>
            <text x={58} y={-12} textAnchor="middle" fill={src === 'GEN' && isSimulating ? '#f59e0b' : muted} fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              GEN
            </text>
            <circle cx={-28} cy={1} r={3} fill={src === 'MAINS' && isSimulating ? '#22c55e' : muted} />
            <circle cx={28} cy={1} r={3} fill={src === 'GEN' && isSimulating ? '#f59e0b' : muted} />
            <circle cx={0} cy={14} r={3} fill={src !== 'OFF' && isSimulating ? '#38bdf8' : muted} />
            <line
              x1={0}
              y1={14}
              x2={src === 'MAINS' ? -28 : src === 'GEN' ? 28 : 0}
              y2={1}
              stroke={borderC}
              strokeWidth={2}
            />
            <text x={0} y={-5} textAnchor="middle" fill={ink} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {cd > 0 && isSimulating ? `T-${cd.toFixed(1)}s` : `ATS · ${src}`}
            </text>
            {renderVerticalTag(-96, 0)}
          </g>
        );
      }

      // ==================== RESISTOR ====================
      case 'resistor_1p': {
        const ohm = comp.params.resistanceOhm ?? 1000;
        const ma = runtime?.resistorCurrentMa ?? 0;
        const ohmTxt = ohm >= 1000 ? `${(ohm / 1000).toFixed(1)}kΩ` : `${ohm}Ω`;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-15} stroke={pinCol('1')} strokeWidth={strokeW} />
            <line x1={0} y1={15} x2={0} y2={40} stroke={pinCol('2')} strokeWidth={strokeW} />
            {isAnsi ? (
              <path d="M 0 -15 L 6 -11 L -6 -5 L 6 0 L -6 5 L 6 11 L 0 15" fill="none" stroke={energized && isSimulating ? '#f59e0b' : ink} strokeWidth={strokeW} />
            ) : (
              <rect x={-7} y={-15} width={14} height={30} fill={bodyFill} stroke={energized && isSimulating ? '#f59e0b' : ink} strokeWidth={strokeW} />
            )}
            <text x={12} y={4} fill={energized && isSimulating ? '#f59e0b' : muted} fontSize={8.5} fontFamily="JetBrains Mono, monospace">
              {isSimulating && ma > 0 ? `${ma.toFixed(1)}mA` : ohmTxt}
            </text>
            {renderVerticalTag(-18, 0)}
          </g>
        );
      }

      // ==================== CAPACITOR ====================
      case 'capacitor_1p': {
        const uf = comp.params.capacitanceUf ?? 100;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-5} stroke={pinCol('1')} strokeWidth={strokeW} />
            <line x1={0} y1={5} x2={0} y2={40} stroke={pinCol('2')} strokeWidth={strokeW} />
            <line x1={-12} y1={-5} x2={12} y2={-5} stroke={energized && isSimulating ? '#38bdf8' : ink} strokeWidth={2.2} />
            <line x1={-12} y1={5} x2={12} y2={5} stroke={energized && isSimulating ? '#38bdf8' : ink} strokeWidth={2.2} />
            <text x={16} y={4} fill={muted} fontSize={8.5} fontFamily="JetBrains Mono, monospace">
              {uf}µF
            </text>
            {renderVerticalTag(-21, 0)}
          </g>
        );
      }

      // ==================== DIODE ====================
      case 'diode_1p': {
        const cond = Boolean(runtime?.diodeConducting) && isSimulating;
        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            <line x1={0} y1={-40} x2={0} y2={-11} stroke={pinCol('A')} strokeWidth={strokeW} />
            <line x1={0} y1={11} x2={0} y2={40} stroke={pinCol('K')} strokeWidth={strokeW} />
            <polygon
              points="-10,-11 10,-11 0,9"
              fill={cond ? 'rgba(34, 197, 94, 0.30)' : bodyFill}
              stroke={cond ? '#22c55e' : ink}
              strokeWidth={strokeW}
            />
            <line x1={-10} y1={10} x2={10} y2={10} stroke={cond ? '#22c55e' : ink} strokeWidth={2} />
            {renderVerticalTag(-20, 0)}
          </g>
        );
      }

      // ==================== UNIVERSAL 2D LIBRARY SYMBOL ====================
      case 'generic_symbol': {
        const beh = comp.params.genericBehavior ?? 'pass';
        const code = comp.params.customIecCode || comp.tag;
        const boxW = Math.max(52, width - 24);
        const boxH = 36;
        const halfW = boxW / 2;
        const halfH = boxH / 2;
        const strokeColor = energized && isSimulating ? '#22c55e' : isClosed && beh.startsWith('switch') && isSimulating ? '#38bdf8' : ink;
        const safeCustomSvg = comp.params.customSvgMarkup
          ? sanitizeCustomSvgMarkup(comp.params.customSvgMarkup)
          : '';

        if (safeCustomSvg) {
          return (
            <g strokeLinecap="round" strokeLinejoin="round">
              {pins.map((p) => (
                <line
                  key={p.id}
                  x1={p.dx}
                  y1={p.dy}
                  x2={p.dx}
                  y2={p.dy < 0 ? -24 : 24}
                  stroke={pinCol(p.id)}
                  strokeWidth={strokeW}
                />
              ))}
              <g
                transform="translate(-32, -32)"
                color={strokeColor}
                stroke={strokeColor}
                dangerouslySetInnerHTML={{ __html: safeCustomSvg }}
              />
              {renderVerticalTag(-halfW - 10, 0)}
            </g>
          );
        }

        if (pins.length === 2 && pins[0].dx === 0 && pins[1].dx === 0) {
          const topC = pinCol(pins[0].id);
          const botC = pinCol(pins[1].id);

          if (beh === 'switch_no' || beh === 'switch_nc') {
            return (
              <g strokeLinecap="round" strokeLinejoin="round">
                <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
                <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
                {isAnsi ? (
                  <>
                    <line x1={-8} y1={-7} x2={8} y2={-7} stroke={topC} strokeWidth={strokeW} />
                    <line x1={-8} y1={7} x2={8} y2={7} stroke={botC} strokeWidth={strokeW} />
                    {isClosed && (
                      <line
                        x1={beh === 'switch_nc' ? -7 : 0}
                        y1={beh === 'switch_nc' ? 9 : -7}
                        x2={beh === 'switch_nc' ? 7 : 0}
                        y2={beh === 'switch_nc' ? -9 : 7}
                        stroke={topC}
                        strokeWidth={1.9}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {beh === 'switch_nc' && <line x1={0} y1={-14} x2={8} y2={-14} stroke={topC} strokeWidth={strokeW} />}
                    {isClosed ? (
                      <line x1={0} y1={14} x2={beh === 'switch_nc' ? 7 : 0} y2={-14} stroke={topC} strokeWidth={1.9} />
                    ) : (
                      <line x1={0} y1={14} x2={beh === 'switch_nc' ? 14 : -11} y2={-12} stroke={ink} strokeWidth={strokeW} />
                    )}
                  </>
                )}
                {renderVerticalTag(-20, 0)}
              </g>
            );
          }

          if (beh === 'meter') {
            return (
              <g strokeLinecap="round" strokeLinejoin="round">
                <line x1={0} y1={-40} x2={0} y2={-14} stroke={topC} strokeWidth={strokeW} />
                <line x1={0} y1={14} x2={0} y2={40} stroke={botC} strokeWidth={strokeW} />
                <circle cx={0} cy={0} r={14} fill={bodyFill} stroke={energized && isSimulating ? '#22c55e' : ink} strokeWidth={strokeW} />
                <text x={0} y={3.5} textAnchor="middle" fill={energized && isSimulating ? '#22c55e' : ink} fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {isSimulating && runtime?.measuredVoltage ? `${runtime.measuredVoltage}V` : code.slice(0, 3)}
                </text>
                {renderVerticalTag(-24, 0)}
              </g>
            );
          }
        }

        return (
          <g strokeLinecap="round" strokeLinejoin="round">
            {pins.map((p) => {
              const col = pinCol(p.id);
              const edgeY = p.dy < 0 ? -halfH : halfH;
              return (
                <line
                  key={p.id}
                  x1={p.dx}
                  y1={p.dy}
                  x2={p.dx}
                  y2={edgeY}
                  stroke={col}
                  strokeWidth={strokeW}
                />
              );
            })}
            <rect
              x={-halfW}
              y={-halfH}
              width={boxW}
              height={boxH}
              fill={energized && isSimulating ? 'rgba(34, 197, 94, 0.16)' : bodyPanelFill}
              stroke={strokeColor}
              strokeWidth={strokeW}
            />
            <text
              x={0}
              y={-1}
              textAnchor="middle"
              fill={energized && isSimulating ? '#22c55e' : ink}
              fontSize={9.5}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {code.slice(0, 8)}
            </text>
            <text
              x={0}
              y={10}
              textAnchor="middle"
              fill={muted}
              fontSize={7.5}
              fontFamily="JetBrains Mono, monospace"
            >
              {(comp.params.customLabelEn || comp.params.customLabelAr || '').slice(0, 11)}
            </text>
            {renderVerticalTag(-halfW - 10, 0)}
          </g>
        );
      }

      default:
        return null;
    }
  };

  const boxW = rot === 90 || rot === 270 ? height : width;
  const boxH = rot === 90 || rot === 270 ? width : height;

  return (
    <g
      transform={`translate(${comp.x}, ${comp.y})`}
      className={
        wireMode
          ? 'cursor-crosshair'
          : isInteractiveInSim
            ? 'cursor-pointer'
            : isSimulating
              ? 'cursor-default'
              : 'cursor-grab active:cursor-grabbing'
      }
      onPointerDown={(e) => onCompPointerDown(comp, e)}
      onPointerUp={(e) => onCompPointerUp(comp, e)}
      onClick={(e) => onCompClick(comp, e)}
    >
      {/* Generous invisible hit area */}
      <rect
        x={-boxW / 2 - 8}
        y={-boxH / 2 - 4}
        width={boxW + 16}
        height={boxH + 8}
        fill="transparent"
      />

      {/* Clean dashed selection frame */}
      {isSelected && (
        <rect
          x={-boxW / 2 - 10}
          y={-boxH / 2 - 6}
          width={boxW + 20}
          height={boxH + 12}
          rx={4}
          fill={isLight ? 'rgba(2, 132, 199, 0.06)' : 'rgba(130, 207, 160, 0.07)'}
          stroke={isLight ? '#0284c7' : '#82cfa0'}
          strokeWidth={1.25}
          strokeDasharray="4 3"
        />
      )}

      {/* Main 2D Symbol Geometry */}
      <g transform={bodyTransform}>{renderSymbolBody()}</g>

      {/* Optional graphical subtitle below component */}
      {comp.customSubtitle && (
        <text
          x={0}
          y={boxH / 2 + 14}
          textAnchor="middle"
          fill={muted}
          fontSize={8.5}
          fontFamily="JetBrains Mono, monospace"
          pointerEvents="none"
        >
          {comp.customSubtitle}
        </text>
      )}

      {/* Diagnostic Error / Warning indicator badge */}
      {diagnosticSeverity && (
        <g transform={`translate(${boxW / 2 + 2}, ${-boxH / 2 - 2})`} pointerEvents="none">
          <circle
            cx={0}
            cy={0}
            r={6.5}
            fill={diagnosticSeverity === 'error' ? '#ef4444' : '#f59e0b'}
            stroke={bodyFill}
            strokeWidth={1.4}
          />
          <text x={0} y={3} textAnchor="middle" fill="#ffffff" fontSize={8.5} fontWeight={800}>
            !
          </text>
        </g>
      )}

      {/* Signature Simurelay Hollow Square Terminal Pins + Mint IEC Terminal Numbers */}
      {pins.map((pin) => {
        const pos = transformLocalOffset(pin.dx, pin.dy, rot, comp.flipX, comp.flipY);
        const displayLabel = comp.customPinLabels?.[pin.id] ?? pin.label;
        const isStart =
          activeWireStart?.compId === comp.id && activeWireStart?.pinId === pin.id;
        const isConnected = connectedPins?.has(`${comp.id}:${pin.id}`) ?? false;
        const pCol = pinCol(pin.id);
        const highlightUnused = showUnusedTerminals && !isConnected;
        const sqSize = wireMode ? 8.5 : isSelected ? 6.5 : 4.8;
        const halfSq = sqSize / 2;

        return (
          <g key={pin.id} transform={`translate(${pos.dx}, ${pos.dy})`}>
            {showTerminals && displayLabel && (
              <text
                x={6.5}
                y={pos.dy < 0 ? 4 : pos.dy > 0 ? 2 : -6}
                textAnchor="start"
                fill={highlightUnused ? '#f59e0b' : pinLabelColor}
                fontSize={8.2}
                fontWeight={600}
                fontFamily="JetBrains Mono, monospace"
                pointerEvents="none"
              >
                {displayLabel}
              </text>
            )}
            {highlightUnused && (
              <circle
                cx={0}
                cy={0}
                r={7}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={1.15}
                strokeDasharray="2.5 2"
                pointerEvents="none"
              />
            )}
            {/* Hollow square CAD terminal pin (Simurelay signature) */}
            <rect
              x={-halfSq}
              y={-halfSq}
              width={sqSize}
              height={sqSize}
              fill={
                isStart
                  ? '#38bdf8'
                  : wireMode
                    ? isConnected
                      ? '#38bdf8'
                      : bodyFill
                    : bodyFill
              }
              stroke={
                isStart
                  ? '#ffffff'
                  : highlightUnused
                    ? '#f59e0b'
                    : wireMode
                      ? '#38bdf8'
                      : isSelected
                        ? tagColor
                        : isSimulating
                          ? pCol
                          : inkSoft
              }
              strokeWidth={wireMode || isStart ? 1.6 : 1.15}
              pointerEvents="none"
            />
            {/* Generous invisible touch/mouse hit target for reliable mobile wiring & probing */}
            <circle
              cx={0}
              cy={0}
              r={wireMode ? 15 : 10}
              fill="transparent"
              className={wireMode ? 'cursor-crosshair' : ''}
              onMouseEnter={() =>
                onPinHover?.({
                  compId: comp.id,
                  pinId: pin.id,
                  label: displayLabel || pin.id,
                  x: comp.x + pos.dx,
                  y: comp.y + pos.dy,
                })
              }
              onMouseLeave={() => onPinHover?.(null)}
              onPointerDown={(e) => {
                if (wireMode && e.isPrimary) {
                  e.stopPropagation();
                }
              }}
              onClick={(e) => {
                if (wireMode) {
                  e.stopPropagation();
                  onPinClick(comp.id, pin.id, e);
                }
              }}
            />
          </g>
        );
      })}
    </g>
  );
});

SymbolRenderer.displayName = 'SymbolRenderer';
