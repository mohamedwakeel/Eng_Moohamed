import React from 'react';
import { sanitizeCustomSvgMarkup } from '../library/customComponents';
import { LibraryComponentRecord } from '../library/types';
import { CanvasTheme, ComponentType, DrawingStandard } from '../sim/types';

interface LibraryThumbnailProps {
  record: LibraryComponentRecord;
  standard?: DrawingStandard;
  theme?: CanvasTheme;
  className?: string;
  showCode?: boolean;
  accentColor?: string;
  bare?: boolean;
}

/**
 * Pure 2D Vector Electrical Engineering Symbol Renderer
 * Strictly adheres to IEC 60617 (when standard === 'IEC') or ANSI/IEEE (when standard === 'ANSI').
 * Zero 3D visuals and zero realistic hardware photos.
 */
export const LibraryThumbnail: React.FC<LibraryThumbnailProps> = ({
  record,
  standard = 'IEC',
  theme = 'dark',
  className = 'w-16 h-16',
  showCode = true,
  accentColor,
  bare = false,
}) => {
  const isLight = theme === 'light';
  const ink = isLight ? '#0f172a' : '#f1f5f9';
  const muted = isLight ? '#64748b' : '#94a3b8';
  const bg = isLight ? '#ffffff' : '#131820';
  const grid = isLight ? '#e2e8f0' : '#1f2836';
  const accent = accentColor ?? (isLight ? '#0284c7' : '#38bdf8');
  const isAnsi = standard === 'ANSI';

  const nameLower = `${record.nameEn} ${record.nameAr} ${record.iecSymbolKind} ${record.iecCode}`.toLowerCase();
  const archetype = record.model3d.archetype;

  const renderSymbol = () => {
    // 0a. Custom user SVG vector symbol (sanitized)
    if (record.customSvgMarkup) {
      const safeMarkup = sanitizeCustomSvgMarkup(record.customSvgMarkup);
      if (safeMarkup) {
        return <g stroke={accent} color={accent} fill="none" dangerouslySetInnerHTML={{ __html: safeMarkup }} />;
      }
    }

    // 0. Dedicated Grounding / Earthing & Power Rail Terminals
    if (
      nameLower.includes('earth') ||
      nameLower.includes('ground') ||
      nameLower.includes('تأريض') ||
      nameLower.includes('أرضي') ||
      record.iecCode === 'PE'
    ) {
      return (
        <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
          <line x1={32} y1={10} x2={32} y2={36} />
          <line x1={16} y1={36} x2={48} y2={36} stroke={accent} strokeWidth={2.3} />
          <line x1={21} y1={43} x2={43} y2={43} stroke={accent} strokeWidth={2} />
          <line x1={26} y1={50} x2={38} y2={50} stroke={accent} strokeWidth={1.8} />
        </g>
      );
    }

    if (
      nameLower.includes('battery') ||
      nameLower.includes('ups') ||
      nameLower.includes('بطارية')
    ) {
      return (
        <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
          <line x1={32} y1={8} x2={32} y2={24} />
          <line x1={16} y1={24} x2={48} y2={24} stroke={accent} strokeWidth={2.2} />
          <line x1={24} y1={31} x2={40} y2={31} strokeWidth={3.2} />
          <line x1={16} y1={38} x2={48} y2={38} stroke={accent} strokeWidth={2.2} />
          <line x1={24} y1={45} x2={40} y2={45} strokeWidth={3.2} />
          <line x1={32} y1={45} x2={32} y2={56} />
          <text x={50} y={22} fill={accent} stroke="none" fontSize={9} fontWeight={700}>+</text>
        </g>
      );
    }

    if (
      nameLower.includes('generator') ||
      nameLower.includes('مولد')
    ) {
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={22} y1={6} x2={25} y2={18} />
          <line x1={32} y1={6} x2={32} y2={16} />
          <line x1={42} y1={6} x2={39} y2={18} />
          <circle cx={32} cy={35} r={16} stroke={accent} strokeWidth={2.2} />
          <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            G
          </text>
          <text x={32} y={46} textAnchor="middle" fill={accent} stroke="none" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            3~
          </text>
        </g>
      );
    }

    // 1. Pushbuttons, Switches & Contacts
    if (
      archetype === 'pushbutton' ||
      archetype === 'estop' ||
      archetype === 'selector' ||
      archetype === 'limit_switch'
    ) {
      const isNc =
        archetype === 'estop' ||
        nameLower.includes('nc') ||
        nameLower.includes('stop') ||
        nameLower.includes('break') ||
        nameLower.includes('إيقاف') ||
        nameLower.includes('طوارئ');

      if (isAnsi) {
        return (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={8} y1={34} x2={24} y2={34} />
            <line x1={40} y1={34} x2={56} y2={34} />
            <circle cx={24} cy={34} r={2.2} fill={ink} />
            <circle cx={40} cy={34} r={2.2} fill={ink} />
            {isNc ? (
              <line x1={22} y1={38} x2={42} y2={38} stroke={accent} strokeWidth={2.3} />
            ) : (
              <line x1={22} y1={26} x2={42} y2={26} stroke={accent} strokeWidth={2.3} />
            )}
            <line x1={32} y1={isNc ? 38 : 26} x2={32} y2={14} strokeWidth={1.7} />
            {archetype === 'estop' ? (
              <path d="M 22 14 A 10 8 0 0 1 42 14 Z" fill="#ef4444" stroke="#ef4444" strokeWidth={1.5} />
            ) : archetype === 'limit_switch' ? (
              <circle cx={32} cy={11} r={3.8} stroke={accent} />
            ) : archetype === 'selector' ? (
              <path d="M 24 14 L 40 14 M 28 10 L 36 18" stroke={accent} />
            ) : (
              <line x1={24} y1={14} x2={40} y2={14} stroke={accent} strokeWidth={2.3} />
            )}
          </g>
        );
      }

      // IEC 60617 Switch / Pushbutton
      return (
        <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
          <line x1={37} y1={7} x2={37} y2={22} />
          <line x1={37} y1={42} x2={37} y2={57} />
          {isNc ? (
            <>
              <line x1={37} y1={22} x2={45} y2={22} stroke={accent} />
              <line x1={37} y1={42} x2={43} y2={20} stroke={accent} />
            </>
          ) : (
            <line x1={37} y1={42} x2={26} y2={23} stroke={accent} />
          )}
          <line x1={18} y1={32} x2={33} y2={32} stroke={muted} strokeWidth={1.3} strokeDasharray="3 2" />
          {archetype === 'estop' ? (
            <path d="M 18 24 A 8 8 0 0 0 18 40 Z" fill="#ef4444" stroke="#ef4444" strokeWidth={1.5} />
          ) : archetype === 'limit_switch' ? (
            <circle cx={14} cy={32} r={4.5} stroke={accent} />
          ) : archetype === 'selector' ? (
            <path d="M 10 26 L 18 32 L 10 38" stroke={accent} />
          ) : (
            <path d="M 18 25 L 12 25 L 12 39 L 18 39" />
          )}
        </g>
      );
    }

    // 2. Circuit Breakers, Fuses & Protection
    if (archetype === 'din_breaker') {
      const isFuse = nameLower.includes('fuse') || nameLower.includes('فيوز') || nameLower.includes('مصهر');
      const isOverload = nameLower.includes('overload') || nameLower.includes('thermal') || nameLower.includes('أوفرلود');
      const poles = record.model3d.poles && record.model3d.poles >= 3 ? 3 : 1;

      if (isFuse) {
        return isAnsi ? (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={32} y1={6} x2={32} y2={18} />
            <path d="M 32 18 C 40 21, 40 28, 32 32 C 24 36, 24 43, 32 46" stroke={accent} strokeWidth={2.3} />
            <line x1={32} y1={46} x2={32} y2={58} />
          </g>
        ) : (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={58} />
            <rect x={25} y={18} width={14} height={28} fill="none" stroke={accent} strokeWidth={2.2} />
          </g>
        );
      }

      if (isOverload) {
        const xs = poles === 3 ? [18, 32, 46] : [32];
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round">
            <rect x={11} y={22} width={42} height={20} stroke={muted} strokeWidth={1.2} strokeDasharray="3 2" />
            {xs.map((x) => (
              <g key={x}>
                <line x1={x} y1={6} x2={x} y2={24} />
                {isAnsi ? (
                  <path d={`M ${x} 24 L ${x + 5} 27 L ${x - 5} 32 L ${x + 5} 37 L ${x} 40`} stroke={accent} />
                ) : (
                  <path d={`M ${x} 24 L ${x + 5} 24 L ${x + 5} 40 L ${x} 40`} stroke={accent} />
                )}
                <line x1={x} y1={40} x2={x} y2={58} />
              </g>
            ))}
          </g>
        );
      }

      const xs = poles === 3 ? [20, 34, 48] : [34];
      return (
        <g stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round">
          <line x1={10} y1={32} x2={xs[xs.length - 1]} y2={32} stroke={muted} strokeWidth={1.2} strokeDasharray="2.5 2.5" />
          <path d="M 6 35 L 9 35 L 9 29 L 13 29 L 13 35" strokeWidth={1.5} />
          {xs.map((x) => (
            <g key={x}>
              <line x1={x} y1={6} x2={x} y2={22} />
              <line x1={x} y1={42} x2={x} y2={58} />
              {isAnsi ? (
                <path d={`M ${x} 22 A 11 11 0 0 1 ${x} 42`} stroke={accent} strokeWidth={2.2} />
              ) : (
                <>
                  <line x1={x - 3} y1={19} x2={x + 3} y2={25} stroke={accent} strokeWidth={1.8} />
                  <line x1={x + 3} y1={19} x2={x - 3} y2={25} stroke={accent} strokeWidth={1.8} />
                  <line x1={x} y1={42} x2={x - 7} y2={23} />
                </>
              )}
            </g>
          ))}
        </g>
      );
    }

    // 3. Contactors & Relays
    if (archetype === 'contactor' || archetype === 'relay_socket') {
      const isPower3P =
        archetype === 'contactor' &&
        (record.model3d.poles ?? 3) >= 3 &&
        !nameLower.includes('coil') &&
        !nameLower.includes('aux');
      if (isPower3P) {
        const xs = [18, 32, 46];
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round">
            <line x1={12} y1={32} x2={48} y2={32} stroke={muted} strokeWidth={1.2} strokeDasharray="3 2" />
            {xs.map((x) => (
              <g key={x}>
                <line x1={x} y1={6} x2={x} y2={22} />
                <line x1={x} y1={42} x2={x} y2={58} />
                {isAnsi ? (
                  <>
                    <line x1={x - 5} y1={26} x2={x + 5} y2={26} stroke={accent} />
                    <line x1={x - 5} y1={38} x2={x + 5} y2={38} stroke={accent} />
                  </>
                ) : (
                  <>
                    <path d={`M ${x - 1} 21 A 3 3 0 0 0 ${x - 1} 27`} stroke={accent} strokeWidth={1.5} />
                    <line x1={x} y1={42} x2={x - 7} y2={23} />
                  </>
                )}
              </g>
            ))}
          </g>
        );
      }

      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={32} y1={6} x2={32} y2={20} />
          <line x1={32} y1={44} x2={32} y2={58} />
          {isAnsi ? (
            <>
              <circle cx={32} cy={32} r={12} stroke={accent} strokeWidth={2.2} />
              <text x={32} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={8.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                {archetype === 'contactor' ? 'M' : 'CR'}
              </text>
            </>
          ) : (
            <>
              <rect x={16} y={20} width={32} height={24} stroke={accent} strokeWidth={2.2} />
              {archetype === 'relay_socket' && (
                <line x1={16} y1={44} x2={48} y2={20} stroke={muted} strokeWidth={1.3} />
              )}
            </>
          )}
        </g>
      );
    }

    // 4. Timers & Counters
    if (archetype === 'timer_digital') {
      const isCounter = nameLower.includes('counter') || nameLower.includes('meter') || nameLower.includes('عداد');
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={32} y1={6} x2={32} y2={20} />
          <line x1={32} y1={44} x2={32} y2={58} />
          {isAnsi && !isCounter ? (
            <>
              <circle cx={32} cy={32} r={12} stroke={accent} strokeWidth={2.2} />
              <text x={32} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                TR
              </text>
            </>
          ) : (
            <>
              <rect x={12} y={20} width={40} height={24} stroke={accent} strokeWidth={2.1} />
              <line x1={23} y1={20} x2={23} y2={44} stroke={muted} strokeWidth={1.4} />
              {isCounter ? (
                <text x={38} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  CT
                </text>
              ) : (
                <>
                  <line x1={12} y1={20} x2={23} y2={44} stroke={muted} strokeWidth={1.2} />
                  <line x1={23} y1={20} x2={12} y2={44} stroke={muted} strokeWidth={1.2} />
                  <text x={38} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    KT
                  </text>
                </>
              )}
            </>
          )}
        </g>
      );
    }

    // 5. Sensors
    if (archetype === 'sensor_cylinder' || archetype === 'sensor_block') {
      return (
        <g stroke={ink} strokeWidth={1.8} fill="none">
          <line x1={22} y1={6} x2={22} y2={16} />
          <line x1={42} y1={6} x2={42} y2={16} />
          <line x1={32} y1={48} x2={32} y2={58} />
          <polygon points="32,14 50,32 32,50 14,32" stroke={accent} strokeWidth={2.2} />
          {nameLower.includes('photo') || nameLower.includes('laser') || nameLower.includes('optical') ? (
            <path d="M 24 32 L 40 32 M 35 28 L 40 32 L 35 36" stroke={ink} strokeWidth={1.8} />
          ) : nameLower.includes('capacit') ? (
            <>
              <line x1={28} y1={26} x2={28} y2={38} stroke={ink} strokeWidth={2} />
              <line x1={36} y1={26} x2={36} y2={38} stroke={ink} strokeWidth={2} />
            </>
          ) : nameLower.includes('temp') || nameLower.includes('rtd') || nameLower.includes('thermo') ? (
            <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={11} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              θ
            </text>
          ) : (
            <circle cx={32} cy={32} r={5} stroke={ink} />
          )}
        </g>
      );
    }

    // 6. Motors & Industrial Loads
    if (archetype === 'motor_3ph' || archetype === 'industrial_load') {
      if (
        archetype === 'industrial_load' &&
        (nameLower.includes('heater') || nameLower.includes('resistor') || nameLower.includes('furnace'))
      ) {
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={18} />
            <line x1={32} y1={46} x2={32} y2={58} />
            <rect x={22} y={18} width={20} height={28} stroke={accent} strokeWidth={2.1} />
            <line x1={22} y1={25} x2={42} y2={25} strokeWidth={1.4} />
            <line x1={22} y1={32} x2={42} y2={32} strokeWidth={1.4} />
            <line x1={22} y1={39} x2={42} y2={39} strokeWidth={1.4} />
          </g>
        );
      }
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={20} y1={6} x2={24} y2={19} />
          <line x1={32} y1={6} x2={32} y2={16} />
          <line x1={44} y1={6} x2={40} y2={19} />
          <circle cx={32} cy={34} r={17} stroke={accent} strokeWidth={2.2} />
          <text x={32} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            M
          </text>
          <text x={32} y={45} textAnchor="middle" fill={muted} stroke="none" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {nameLower.includes('dc') ? '=' : nameLower.includes('single') ? '1~' : '3~'}
          </text>
        </g>
      );
    }

    // 7. Pilot Lamps, Tower Lights & Buzzers
    if (archetype === 'pilot_lamp' || archetype === 'tower_light') {
      const isBuzzer =
        nameLower.includes('buzzer') ||
        nameLower.includes('horn') ||
        nameLower.includes('siren') ||
        nameLower.includes('bell');
      if (isBuzzer) {
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={20} />
            <line x1={32} y1={44} x2={32} y2={58} />
            <path d="M 20 22 A 12 12 0 0 1 44 22 L 44 42 L 20 42 Z" stroke={accent} strokeWidth={2.1} />
            <path d="M 48 27 A 7 7 0 0 1 48 37" stroke={muted} strokeWidth={1.6} />
          </g>
        );
      }
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={32} y1={6} x2={32} y2={18} />
          <line x1={32} y1={46} x2={32} y2={58} />
          <circle cx={32} cy={32} r={13} stroke={accent} strokeWidth={2.2} />
          <line x1={23} y1={23} x2={41} y2={41} />
          <line x1={41} y1={23} x2={23} y2={41} />
        </g>
      );
    }

    // 8. Measurement & Panel Meters
    if (archetype === 'panel_meter') {
      const letter =
        nameLower.includes('ammeter') || nameLower.includes('current')
          ? 'A'
          : nameLower.includes('watt') || nameLower.includes('power')
            ? 'W'
            : nameLower.includes('freq')
              ? 'Hz'
              : nameLower.includes('ohm')
                ? 'Ω'
                : 'V';
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={32} y1={6} x2={32} y2={17} />
          <line x1={32} y1={47} x2={32} y2={58} />
          <circle cx={32} cy={32} r={14} stroke={accent} strokeWidth={2.2} />
          <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {letter}
          </text>
        </g>
      );
    }

    // 9. Power Supply & Transformers
    if (archetype === 'transformer') {
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={32} y1={5} x2={32} y2={13} />
          <line x1={32} y1={51} x2={32} y2={59} />
          <circle cx={32} cy={24} r={11} stroke={accent} strokeWidth={2.1} />
          <circle cx={32} cy={40} r={11} stroke={ink} strokeWidth={2.1} />
        </g>
      );
    }
    if (archetype === 'power_supply') {
      return (
        <g stroke={ink} strokeWidth={1.9} fill="none">
          <line x1={22} y1={6} x2={22} y2={16} />
          <line x1={42} y1={6} x2={42} y2={16} />
          <line x1={22} y1={48} x2={22} y2={58} />
          <line x1={42} y1={48} x2={42} y2={58} />
          <rect x={10} y={16} width={44} height={32} stroke={accent} strokeWidth={2.1} />
          <line x1={10} y1={48} x2={54} y2={16} stroke={muted} strokeWidth={1.3} />
          <text x={19} y={29} textAnchor="middle" fill={ink} stroke="none" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            ~
          </text>
          <text x={45} y={42} textAnchor="middle" fill={accent} stroke="none" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            =
          </text>
        </g>
      );
    }

    // 10. VFD / Inverter & PLC / HMI
    if (archetype === 'vfd_drive') {
      return (
        <g stroke={ink} strokeWidth={1.9} fill="none">
          <line x1={20} y1={6} x2={20} y2={14} />
          <line x1={32} y1={6} x2={32} y2={14} />
          <line x1={44} y1={6} x2={44} y2={14} />
          <line x1={20} y1={50} x2={20} y2={58} />
          <line x1={32} y1={50} x2={32} y2={58} />
          <line x1={44} y1={50} x2={44} y2={58} />
          <rect x={10} y={14} width={44} height={36} stroke={accent} strokeWidth={2.1} />
          <line x1={10} y1={50} x2={54} y2={14} stroke={muted} strokeWidth={1.2} />
          <text x={22} y={28} textAnchor="middle" fill={ink} stroke="none" fontSize={8.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            f1~
          </text>
          <text x={42} y={43} textAnchor="middle" fill={accent} stroke="none" fontSize={8.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            f2~
          </text>
        </g>
      );
    }

    if (archetype === 'plc_module' || archetype === 'hmi_screen' || archetype === 'comm_switch') {
      const label = archetype === 'hmi_screen' ? 'HMI' : archetype === 'comm_switch' ? 'NET' : 'PLC';
      return (
        <g stroke={ink} strokeWidth={1.8} fill="none">
          <line x1={20} y1={6} x2={20} y2={14} />
          <line x1={32} y1={6} x2={32} y2={14} />
          <line x1={44} y1={6} x2={44} y2={14} />
          <line x1={22} y1={50} x2={22} y2={58} />
          <line x1={42} y1={50} x2={42} y2={58} />
          <rect x={10} y={14} width={44} height={36} stroke={accent} strokeWidth={2.1} />
          <line x1={10} y1={24} x2={54} y2={24} stroke={muted} strokeWidth={1.2} />
          <text x={32} y={40} textAnchor="middle" fill={ink} stroke="none" fontSize={10.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {label}
          </text>
        </g>
      );
    }

    // 11. Electronic Components (Passive & Active)
    if (archetype === 'electronic_passive' || archetype === 'electronic_ic') {
      if (nameLower.includes('capacitor')) {
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={27} />
            <line x1={32} y1={37} x2={32} y2={58} />
            <line x1={18} y1={27} x2={46} y2={27} stroke={accent} strokeWidth={2.4} />
            <line x1={18} y1={37} x2={46} y2={37} stroke={accent} strokeWidth={2.4} />
          </g>
        );
      }
      if (nameLower.includes('inductor') || nameLower.includes('coil') || nameLower.includes('choke')) {
        return (
          <g stroke={accent} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={16} stroke={ink} />
            <path d="M 32 16 A 5 5 0 0 1 32 26 A 5 5 0 0 1 32 36 A 5 5 0 0 1 32 46" />
            <line x1={32} y1={46} x2={32} y2={58} stroke={ink} />
          </g>
        );
      }
      if (
        nameLower.includes('diode') ||
        nameLower.includes('led') ||
        nameLower.includes('rectifier') ||
        nameLower.includes('thyristor')
      ) {
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={22} />
            <line x1={32} y1={42} x2={32} y2={58} />
            <polygon points="22,22 42,22 32,40" stroke={accent} strokeWidth={2.1} />
            <line x1={21} y1={40} x2={43} y2={40} stroke={accent} strokeWidth={2.3} />
          </g>
        );
      }
      if (nameLower.includes('transistor') || nameLower.includes('mosfet') || nameLower.includes('igbt')) {
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none">
            <circle cx={34} cy={32} r={15} stroke={muted} strokeWidth={1.2} />
            <line x1={10} y1={32} x2={27} y2={32} />
            <line x1={27} y1={21} x2={27} y2={43} stroke={accent} strokeWidth={2.4} />
            <line x1={27} y1={27} x2={42} y2={16} />
            <line x1={42} y1={16} x2={42} y2={6} />
            <line x1={27} y1={37} x2={42} y2={48} />
            <line x1={42} y1={48} x2={42} y2={58} />
          </g>
        );
      }
      if (archetype === 'electronic_ic') {
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <rect x={16} y={14} width={32} height={36} stroke={accent} strokeWidth={2.1} />
            <line x1={8} y1={22} x2={16} y2={22} />
            <line x1={8} y1={32} x2={16} y2={32} />
            <line x1={8} y1={42} x2={16} y2={42} />
            <line x1={48} y1={22} x2={56} y2={22} />
            <line x1={48} y1={42} x2={56} y2={42} />
            <text x={32} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              IC
            </text>
          </g>
        );
      }
      return (
        <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
          <line x1={32} y1={6} x2={32} y2={18} />
          <line x1={32} y1={46} x2={32} y2={58} />
          {isAnsi ? (
            <path d="M 32 18 L 38 21 L 26 26 L 38 31 L 26 36 L 38 41 L 32 46" stroke={accent} />
          ) : (
            <rect x={24} y={18} width={16} height={28} stroke={accent} />
          )}
        </g>
      );
    }

    // 12. Pneumatic & Hydraulic Valves / Cylinders
    if (archetype === 'solenoid_valve') {
      return (
        <g stroke={ink} strokeWidth={1.8} fill="none">
          <rect x={12} y={20} width={20} height={24} stroke={accent} />
          <rect x={32} y={20} width={20} height={24} stroke={ink} />
          <path d="M 17 38 L 27 26 M 27 38 L 17 26" stroke={accent} strokeWidth={1.5} />
          <path d="M 38 38 L 38 26 M 46 26 L 46 38" stroke={ink} strokeWidth={1.5} />
          <rect x={4} y={26} width={8} height={12} stroke={muted} strokeWidth={1.4} />
          <line x1={4} y1={38} x2={12} y2={26} stroke={muted} strokeWidth={1.2} />
        </g>
      );
    }

    if (archetype === 'pneumatic_cylinder') {
      return (
        <g stroke={ink} strokeWidth={1.9} fill="none">
          <rect x={8} y={20} width={34} height={24} stroke={accent} />
          <line x1={22} y1={21} x2={22} y2={43} stroke={ink} strokeWidth={3} />
          <line x1={22} y1={32} x2={56} y2={32} stroke={ink} strokeWidth={2.4} />
          <line x1={56} y1={26} x2={56} y2={38} stroke={accent} strokeWidth={2.4} />
          <line x1={14} y1={44} x2={14} y2={54} stroke={muted} />
          <line x1={36} y1={44} x2={36} y2={54} stroke={muted} />
        </g>
      );
    }

    // 13. Terminals, Busbars, Cables & Wiring Accessories
    if (archetype === 'terminal_block' || archetype === 'din_rail_duct') {
      if (nameLower.includes('cable') || nameLower.includes('wire') || nameLower.includes('سلك') || nameLower.includes('كابل')) {
        return (
          <g stroke={ink} strokeWidth={2.2} fill="none" strokeLinecap="round">
            <line x1={32} y1={8} x2={32} y2={56} stroke={accent} />
            <circle cx={32} cy={32} r={3.5} fill={ink} stroke="none" />
          </g>
        );
      }
      if (nameLower.includes('busbar') || nameLower.includes('rail') || nameLower.includes('duct') || nameLower.includes('قضيب') || nameLower.includes('سكة')) {
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={10} y1={24} x2={54} y2={24} stroke={accent} strokeWidth={2.5} />
            <line x1={10} y1={34} x2={54} y2={34} stroke={ink} strokeWidth={2} />
            <line x1={10} y1={44} x2={54} y2={44} stroke={muted} strokeWidth={2} />
          </g>
        );
      }
      return (
        <g stroke={ink} strokeWidth={2} fill="none">
          <line x1={32} y1={6} x2={32} y2={24} />
          <line x1={32} y1={40} x2={32} y2={58} />
          <circle cx={32} cy={32} r={8} stroke={accent} strokeWidth={2.2} />
          <circle cx={32} cy={32} r={2.5} fill={accent} stroke="none" />
        </g>
      );
    }

    // Default IEC/ANSI Functional Engineering Block
    return (
      <g stroke={ink} strokeWidth={1.9} fill="none">
        <line x1={22} y1={6} x2={22} y2={16} />
        <line x1={42} y1={6} x2={42} y2={16} />
        <line x1={22} y1={48} x2={22} y2={58} />
        <line x1={42} y1={48} x2={42} y2={58} />
        <rect x={12} y={16} width={40} height={32} stroke={accent} strokeWidth={2.1} />
        <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          {record.iecCode.slice(0, 4)}
        </text>
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-label={`${record.nameEn} (${standard} 2D Symbol)`}
    >
      {!bare && (
        <>
          <rect x={0.5} y={0.5} width={63} height={63} rx={7} fill={bg} stroke={grid} strokeWidth={1} />
          <line x1={32} y1={2} x2={32} y2={62} stroke={grid} strokeWidth={0.6} strokeDasharray="2 3" />
          <line x1={2} y1={32} x2={62} y2={32} stroke={grid} strokeWidth={0.6} strokeDasharray="2 3" />
        </>
      )}
      {renderSymbol()}
      {showCode && (
        <text
          x={59}
          y={12}
          textAnchor="end"
          fill={muted}
          fontSize={7.5}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {record.iecCode.slice(0, 4)}
        </text>
      )}
    </svg>
  );
};

/**
 * Pure 2D Vector SVG Symbol Icon for Core Interactive Simulator Components (38 core types)
 * Rendered directly inside the ElectroCAD-style dark 3-column left palette.
 */
export const CoreSymbolIcon: React.FC<{
  type: ComponentType;
  standard?: DrawingStandard;
  accentColor?: string;
  className?: string;
}> = ({ type, standard = 'IEC', accentColor = '#38bdf8', className = 'w-11 h-11' }) => {
  const ink = '#f1f5f9';
  const muted = '#94a3b8';
  const isAnsi = standard === 'ANSI';

  const draw = () => {
    switch (type) {
      case 'source_l1':
      case 'source_l2':
      case 'source_l3':
      case 'source_n':
      case 'source_24v':
      case 'source_0v': {
        const cfg: Record<string, { label: string; color: string }> = {
          source_l1: { label: 'L1', color: '#ef4444' },
          source_l2: { label: 'L2', color: '#eab308' },
          source_l3: { label: 'L3', color: '#3b82f6' },
          source_n: { label: 'N', color: '#38bdf8' },
          source_24v: { label: '+', color: '#f97316' },
          source_0v: { label: '−', color: '#94a3b8' },
        };
        const { label, color } = cfg[type];
        return (
          <g fill="none" strokeLinecap="round">
            <line x1={32} y1={10} x2={32} y2={24} stroke={ink} strokeWidth={1.8} />
            <circle cx={32} cy={36} r={12} stroke={color} strokeWidth={2.2} />
            <text x={32} y={40} textAnchor="middle" fill={color} fontSize={11} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {label}
            </text>
          </g>
        );
      }

      case 'source_3p':
        return (
          <g fill="none" strokeLinecap="round">
            {[
              { x: 14, label: 'L1', color: '#ef4444' },
              { x: 32, label: 'L2', color: '#eab308' },
              { x: 50, label: 'L3', color: '#3b82f6' },
            ].map((p) => (
              <g key={p.label}>
                <line x1={p.x} y1={13} x2={p.x} y2={33} stroke={ink} strokeWidth={1.6} />
                <circle cx={p.x} cy={41} r={7.5} stroke={p.color} strokeWidth={1.8} />
                <text x={p.x} y={44} textAnchor="middle" fill={p.color} fontSize={7.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {p.label}
                </text>
              </g>
            ))}
          </g>
        );

      case 'source_3pn':
        return (
          <g fill="none" strokeLinecap="round">
            {[
              { x: 11, label: 'L1', color: '#ef4444' },
              { x: 25, label: 'L2', color: '#eab308' },
              { x: 39, label: 'L3', color: '#3b82f6' },
              { x: 53, label: 'N', color: '#38bdf8' },
            ].map((p) => (
              <g key={p.label}>
                <line x1={p.x} y1={15} x2={p.x} y2={35} stroke={ink} strokeWidth={1.5} />
                <circle cx={p.x} cy={42} r={6} stroke={p.color} strokeWidth={1.6} />
                <text x={p.x} y={44.5} textAnchor="middle" fill={p.color} fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {p.label}
                </text>
              </g>
            ))}
          </g>
        );

      case 'source_pe':
        return (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={32} y1={10} x2={32} y2={34} />
            <line x1={16} y1={34} x2={48} y2={34} stroke="#84cc16" strokeWidth={2.3} />
            <line x1={21} y1={41} x2={43} y2={41} stroke="#84cc16" strokeWidth={2} />
            <line x1={26} y1={48} x2={38} y2={48} stroke="#84cc16" strokeWidth={1.8} />
          </g>
        );

      case 'smps_24v':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={22} y1={7} x2={22} y2={16} />
            <line x1={42} y1={7} x2={42} y2={16} />
            <line x1={22} y1={48} x2={22} y2={57} />
            <line x1={42} y1={48} x2={42} y2={57} />
            <rect x={10} y={16} width={44} height={32} stroke={accentColor} strokeWidth={2} />
            <line x1={10} y1={48} x2={54} y2={16} stroke={muted} strokeWidth={1.2} />
            <text x={20} y={29} textAnchor="middle" fill={ink} stroke="none" fontSize={10} fontWeight={700}>~</text>
            <text x={44} y={42} textAnchor="middle" fill={accentColor} stroke="none" fontSize={10} fontWeight={700}>=</text>
          </g>
        );

      case 'mcb_3p':
      case 'mcb_1p': {
        const xs = type === 'mcb_3p' ? [18, 32, 46] : [34];
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round">
            <line x1={8} y1={32} x2={xs[xs.length - 1]} y2={32} stroke={muted} strokeWidth={1.2} strokeDasharray="2.5 2.5" />
            <path d="M 5 35 L 8 35 L 8 29 L 12 29 L 12 35" strokeWidth={1.4} />
            {xs.map((x) => (
              <g key={x}>
                <line x1={x} y1={7} x2={x} y2={22} />
                <line x1={x} y1={42} x2={x} y2={57} />
                {isAnsi ? (
                  <path d={`M ${x} 22 A 10 10 0 0 1 ${x} 42`} stroke={accentColor} strokeWidth={2} />
                ) : (
                  <>
                    <line x1={x - 3} y1={19} x2={x + 3} y2={25} stroke={accentColor} strokeWidth={1.7} />
                    <line x1={x + 3} y1={19} x2={x - 3} y2={25} stroke={accentColor} strokeWidth={1.7} />
                    <line x1={x} y1={42} x2={x - 7} y2={23} />
                  </>
                )}
              </g>
            ))}
          </g>
        );
      }

      case 'phase_relay':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={20} y1={7} x2={20} y2={16} />
            <line x1={32} y1={7} x2={32} y2={16} />
            <line x1={44} y1={7} x2={44} y2={16} />
            <line x1={24} y1={48} x2={24} y2={57} />
            <line x1={40} y1={48} x2={40} y2={57} />
            <rect x={12} y={16} width={40} height={32} stroke={accentColor} strokeWidth={2.1} />
            <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              3φ
            </text>
          </g>
        );

      case 'fuse_1p':
        return isAnsi ? (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={32} y1={7} x2={32} y2={18} />
            <path d="M 32 18 C 40 21, 40 28, 32 32 C 24 36, 24 43, 32 46" stroke={accentColor} strokeWidth={2.2} />
            <line x1={32} y1={46} x2={32} y2={57} />
          </g>
        ) : (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={57} />
            <rect x={24} y={18} width={16} height={28} stroke={accentColor} strokeWidth={2.2} />
          </g>
        );

      case 'overload_3p':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none" strokeLinecap="round">
            <rect x={10} y={22} width={44} height={20} stroke={muted} strokeWidth={1.2} strokeDasharray="3 2" />
            {[18, 32, 46].map((x) => (
              <g key={x}>
                <line x1={x} y1={7} x2={x} y2={24} />
                <path d={`M ${x} 24 L ${x + 5} 24 L ${x + 5} 40 L ${x} 40`} stroke={accentColor} />
                <line x1={x} y1={40} x2={x} y2={57} />
              </g>
            ))}
          </g>
        );

      case 'overload_nc':
      case 'overload_no': {
        const isNc = type === 'overload_nc';
        return (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={38} y1={7} x2={38} y2={22} />
            <line x1={38} y1={42} x2={38} y2={57} />
            {isNc ? (
              <>
                <line x1={38} y1={22} x2={46} y2={22} stroke={accentColor} />
                <line x1={38} y1={42} x2={44} y2={20} stroke={accentColor} />
              </>
            ) : (
              <line x1={38} y1={42} x2={27} y2={23} stroke={accentColor} />
            )}
            <line x1={16} y1={32} x2={33} y2={32} stroke={muted} strokeWidth={1.2} strokeDasharray="3 2" />
            <path d="M 8 36 L 12 36 L 12 28 L 16 28 L 16 36" stroke={accentColor} strokeWidth={1.6} />
          </g>
        );
      }

      case 'contactor_3p':
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round">
            <line x1={12} y1={32} x2={48} y2={32} stroke={muted} strokeWidth={1.2} strokeDasharray="3 2" />
            {[18, 32, 46].map((x) => (
              <g key={x}>
                <line x1={x} y1={7} x2={x} y2={22} />
                <line x1={x} y1={42} x2={x} y2={57} />
                <path d={`M ${x - 1} 21 A 3 3 0 0 0 ${x - 1} 27`} stroke={accentColor} strokeWidth={1.5} />
                <line x1={x} y1={42} x2={x - 7} y2={23} />
              </g>
            ))}
          </g>
        );

      case 'coil_km':
      case 'coil_ka':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={20} />
            <line x1={32} y1={44} x2={32} y2={57} />
            {isAnsi ? (
              <>
                <circle cx={32} cy={32} r={12} stroke={accentColor} strokeWidth={2.2} />
                <text x={32} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {type === 'coil_km' ? 'KM' : 'KA'}
                </text>
              </>
            ) : (
              <>
                <rect x={16} y={20} width={32} height={24} stroke={accentColor} strokeWidth={2.2} />
                {type === 'coil_ka' && <line x1={16} y1={44} x2={48} y2={20} stroke={muted} strokeWidth={1.3} />}
              </>
            )}
          </g>
        );

      case 'timer_ton':
      case 'timer_tof':
      case 'counter_up':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={20} />
            <line x1={32} y1={44} x2={32} y2={57} />
            <rect x={12} y={20} width={40} height={24} stroke={accentColor} strokeWidth={2.1} />
            <line x1={23} y1={20} x2={23} y2={44} stroke={muted} strokeWidth={1.4} />
            {type === 'timer_ton' ? (
              <>
                <line x1={12} y1={20} x2={23} y2={44} stroke={accentColor} strokeWidth={1.3} />
                <line x1={23} y1={20} x2={12} y2={44} stroke={accentColor} strokeWidth={1.3} />
              </>
            ) : type === 'timer_tof' ? (
              <rect x={12} y={20} width={11} height={24} fill={accentColor} opacity={0.35} stroke="none" />
            ) : null}
            <text x={38} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={8.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {type === 'timer_ton' ? 'TON' : type === 'timer_tof' ? 'TOF' : 'CNT'}
            </text>
          </g>
        );

      case 'aux_no':
      case 'aux_nc':
      case 'timer_no':
      case 'timer_nc': {
        const isNc = type === 'aux_nc' || type === 'timer_nc';
        const isTimer = type === 'timer_no' || type === 'timer_nc';
        return (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={34} y1={7} x2={34} y2={22} />
            <line x1={34} y1={42} x2={34} y2={57} />
            {isNc ? (
              <>
                <line x1={34} y1={22} x2={42} y2={22} stroke={accentColor} />
                <line x1={34} y1={42} x2={40} y2={20} stroke={accentColor} />
              </>
            ) : (
              <line x1={34} y1={42} x2={23} y2={23} stroke={accentColor} />
            )}
            {isTimer && (
              <path d="M 18 25 A 7 7 0 0 1 18 39" stroke={accentColor} strokeWidth={1.7} />
            )}
          </g>
        );
      }

      case 'pb_no':
      case 'pb_nc':
      case 'estop_nc':
      case 'selector_2p':
      case 'selector_3p':
      case 'limit_no':
      case 'limit_nc':
      case 'float_switch': {
        const isNc = type === 'pb_nc' || type === 'estop_nc' || type === 'limit_nc';
        return (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={38} y1={7} x2={38} y2={22} />
            <line x1={38} y1={42} x2={38} y2={57} />
            {isNc ? (
              <>
                <line x1={38} y1={22} x2={46} y2={22} stroke={accentColor} />
                <line x1={38} y1={42} x2={44} y2={20} stroke={accentColor} />
              </>
            ) : (
              <line x1={38} y1={42} x2={27} y2={23} stroke={accentColor} />
            )}
            <line x1={18} y1={32} x2={33} y2={32} stroke={muted} strokeWidth={1.3} strokeDasharray="3 2" />
            {type === 'estop_nc' ? (
              <path d="M 18 24 A 8 8 0 0 0 18 40 Z" fill="#ef4444" stroke="#ef4444" strokeWidth={1.4} />
            ) : type === 'selector_2p' || type === 'selector_3p' ? (
              <path d="M 10 26 L 18 32 L 10 38" stroke={accentColor} />
            ) : type === 'limit_no' || type === 'limit_nc' ? (
              <circle cx={14} cy={32} r={4.5} stroke={accentColor} />
            ) : type === 'float_switch' ? (
              <circle cx={13} cy={32} r={5} fill={accentColor} fillOpacity={0.25} stroke={accentColor} />
            ) : (
              <path d="M 18 25 L 12 25 L 12 39 L 18 39" stroke={accentColor} />
            )}
          </g>
        );
      }

      case 'sensor_inductive':
      case 'sensor_capacitive':
      case 'sensor_photo':
      case 'thermostat':
      case 'pressure_switch':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={22} y1={7} x2={22} y2={16} />
            <line x1={42} y1={7} x2={42} y2={16} />
            <line x1={32} y1={48} x2={32} y2={57} />
            <polygon points="32,14 50,32 32,50 14,32" stroke={accentColor} strokeWidth={2.1} />
            <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {type === 'sensor_inductive'
                ? 'IND'
                : type === 'sensor_capacitive'
                  ? 'CAP'
                  : type === 'sensor_photo'
                    ? 'OPT'
                    : type === 'thermostat'
                      ? '°C'
                      : 'P'}
            </text>
          </g>
        );

      case 'motor_3p':
      case 'motor_3p_6':
      case 'motor_1p':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={20} y1={7} x2={24} y2={19} />
            <line x1={32} y1={7} x2={32} y2={16} />
            <line x1={44} y1={7} x2={40} y2={19} />
            <circle cx={32} cy={34} r={17} stroke={accentColor} strokeWidth={2.2} />
            <text x={32} y={35} textAnchor="middle" fill={ink} stroke="none" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              M
            </text>
            <text x={32} y={45} textAnchor="middle" fill={accentColor} stroke="none" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {type === 'motor_1p' ? '1~' : type === 'motor_3p_6' ? 'Y/Δ' : '3~'}
            </text>
          </g>
        );

      case 'vfd_drive':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={20} y1={7} x2={20} y2={14} />
            <line x1={32} y1={7} x2={32} y2={14} />
            <line x1={44} y1={7} x2={44} y2={14} />
            <line x1={20} y1={50} x2={20} y2={57} />
            <line x1={32} y1={50} x2={32} y2={57} />
            <line x1={44} y1={50} x2={44} y2={57} />
            <rect x={10} y={14} width={44} height={36} stroke={accentColor} strokeWidth={2.1} />
            <line x1={10} y1={50} x2={54} y2={14} stroke={muted} strokeWidth={1.2} />
            <text x={22} y={29} textAnchor="middle" fill={ink} stroke="none" fontSize={8.5} fontWeight={700}>f1~</text>
            <text x={42} y={43} textAnchor="middle" fill={accentColor} stroke="none" fontSize={8.5} fontWeight={700}>f2~</text>
          </g>
        );

      case 'plc_unit':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={20} y1={7} x2={20} y2={14} />
            <line x1={32} y1={7} x2={32} y2={14} />
            <line x1={44} y1={7} x2={44} y2={14} />
            <line x1={22} y1={50} x2={22} y2={57} />
            <line x1={42} y1={50} x2={42} y2={57} />
            <rect x={10} y={14} width={44} height={36} stroke={accentColor} strokeWidth={2.1} />
            <line x1={10} y1={24} x2={54} y2={24} stroke={muted} strokeWidth={1.2} />
            <text x={32} y={40} textAnchor="middle" fill={ink} stroke="none" fontSize={10.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              PLC
            </text>
          </g>
        );

      case 'pneumatic_valve':
      case 'solenoid':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <rect x={12} y={20} width={20} height={24} stroke={accentColor} />
            <rect x={32} y={20} width={20} height={24} stroke={ink} />
            <path d="M 17 38 L 27 26 M 27 38 L 17 26" stroke={accentColor} strokeWidth={1.5} />
            <path d="M 38 38 L 38 26 M 46 26 L 46 38" stroke={ink} strokeWidth={1.5} />
            <rect x={4} y={26} width={8} height={12} stroke={muted} strokeWidth={1.4} />
          </g>
        );

      case 'lamp':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={18} />
            <line x1={32} y1={46} x2={32} y2={57} />
            <circle cx={32} cy={32} r={13} stroke={accentColor} strokeWidth={2.2} />
            <line x1={23} y1={23} x2={41} y2={41} />
            <line x1={41} y1={23} x2={23} y2={41} />
          </g>
        );

      case 'buzzer':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={20} />
            <line x1={32} y1={44} x2={32} y2={57} />
            <path d="M 20 22 A 12 12 0 0 1 44 22 L 44 42 L 20 42 Z" stroke={accentColor} strokeWidth={2.1} />
            <path d="M 48 27 A 7 7 0 0 1 48 37" stroke={muted} strokeWidth={1.6} />
          </g>
        );

      case 'panel_meter':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={17} />
            <line x1={32} y1={47} x2={32} y2={57} />
            <circle cx={32} cy={32} r={14} stroke={accentColor} strokeWidth={2.2} />
            <text x={32} y={37} textAnchor="middle" fill={ink} stroke="none" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              V/A
            </text>
          </g>
        );

      case 'gen_3p':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={22} y1={48} x2={22} y2={57} />
            <line x1={32} y1={48} x2={32} y2={57} />
            <line x1={42} y1={48} x2={42} y2={57} />
            <circle cx={32} cy={30} r={16} stroke={accentColor} strokeWidth={2.2} />
            <text x={32} y={32} textAnchor="middle" fill={ink} stroke="none" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono, monospace">G</text>
            <text x={32} y={42} textAnchor="middle" fill={accentColor} stroke="none" fontSize={8} fontWeight={700}>3~</text>
          </g>
        );

      case 'transformer_1p':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={6} x2={32} y2={13} />
            <line x1={32} y1={51} x2={32} y2={58} />
            <circle cx={32} cy={24} r={11} stroke={accentColor} strokeWidth={2.1} />
            <circle cx={32} cy={40} r={11} stroke={ink} strokeWidth={2.1} />
          </g>
        );

      case 'battery_24v':
        return (
          <g stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round">
            <line x1={32} y1={8} x2={32} y2={24} />
            <line x1={16} y1={24} x2={48} y2={24} stroke={accentColor} strokeWidth={2.2} />
            <line x1={24} y1={31} x2={40} y2={31} strokeWidth={3.2} />
            <line x1={16} y1={38} x2={48} y2={38} stroke={accentColor} strokeWidth={2.2} />
            <line x1={24} y1={45} x2={40} y2={45} strokeWidth={3.2} />
            <line x1={32} y1={45} x2={32} y2={56} />
          </g>
        );

      case 'junction_node':
        return (
          <g stroke={ink} strokeWidth={2.2} fill="none">
            <line x1={32} y1={8} x2={32} y2={56} />
            <line x1={8} y1={32} x2={56} y2={32} />
            <circle cx={32} cy={32} r={5} fill={accentColor} stroke="none" />
          </g>
        );

      case 'mccb_3p':
      case 'rccb_4p':
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round">
            <line x1={10} y1={32} x2={52} y2={32} stroke={muted} strokeWidth={1.2} strokeDasharray="2.5 2.5" />
            {[18, 32, 46].map((x) => (
              <g key={x}>
                <line x1={x} y1={7} x2={x} y2={22} />
                <line x1={x} y1={42} x2={x} y2={57} />
                <rect x={x - 3} y={19} width={6} height={5} stroke={accentColor} strokeWidth={1.4} />
                <line x1={x} y1={42} x2={x - 7} y2={23} />
              </g>
            ))}
            {type === 'rccb_4p' && <ellipse cx={32} cy={49} rx={20} ry={4} stroke={accentColor} strokeWidth={1.4} />}
          </g>
        );

      case 'timer_star_delta':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={20} y1={7} x2={20} y2={18} />
            <line x1={44} y1={7} x2={44} y2={18} />
            <line x1={20} y1={46} x2={20} y2={57} />
            <line x1={44} y1={46} x2={44} y2={57} />
            <rect x={10} y={18} width={44} height={28} stroke={accentColor} strokeWidth={2.1} />
            <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">Y-Δ</text>
          </g>
        );

      case 'soft_starter':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={20} y1={7} x2={20} y2={14} />
            <line x1={32} y1={7} x2={32} y2={14} />
            <line x1={44} y1={7} x2={44} y2={14} />
            <line x1={20} y1={50} x2={20} y2={57} />
            <line x1={32} y1={50} x2={32} y2={57} />
            <line x1={44} y1={50} x2={44} y2={57} />
            <rect x={10} y={14} width={44} height={36} stroke={accentColor} strokeWidth={2.1} />
            <text x={32} y={36} textAnchor="middle" fill={accentColor} stroke="none" fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">SS</text>
          </g>
        );

      case 'ats_switch':
        return (
          <g stroke={ink} strokeWidth={1.8} fill="none">
            <line x1={18} y1={7} x2={18} y2={15} />
            <line x1={46} y1={7} x2={46} y2={15} />
            <line x1={32} y1={49} x2={32} y2={57} />
            <rect x={8} y={15} width={48} height={34} stroke={accentColor} strokeWidth={2.1} />
            <text x={32} y={36} textAnchor="middle" fill={ink} stroke="none" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">ATS</text>
          </g>
        );

      case 'resistor_1p':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={18} />
            <line x1={32} y1={46} x2={32} y2={57} />
            <rect x={24} y={18} width={16} height={28} stroke={accentColor} strokeWidth={2.1} />
          </g>
        );

      case 'capacitor_1p':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={27} />
            <line x1={32} y1={37} x2={32} y2={57} />
            <line x1={18} y1={27} x2={46} y2={27} stroke={accentColor} strokeWidth={2.4} />
            <line x1={18} y1={37} x2={46} y2={37} stroke={accentColor} strokeWidth={2.4} />
          </g>
        );

      case 'diode_1p':
        return (
          <g stroke={ink} strokeWidth={2} fill="none">
            <line x1={32} y1={7} x2={32} y2={22} />
            <line x1={32} y1={42} x2={32} y2={57} />
            <polygon points="22,22 42,22 32,40" stroke={accentColor} strokeWidth={2.1} />
            <line x1={21} y1={40} x2={43} y2={40} stroke={accentColor} strokeWidth={2.3} />
          </g>
        );

      default:
        return (
          <g stroke={ink} strokeWidth={1.9} fill="none">
            <line x1={32} y1={7} x2={32} y2={18} />
            <line x1={32} y1={46} x2={32} y2={57} />
            <rect x={14} y={18} width={36} height={28} stroke={accentColor} strokeWidth={2} />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {draw()}
    </svg>
  );
};
