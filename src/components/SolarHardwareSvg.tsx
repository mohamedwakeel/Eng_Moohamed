import React from 'react';
import {
  SOLAR_BATTERIES,
  SOLAR_INVERTERS,
  SOLAR_PANELS,
} from '../data/solarCatalog';
import {
  CompEvalResult,
  SOLAR_COMP_DIMENSIONS,
  SolarWorkbenchComp,
} from '../sim/solarWorkbenchEngine';

interface Props {
  comp: SolarWorkbenchComp;
  evalState?: CompEvalResult;
  running: boolean;
  thumbnailSize?: number;
  theme?: 'dark' | 'light';
}

export const SolarHardwareSvg: React.FC<Props> = ({
  comp,
  evalState,
  running,
  thumbnailSize,
  theme = 'dark',
}) => {
  const { w, h } = SOLAR_COMP_DIMENSIONS[comp.kind];
  const scale = comp.scale ?? 1;
  const rot = thumbnailSize ? 0 : (comp.rotation ?? 0);
  const isOddRot = rot === 90 || rot === 270;
  const rotW = isOddRot ? h : w;
  const rotH = isOddRot ? w : h;

  const sw = thumbnailSize ?? Math.round(rotW * scale);
  const sh = thumbnailSize ?? Math.round(rotH * scale);
  const energized = Boolean(running && evalState?.energized);
  const fault = Boolean(evalState?.fault);
  const isLight = theme === 'light';

  const rotTransform =
    rot === 90
      ? `translate(${h}, 0) rotate(90)`
      : rot === 180
        ? `translate(${w}, ${h}) rotate(180)`
        : rot === 270
          ? `translate(0, ${w}) rotate(270)`
          : undefined;

  const wrapSvg = (children: React.ReactNode) => (
    <svg
      width={sw}
      height={sh}
      viewBox={`0 0 ${rotW} ${rotH}`}
      direction="ltr"
      className="overflow-visible"
    >
      <defs>
        <linearGradient id="pumpBlueBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="22%" stopColor="#1d4ed8" />
          <stop offset="68%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#0f2561" />
        </linearGradient>
        <linearGradient id="pumpBlueVolute" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="48%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id="metalSilver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id="housingWhiteGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="copperGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="55%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id="bulbGlassOff" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <radialGradient id="bulbGlassOn" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor="#fef08a" />
          <stop offset="80%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <g transform={rotTransform}>{children}</g>
    </svg>
  );

  const housingStroke = isLight ? '#334155' : '#475569';
  const dinBodyFill = isLight ? 'url(#housingWhiteGrad)' : 'url(#housingWhiteGrad)';

  if (comp.kind === 'distribution_box') {
    return wrapSvg(
      <>
        {/* Metallic Grey Distribution Enclosure */}
        <rect
          x="4"
          y="4"
          width="252"
          height="232"
          rx="6"
          fill={isLight ? '#cbd5e1' : '#94a3b8'}
          stroke={isLight ? '#334155' : '#e2e8f0'}
          strokeWidth="2.2"
        />
        <rect
          x="10"
          y="10"
          width="240"
          height="220"
          rx="4"
          fill={isLight ? '#94a3b8' : '#7b8794'}
          stroke="#475569"
          strokeWidth="1"
        />
        <text x="16" y="13" fill={isLight ? '#0f172a' : '#f8fafc'} fontSize="8" fontWeight="bold">
          DISTRIBUTION BOX
        </text>

        {/* Top Copper/Nickel Screw Busbar */}
        <rect x="20" y="18" width="212" height="14" rx="2" fill="#334155" stroke="#1e293b" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const cx = 32 + i * 21;
          return (
            <g key={`tb_${i}`}>
              <circle cx={cx} cy="25" r="4.5" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.9" />
              <line x1={cx - 2.3} y1="25" x2={cx + 2.3} y2="25" stroke="#334155" strokeWidth="1" />
              <line x1={cx} y1="22.7" x2={cx} y2="27.3" stroke="#334155" strokeWidth="1" />
            </g>
          );
        })}

        {/* Three Perforated Horizontal DIN Rails */}
        {[66, 122, 174].map((ry, idx) => (
          <g key={`rail_${idx}`}>
            <rect x="14" y={ry} width="232" height="14" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="0.9" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
              <rect
                key={`slot_${idx}_${s}`}
                x={22 + s * 20}
                y={ry + 4.5}
                width="10"
                height="5"
                rx="2"
                fill="#475569"
              />
            ))}
          </g>
        ))}

        {/* Internal PE Ground Lug */}
        <circle cx="30" cy="120" r="8" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.4" />
        <text x="30" y="122.5" textAnchor="middle" fill="#f8fafc" fontSize="6.5" fontWeight="bold">
          PE
        </text>

        {/* Bottom Ground / Neutral Screw Busbar */}
        <rect x="20" y="207" width="212" height="14" rx="2" fill="#334155" stroke="#1e293b" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const cx = 32 + i * 21;
          return (
            <g key={`bb_${i}`}>
              <circle cx={cx} cy="214" r="4.5" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.9" />
              <line x1={cx - 2.3} y1="214" x2={cx + 2.3} y2="214" stroke="#334155" strokeWidth="1" />
              <line x1={cx} y1="211.7" x2={cx} y2="216.3" stroke="#334155" strokeWidth="1" />
            </g>
          );
        })}
      </>
    );
  }

  if (comp.kind === 'pv_panel') {
    const spec = SOLAR_PANELS.find((p) => p.id === comp.panelModelId) || SOLAR_PANELS[0];
    const ns = comp.seriesCount ?? 8;
    const np = comp.parallelCount ?? 1;
    return wrapSvg(
      <>
        {/* Metallic Aluminum Frame */}
        <rect
          x="6"
          y="4"
          width="108"
          height="148"
          rx="4"
          fill="#cbd5e1"
          stroke={housingStroke}
          strokeWidth="1.8"
        />
        {/* Dark Navy Solar Cell Matrix */}
        <rect x="11" y="9" width="98" height="122" rx="2" fill="#0f2347" stroke="#1e3a8a" strokeWidth="1" />
        {[1, 2, 3, 4, 5].map((col) => (
          <line
            key={`vc_${col}`}
            x1={11 + (98 / 6) * col}
            y1="9"
            x2={11 + (98 / 6) * col}
            y2="131"
            stroke="#60a5fa"
            strokeOpacity="0.45"
            strokeWidth="0.85"
          />
        ))}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
          <line
            key={`hr_${row}`}
            x1="11"
            y1={9 + (122 / 10) * row}
            x2="109"
            y2={9 + (122 / 10) * row}
            stroke="#93c5fd"
            strokeOpacity="0.35"
            strokeWidth="0.7"
          />
        ))}
        <line x1="11" y1="70" x2="109" y2="70" stroke="#e2e8f0" strokeOpacity="0.75" strokeWidth="1.2" />
        <rect x="12" y="133" width="96" height="16" rx="2" fill="#0f172a" />
        <text x="60" y="144" textAnchor="middle" fill="#fcd34d" fontSize="8.2" fontWeight="bold">
          {spec.brand} {spec.pmaxW}W ×{ns * np}
        </text>
        {/* MC4 Leads */}
        <line x1="42" y1="152" x2="42" y2="166" stroke="#ef4444" strokeWidth="2.8" />
        <line x1="78" y1="152" x2="78" y2="166" stroke="#3b82f6" strokeWidth="2.8" />
      </>
    );
  }

  if (comp.kind === 'solar_inverter') {
    const inv =
      SOLAR_INVERTERS.find((i) => i.id === comp.inverterModelId) || SOLAR_INVERTERS[0];
    const acV = energized ? evalState?.acVolts || 230 : 0;
    const batPct = evalState?.batSocPct ?? 79;
    const pvW = evalState?.pvWatts ?? 0;
    return wrapSvg(
      <>
        <rect
          x="14"
          y="8"
          width="202"
          height="156"
          rx="14"
          fill={dinBodyFill}
          stroke={housingStroke}
          strokeWidth="2"
        />
        <path d="M14 26 L34 18 L34 152 L14 144 Z" fill="#1e293b" />
        <path d="M216 26 L196 18 L196 152 L216 144 Z" fill="#1e293b" />

        {/* Brand Badge */}
        <rect x="97" y="22" width="36" height="26" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
        <text x="115" y="34" textAnchor="middle" fill="#34d399" fontSize="7.5" fontWeight="bold">
          {inv.brand.slice(0, 6).toUpperCase()}
        </text>
        <text x="115" y="44" textAnchor="middle" fill="#cbd5e1" fontSize="6.5">
          {inv.acRatedKw}kW
        </text>

        {/* Live OLED Screen */}
        <rect
          x="64"
          y="62"
          width="102"
          height="58"
          rx="4"
          fill={energized ? '#071c2c' : '#0f172a'}
          stroke={fault ? '#ef4444' : energized ? '#22d3ee' : '#475569'}
          strokeWidth="1.5"
        />
        <text x="71" y="75" fill="#7dd3fc" fontSize="7" fontWeight="bold">
          AC {acV}V · {inv.phase.split(' ')[0]}
        </text>
        <text x="160" y="75" textAnchor="end" fill="#fbbf24" fontSize="7" fontWeight="bold">
          PV {pvW}W
        </text>
        <text x="115" y="95" textAnchor="middle" fill={fault ? '#f87171' : '#34d399'} fontSize="10" fontWeight="bold">
          {fault ? 'FAULT!' : energized ? `BAT ${batPct}%` : 'STANDBY'}
        </text>
        <text x="115" y="110" textAnchor="middle" fill="#94a3b8" fontSize="6.8">
          {energized ? evalState?.statusEn : `${inv.model.slice(0, 18)}`}
        </text>

        {/* Status LEDs */}
        {[
          { y: 70, label: 'AC', on: energized, color: '#10b981' },
          { y: 83, label: 'INV', on: energized, color: '#22d3ee' },
          { y: 96, label: 'CHG', on: energized && pvW > 40, color: '#f59e0b' },
          { y: 109, label: 'FLT', on: fault, color: '#ef4444' },
        ].map((led) => (
          <g key={led.label}>
            <circle cx="54" cy={led.y} r="2.2" fill={led.on ? led.color : '#475569'} />
            <text x="49" y={led.y + 2} textAnchor="end" fill="#475569" fontSize="5.5" fontWeight="bold">
              {led.label}
            </text>
          </g>
        ))}

        {/* Bottom Dark Terminal Bay */}
        <rect x="6" y="168" width="218" height="50" rx="5" fill="#181b22" stroke="#475569" strokeWidth="1.5" />
        <text x="35" y="180" textAnchor="middle" fill="#94a3b8" fontSize="6" fontWeight="bold">
          BATTERY
        </text>
        <text x="82" y="180" textAnchor="middle" fill="#fbbf24" fontSize="6" fontWeight="bold">
          PV INPUT
        </text>
        <text x="125" y="180" textAnchor="middle" fill="#94a3b8" fontSize="6" fontWeight="bold">
          GRID
        </text>
        <text x="167" y="180" textAnchor="middle" fill="#34d399" fontSize="6" fontWeight="bold">
          LOAD
        </text>
        <text x="202" y="180" textAnchor="middle" fill="#22d3ee" fontSize="6" fontWeight="bold">
          BMS
        </text>

        <circle cx="24" cy="202" r="5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1" />
        <circle cx="46" cy="202" r="5" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
        <rect x="66" y="194" width="12" height="14" rx="2" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
        <rect x="86" y="194" width="12" height="14" rx="2" fill="#0f172a" stroke="#3b82f6" strokeWidth="1" />
        <rect x="110" y="194" width="30" height="14" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
        <rect x="151" y="194" width="32" height="14" rx="2" fill="#0f172a" stroke="#10b981" strokeWidth="1" />
        <rect x="193" y="194" width="18" height="14" rx="2" fill="#0f172a" stroke="#06b6d4" strokeWidth="1" />
      </>
    );
  }

  if (comp.kind === 'lifepo4_battery') {
    const bat =
      SOLAR_BATTERIES.find((b) => b.id === comp.batteryModelId) || SOLAR_BATTERIES[1];
    const volts = (evalState?.batVolts ?? 53.1).toFixed(1);
    const soc = comp.socPct ?? 85;
    return wrapSvg(
      <>
        <rect x="28" y="4" width="20" height="16" rx="3" fill="#1e293b" stroke="#94a3b8" strokeWidth="1" />
        <rect x="108" y="4" width="20" height="16" rx="3" fill="#dc2626" stroke="#fca5a5" strokeWidth="1" />
        <text x="38" y="29" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="bold">
          -
        </text>
        <text x="118" y="29" textAnchor="middle" fill="#f87171" fontSize="9" fontWeight="bold">
          +
        </text>

        <rect
          x="10"
          y="20"
          width="135"
          height="166"
          rx="10"
          fill={dinBodyFill}
          stroke={housingStroke}
          strokeWidth="2"
        />
        <text x="77" y="44" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="bold">
          LiFePO4
        </text>
        <text x="77" y="57" textAnchor="middle" fill="#475569" fontSize="6.8" fontWeight="bold">
          {bat.brand.toUpperCase()} · {bat.nominalV || 51.2}V · {bat.capacityKwh || 5.12}kWh
        </text>

        <rect x="63" y="66" width="28" height="24" rx="4" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
        <text x="77" y="81" textAnchor="middle" fill="#34d399" fontSize="7.5" fontWeight="bold">
          BMS
        </text>

        <rect
          x="26"
          y="102"
          width="103"
          height="44"
          rx="4"
          fill="#0b1322"
          stroke={energized ? '#10b981' : '#334155'}
          strokeWidth="1.4"
        />
        <text x="34" y="121" fill="#34d399" fontSize="11" fontWeight="bold">
          {volts}V
        </text>
        <text x="121" y="121" textAnchor="end" fill="#38bdf8" fontSize="10" fontWeight="bold">
          {soc}%
        </text>
        <text x="77" y="137" textAnchor="middle" fill="#94a3b8" fontSize="7">
          {evalState?.bmsConnected
            ? `BMS: ${evalState.bmsProtocolActive || 'CAN'} OK`
            : comp.bmsProtocol
              ? `Protocol: ${comp.bmsProtocol}`
              : 'Standby'}
        </text>

        <rect x="16" y="186" width="123" height="16" rx="3" fill="#1e293b" stroke="#475569" />
        <text x="46" y="196" textAnchor="middle" fill="#22d3ee" fontSize="6" fontWeight="bold">
          CAN
        </text>
        <text x="78" y="196" textAnchor="middle" fill="#a78bfa" fontSize="6" fontWeight="bold">
          485
        </text>
        <text x="119" y="196" textAnchor="middle" fill="#f87171" fontSize="6" fontWeight="bold">
          LINK
        </text>
      </>
    );
  }

  if (comp.kind === 'lifepo4_cell') {
    const cellV = (comp.cellVoltageV ?? 3.32).toFixed(3);
    const cellAh = comp.cellCapacityAh ?? 280;
    const soc = comp.socPct ?? 85;
    return wrapSvg(
      <>
        {/* Top Positive Red Ringed Stud */}
        <circle cx="39" cy="11" r="7" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.5" />
        <circle cx="39" cy="11" r="2.8" fill="#e2e8f0" />
        {/* Prismatic Cell Casing */}
        <rect
          x="11"
          y="19"
          width="56"
          height="104"
          rx="6"
          fill="#dbeafe"
          stroke={housingStroke}
          strokeWidth="2"
        />
        <rect x="16" y="25" width="46" height="92" rx="4" fill="#0f294a" />
        <text x="39" y="44" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="bold">
          LiFePO4
        </text>
        <text x="39" y="57" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontWeight="bold">
          3.2V
        </text>
        <text x="39" y="69" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontWeight="bold">
          {cellAh}Ah
        </text>
        {/* Voltage Pill */}
        <rect x="20" y="75" width="38" height="13" rx="3" fill="#020617" stroke="#38bdf8" strokeWidth="0.8" />
        <text x="39" y="84" textAnchor="middle" fill="#34d399" fontSize="7" fontWeight="bold">
          {cellV}V
        </text>
        {/* Green SoC Bar */}
        <rect x="20" y="94" width="38" height="12" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
        <rect x="21" y="95" width={Math.max(4, (36 * soc) / 100)} height="10" rx="2" fill="#16a34a" />
        <text x="39" y="103" textAnchor="middle" fill="#ffffff" fontSize="6.8" fontWeight="bold">
          {soc}%
        </text>
        {/* Bottom Negative Black/Blue Stud */}
        <circle cx="39" cy="131" r="7" fill="#1e293b" stroke="#93c5fd" strokeWidth="1.5" />
        <circle cx="39" cy="131" r="2.8" fill="#cbd5e1" />
      </>
    );
  }

  if (comp.kind === 'cell_busbar') {
    return wrapSvg(
      <>
        {/* Slotted Brushed Nickel/Aluminum Cell Interconnect Busbar */}
        <rect
          x="6"
          y="7"
          width="98"
          height="32"
          rx="16"
          fill="#cbd5e1"
          stroke={housingStroke}
          strokeWidth="2"
        />
        <rect x="11" y="11" width="88" height="24" rx="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        {/* Left Hex Bolt (-) */}
        <circle cx="22" cy="23" r="8" fill="#64748b" stroke="#334155" strokeWidth="1.3" />
        <circle cx="22" cy="23" r="3.5" fill="#e2e8f0" />
        {/* Center + Polarity Badge */}
        <circle cx="55" cy="23" r="6" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
        <text x="55" y="26" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
          +
        </text>
        {/* Right Hex Bolt (+) */}
        <circle cx="88" cy="23" r="8" fill="#64748b" stroke="#334155" strokeWidth="1.3" />
        <circle cx="88" cy="23" r="3.5" fill="#e2e8f0" />
      </>
    );
  }

  if (comp.kind === 'bms_module') {
    return wrapSvg(
      <>
        {/* Smart Charcoal BMS Module */}
        <rect
          x="6"
          y="6"
          width="138"
          height="98"
          rx="7"
          fill="#111827"
          stroke={energized ? '#10b981' : '#475569'}
          strokeWidth="2"
        />
        {/* Heatsink Grooves */}
        <rect x="12" y="12" width="126" height="18" rx="3" fill="#1e293b" />
        <text x="75" y="24" textAnchor="middle" fill="#34d399" fontSize="8.5" fontWeight="bold">
          SMART BMS · {comp.bmsProtocol || 'CAN'}
        </text>
        {/* Balance Sense Connector Pins */}
        <rect x="16" y="36" width="118" height="18" rx="2" fill="#0f172a" stroke="#334155" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (
          <rect key={`bal_${p}`} x={21 + p * 11} y="41" width="5" height="8" rx="1" fill="#eab308" />
        ))}
        {/* Live Telemetry OLED Strip */}
        <rect x="16" y="60" width="118" height="18" rx="3" fill="#052e16" stroke="#16a34a" strokeWidth="1" />
        <text x="75" y="72" textAnchor="middle" fill="#86efac" fontSize="7.5" fontWeight="bold">
          {energized ? 'CELLS BALANCED · OK' : 'ACTIVE BALANCING'}
        </text>
        {/* Bottom Terminal Strip: B-, B+, P-, CAN, 485 */}
        <rect x="12" y="84" width="126" height="16" rx="2" fill="#1f2937" />
        <text x="24" y="95" textAnchor="middle" fill="#93c5fd" fontSize="6.5" fontWeight="bold">B-</text>
        <text x="50" y="95" textAnchor="middle" fill="#fca5a5" fontSize="6.5" fontWeight="bold">B+</text>
        <text x="76" y="95" textAnchor="middle" fill="#cbd5e1" fontSize="6.5" fontWeight="bold">P-</text>
        <text x="104" y="95" textAnchor="middle" fill="#22d3ee" fontSize="6.5" fontWeight="bold">CAN</text>
        <text x="130" y="95" textAnchor="middle" fill="#a78bfa" fontSize="6.5" fontWeight="bold">485</text>
      </>
    );
  }

  if (comp.kind === 'gel_battery') {
    const volts = (evalState?.batVolts || comp.ratedVolts || 12.8).toFixed(1);
    const soc = comp.socPct ?? 85;
    return wrapSvg(
      <>
        {/* Molded ABS Deep-Cycle Gel Battery Case */}
        <rect x="8" y="20" width="109" height="80" rx="5" fill="#1e293b" stroke={housingStroke} strokeWidth="2" />
        {/* Ribbed Vertical Side Reinforcements */}
        {[20, 32, 92, 104].map((rx) => (
          <line key={rx} x1={rx} y1="38" x2={rx} y2="96" stroke="#334155" strokeWidth="1.2" />
        ))}
        {/* Top Molded Cover Lid */}
        <rect x="6" y="18" width="113" height="18" rx="3" fill="#334155" stroke="#475569" strokeWidth="1.2" />
        {/* Carrying Handle Strap */}
        <path d="M40 20 L44 12 L80 12 L84 20" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
        {/* Negative (-) & Positive (+) Lead/Brass Posts */}
        <rect x="21" y="7" width="18" height="12" rx="2.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.2" />
        <circle cx="30" cy="13" r="3.5" fill="#cbd5e1" />
        <rect x="85" y="7" width="18" height="12" rx="2.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
        <circle cx="94" cy="13" r="3.5" fill="#fde047" />
        {/* Front Spec Decal */}
        <rect x="16" y="42" width="93" height="50" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1" />
        <rect x="16" y="42" width="93" height="14" rx="2" fill="#0284c7" />
        <text x="62" y="52" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="bold">
          DEEP CYCLE GEL {comp.ratedVolts ?? 12}V
        </text>
        <text x="62" y="69" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="bold">
          200Ah VRLA
        </text>
        <rect x="26" y="76" width="72" height="10" rx="2" fill="#1e293b" />
        <rect x="27" y="77" width={Math.max(6, (70 * soc) / 100)} height="8" rx="1.5" fill="#16a34a" />
        <text x="62" y="84" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="bold">
          {volts}V · {soc}%
        </text>
      </>
    );
  }

  if (comp.kind === 'mppt_controller') {
    return wrapSvg(
      <>
        {/* Metallic Silver & Charcoal MPPT Heatsink Body */}
        <rect
          x="8"
          y="8"
          width="114"
          height="128"
          rx="8"
          fill="#cbd5e1"
          stroke={housingStroke}
          strokeWidth="2"
        />
        <rect x="14" y="14" width="102" height="92" rx="5" fill="#1e293b" />
        {/* LCD Screen */}
        <rect
          x="22"
          y="22"
          width="86"
          height="42"
          rx="4"
          fill="#071c2c"
          stroke={energized ? '#34d399' : '#38bdf8'}
          strokeWidth="1.3"
        />
        <text x="65" y="38" textAnchor="middle" fill="#fbbf24" fontSize="9" fontWeight="bold">
          MPPT {comp.ratedAmps ?? 100}A
        </text>
        <text x="65" y="53" textAnchor="middle" fill="#34d399" fontSize="8" fontWeight="bold">
          {energized ? `CHG ${evalState?.pvWatts || 0}W` : 'SOLAR CTRL'}
        </text>
        {/* Navigation Buttons */}
        <circle cx="40" cy="80" r="5" fill="#334155" stroke="#64748b" />
        <circle cx="65" cy="80" r="5" fill="#0284c7" stroke="#7dd3fc" />
        <circle cx="90" cy="80" r="5" fill="#334155" stroke="#64748b" />
        <text x="65" y="99" textAnchor="middle" fill="#cbd5e1" fontSize="6.8" fontWeight="bold">
          MPPT CHARGE CONTROLLER
        </text>
        {/* Bottom 6 Terminal Strip */}
        <rect x="12" y="110" width="106" height="24" rx="3" fill="#0f172a" stroke="#475569" />
        {[22, 42, 64, 84, 104, 118].map((tx, idx) => (
          <circle
            key={`mppt_t_${idx}`}
            cx={tx}
            cy="122"
            r="4"
            fill="#64748b"
            stroke="#cbd5e1"
            strokeWidth="0.9"
          />
        ))}
      </>
    );
  }

  if (comp.kind === 'dc_isolator_4p') {
    const closed = comp.breakerClosed !== false;
    return wrapSvg(
      <>
        {/* Top 4 Screw Terminals (1, 3, 5, 7) */}
        <rect x="10" y="6" width="86" height="104" rx="5" fill="#cbd5e1" stroke={housingStroke} strokeWidth="1.8" />
        {[20, 42, 64, 86].map((tx, i) => (
          <g key={`iso_t_${i}`}>
            <rect x={tx - 6} y="6" width="12" height="14" rx="2" fill="#475569" />
            <circle cx={tx} cy="13" r="3.5" fill="#e2e8f0" />
            <rect x={tx - 6} y="96" width="12" height="14" rx="2" fill="#475569" />
            <circle cx={tx} cy="103" r="3.5" fill="#e2e8f0" />
          </g>
        ))}
        {/* Square Yellow Rotary Plate */}
        <rect x="16" y="24" width="74" height="68" rx="4" fill="#facc15" stroke="#ca8a04" strokeWidth="1.8" />
        <text x="53" y="34" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="bold">
          ON · DC 1200V
        </text>
        <text x="53" y="88" textAnchor="middle" fill="#dc2626" fontSize="6.5" fontWeight="bold">
          {closed ? 'CLOSED (ON)' : 'OFF / LOCK'}
        </text>
        {/* Center Red Rotary Knob */}
        <circle cx="53" cy="58" r="20" fill="#fef08a" stroke="#a16207" strokeWidth="1.2" />
        <g transform={closed ? 'translate(53, 58) rotate(0)' : 'translate(53, 58) rotate(90)'}>
          <rect x="-7" y="-17" width="14" height="34" rx="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          <line x1="0" y1="-13" x2="0" y2="13" stroke="#fca5a5" strokeWidth="1.5" />
        </g>
      </>
    );
  }

  if (comp.kind === 'dc_mcb' || comp.kind === 'ac_mcb') {
    const isDc = comp.kind === 'dc_mcb';
    const closed = comp.breakerClosed !== false;
    return wrapSvg(
      <>
        {/* 2-Module DIN Rail Breaker */}
        <rect
          x="8"
          y="6"
          width="64"
          height="88"
          rx="4"
          fill={dinBodyFill}
          stroke={housingStroke}
          strokeWidth="1.8"
        />
        <line x1="40" y1="6" x2="40" y2="94" stroke="#94a3b8" strokeWidth="1" />
        {/* Screw Terminals Top & Bottom */}
        {[24, 56].map((tx, i) => (
          <g key={`mcb_t_${i}`}>
            <circle cx={tx} cy="12" r="4" fill="#64748b" stroke="#334155" />
            <circle cx={tx} cy="88" r="4" fill="#64748b" stroke="#334155" />
          </g>
        ))}
        <text x="40" y="26" textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="bold">
          {isDc ? `DC C${comp.ratedAmps ?? 16}` : `AC C${comp.ratedAmps ?? 40}`}
        </text>
        {/* Status Indicator Window */}
        <rect x="21" y="30" width="14" height="6" rx="1" fill={closed ? '#dc2626' : '#16a34a'} />
        <rect x="45" y="30" width="14" height="6" rx="1" fill={closed ? '#dc2626' : '#16a34a'} />
        {/* Dual Linked Red Breaker Toggles */}
        <rect
          x="16"
          y={closed ? 40 : 54}
          width="48"
          height="14"
          rx="3"
          fill={isDc ? '#dc2626' : closed ? '#10b981' : '#ef4444'}
          stroke="#7f1d1d"
          strokeWidth="1.2"
        />
        <text x="40" y={closed ? 50 : 64} textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="bold">
          {closed ? 'ON' : 'OFF'}
        </text>
        <text x="40" y="79" textAnchor="middle" fill="#334155" fontSize="6.5" fontWeight="bold">
          {isDc ? '1000V DC' : '230/400V'}
        </text>
      </>
    );
  }

  if (comp.kind === 'dc_fuse') {
    return wrapSvg(
      <>
        {/* 1-Pole White DIN gPV 10x38 String Fuse Carrier */}
        <rect
          x="14"
          y="6"
          width="38"
          height="86"
          rx="4"
          fill={dinBodyFill}
          stroke={housingStroke}
          strokeWidth="1.8"
        />
        <circle cx="33" cy="13" r="4.2" fill="#64748b" stroke="#334155" />
        <circle cx="33" cy="85" r="4.2" fill="#64748b" stroke="#334155" />
        <text x="33" y="28" textAnchor="middle" fill="#0f172a" fontSize="6.5" fontWeight="bold">
          gPV 10×38
        </text>
        <text x="33" y="37" textAnchor="middle" fill="#475569" fontSize="6">
          {comp.ratedAmps ?? 30}A 1000V
        </text>
        {/* Pull Tab & Indicator LED */}
        <rect x="20" y="42" width="26" height="30" rx="3" fill="#e2e8f0" stroke="#94a3b8" />
        <circle cx="33" cy="54" r="3.5" fill={energized ? '#ef4444' : '#64748b'} />
        <text x="33" y="67" textAnchor="middle" fill="#0f172a" fontSize="6" fontWeight="bold">
          FUSE
        </text>
      </>
    );
  }

  if (comp.kind === 'battery_fuse_classt') {
    return wrapSvg(
      <>
        {/* Black Insulated Class-T Battery Fuse Block */}
        <rect
          x="14"
          y="6"
          width="40"
          height="96"
          rx="5"
          fill="#0f172a"
          stroke={housingStroke}
          strokeWidth="2"
        />
        {/* Heavy Silver Bolted Lugs Top & Bottom */}
        <rect x="20" y="8" width="28" height="16" rx="2" fill="#cbd5e1" stroke="#475569" />
        <circle cx="34" cy="16" r="4.5" fill="#64748b" stroke="#1e293b" />
        <rect x="20" y="84" width="28" height="16" rx="2" fill="#cbd5e1" stroke="#475569" />
        <circle cx="34" cy="92" r="4.5" fill="#64748b" stroke="#1e293b" />
        {/* White Ceramic Class-T Barrel Fuse */}
        <rect x="22" y="28" width="24" height="52" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
        <rect x="22" y="42" width="24" height="22" fill="#1e293b" />
        <text x="34" y="52" textAnchor="middle" fill="#ffffff" fontSize="6.8" fontWeight="bold">
          CLASS-T
        </text>
        <text x="34" y="61" textAnchor="middle" fill="#fbbf24" fontSize="7" fontWeight="bold">
          {comp.ratedAmps ?? 200}A
        </text>
      </>
    );
  }

  if (comp.kind === 'dc_spd') {
    return wrapSvg(
      <>
        {/* White 2-Module DIN DC SPD Type 2 with Pluggable Cartridges */}
        <rect
          x="8"
          y="6"
          width="64"
          height="84"
          rx="4"
          fill={dinBodyFill}
          stroke={housingStroke}
          strokeWidth="1.8"
        />
        <line x1="40" y1="6" x2="40" y2="90" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="22" cy="12" r="4" fill="#64748b" stroke="#334155" />
        <circle cx="58" cy="12" r="4" fill="#64748b" stroke="#334155" />
        <circle cx="40" cy="84" r="4" fill="#16a34a" stroke="#14532d" />
        {/* Dual Removable Varistor Modules */}
        <rect x="13" y="22" width="23" height="52" rx="3" fill="#e2e8f0" stroke="#64748b" />
        <rect x="44" y="22" width="23" height="52" rx="3" fill="#e2e8f0" stroke="#64748b" />
        {/* Green / Red Status Flags */}
        <rect x="18" y="26" width="13" height="8" rx="1.5" fill={fault ? '#dc2626' : '#16a34a'} />
        <rect x="49" y="26" width="13" height="8" rx="1.5" fill={fault ? '#dc2626' : '#16a34a'} />
        <text x="24.5" y="49" textAnchor="middle" fill="#0f172a" fontSize="6.5" fontWeight="bold">
          DC
        </text>
        <text x="55.5" y="49" textAnchor="middle" fill="#0f172a" fontSize="6.5" fontWeight="bold">
          SPD
        </text>
        <text x="40" y="66" textAnchor="middle" fill="#334155" fontSize="6" fontWeight="bold">
          T2 · {comp.ratedVolts ?? 1000}V
        </text>
      </>
    );
  }

  if (comp.kind === 'dc_combiner') {
    return wrapSvg(
      <>
        {/* Light Grey PV Combiner Steel/ABS Box */}
        <rect
          x="6"
          y="6"
          width="124"
          height="98"
          rx="6"
          fill="#e2e8f0"
          stroke={housingStroke}
          strokeWidth="2"
        />
        <rect x="12" y="12" width="112" height="82" rx="4" fill="#f1f5f9" stroke="#cbd5e1" />
        <text x="68" y="24" textAnchor="middle" fill="#0f172a" fontSize="7.5" fontWeight="bold">
          PV COMBINER BOX
        </text>
        <text x="68" y="34" textAnchor="middle" fill="#475569" fontSize="6">
          DC 1000V · PV2 INPUT · SPD
        </text>
        {/* Inspection Door Window & Latches */}
        <rect x="20" y="40" width="96" height="40" rx="3" fill="#cbd5e1" stroke="#94a3b8" />
        <rect x="40" y="48" width="56" height="18" rx="2" fill="#1e293b" />
        <text x="68" y="60" textAnchor="middle" fill="#34d399" fontSize="7" fontWeight="bold">
          {energized ? 'PV LINK ON' : 'BREAKER + SPD'}
        </text>
        {/* Bottom Cable Glands */}
        {[24, 44, 64, 84, 104, 120].map((gx, i) => (
          <rect
            key={`gl_${i}`}
            x={gx - 4}
            y="102"
            width="8"
            height="12"
            rx="2"
            fill={i % 2 === 0 ? '#dc2626' : '#1e293b'}
            stroke="#64748b"
            strokeWidth="0.8"
          />
        ))}
      </>
    );
  }

  if (comp.kind === 'ac_ats') {
    return wrapSvg(
      <>
        {/* Realistic Motorized Dual-Power DIN ATS Module */}
        <rect x="6" y="8" width="116" height="99" rx="5" fill={dinBodyFill} stroke={housingStroke} strokeWidth="2" />
        {/* Top & Bottom Terminal Blocks */}
        {[20, 40, 86, 106].map((tx, idx) => (
          <g key={`ats_top_${idx}`}>
            <rect x={tx - 6} y="6" width="12" height="11" rx="1.5" fill="#334155" />
            <circle cx={tx} cy="11.5" r="3" fill="#cbd5e1" />
          </g>
        ))}
        {[48, 80].map((tx, idx) => (
          <g key={`ats_bot_${idx}`}>
            <rect x={tx - 6} y="97" width="12" height="11" rx="1.5" fill="#334155" />
            <circle cx={tx} cy="102.5" r="3" fill="#cbd5e1" />
          </g>
        ))}
        {/* Dark Motorized Actuator Front Panel */}
        <rect x="14" y="22" width="100" height="70" rx="4" fill="#0f172a" stroke="#334155" />
        {/* Source A / B Status LEDs */}
        <circle cx="28" cy="34" r="3.5" fill={energized ? '#22c55e' : '#475569'} />
        <text x="36" y="36.5" fill="#94a3b8" fontSize="6" fontWeight="bold">A:GRID</text>
        <circle cx="76" cy="34" r="3.5" fill={energized ? '#f59e0b' : '#475569'} />
        <text x="84" y="36.5" fill="#94a3b8" fontSize="6" fontWeight="bold">B:INV</text>
        {/* Mechanical Red Rotary Selector Handle */}
        <circle cx="64" cy="58" r="14" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
        <rect x="59" y="45" width="10" height="26" rx="2" fill="#dc2626" transform="rotate(-25 64 58)" />
        <text x="64" y="84" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="bold">
          ATS {comp.ratedAmps ?? 63}A AUTO
        </text>
      </>
    );
  }

  if (comp.kind === 'smart_meter') {
    return wrapSvg(
      <>
        {/* Realistic DIN-Rail Bi-Directional Smart Energy Meter */}
        <rect x="8" y="8" width="89" height="99" rx="5" fill={dinBodyFill} stroke={housingStroke} strokeWidth="2" />
        {/* Top & Bottom Screw Terminals */}
        {[24, 52].map((tx, i) => (
          <g key={`sm_t_${i}`}>
            <rect x={tx - 6} y="6" width="12" height="10" rx="1.5" fill="#334155" />
            <circle cx={tx} cy="11" r="3" fill="#cbd5e1" />
            <rect x={tx - 6} y="98" width="12" height="10" rx="1.5" fill="#334155" />
            <circle cx={tx} cy="103" r="3" fill="#cbd5e1" />
          </g>
        ))}
        <rect x="78" y="98" width="12" height="10" rx="1.5" fill="#0e7490" />
        <circle cx="84" cy="103" r="3" fill="#22d3ee" />
        {/* Backlit Green/Cyan Meter LCD */}
        <rect x="16" y="22" width="73" height="40" rx="3" fill="#064e3b" stroke="#10b981" strokeWidth="1.4" />
        <text x="22" y="34" fill="#6ee7b7" fontSize="6.5" fontWeight="bold">kWh EXPORT</text>
        <text x="52" y="51" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">
          {energized ? '230.4V' : '000.0V'}
        </text>
        {/* Pulse Red LED + Navigation Buttons */}
        <circle cx="24" cy="73" r="3" fill={energized ? '#ef4444' : '#475569'} />
        <text x="31" y="75.5" fill="#475569" fontSize="5.5" fontWeight="bold">1000 imp/kWh</text>
        <rect x="38" y="81" width="28" height="9" rx="2" fill="#334155" />
        <text x="52" y="88" textAnchor="middle" fill="#e2e8f0" fontSize="5.5" fontWeight="bold">SET</text>
      </>
    );
  }

  if (comp.kind === 'grid_source') {
    return wrapSvg(
      <>
        {/* Realistic Utility Distribution Pillar / Grid Feed Cabinet */}
        <rect x="8" y="8" width="89" height="86" rx="5" fill="#cbd5e1" stroke={housingStroke} strokeWidth="2" />
        <rect x="14" y="14" width="77" height="62" rx="3" fill="#1e293b" stroke="#475569" />
        {/* High-Voltage Warning Triangle */}
        <polygon points="52,20 62,36 42,36" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
        <text x="52" y="34" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="bold">⚡</text>
        <text x="52" y="51" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">
          UTILITY GRID
        </text>
        <text x="52" y="64" textAnchor="middle" fill="#34d399" fontSize="8" fontWeight="bold">
          230V · 50Hz
        </text>
        {/* Bottom Cable Entry Glands */}
        {[30, 54, 78].map((gx, i) => (
          <rect
            key={`gr_g_${i}`}
            x={gx - 5}
            y="84"
            width="10"
            height="12"
            rx="2"
            fill={i === 0 ? '#dc2626' : i === 1 ? '#2563eb' : '#16a34a'}
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        ))}
      </>
    );
  }

  if (comp.kind === 'ac_lamp') {
    return wrapSvg(
      <>
        {energized && (
          <circle cx="38" cy="36" r="38" fill="rgba(253, 224, 71, 0.35)" />
        )}
        {/* Realistic Frosted/Glowing LED Bulb Globe */}
        <path
          d="M19 41 C19 16, 57 16, 57 41 C57 53, 49 58, 48 67 L28 67 C27 58, 19 53, 19 41 Z"
          fill={energized ? 'url(#bulbGlassOn)' : 'url(#bulbGlassOff)'}
          stroke={energized ? '#eab308' : '#64748b'}
          strokeWidth="1.8"
        />
        {/* Internal Filament / LED Die */}
        <path
          d="M31 54 L34 38 L42 38 L45 54"
          fill="none"
          stroke={energized ? '#ea580c' : '#94a3b8'}
          strokeWidth="1.6"
        />
        {/* Edison E27 Threaded Aluminum Screw Base */}
        <rect x="28" y="67" width="20" height="16" rx="2" fill="url(#metalSilver)" stroke="#334155" strokeWidth="1.1" />
        <line x1="28" y1="71" x2="48" y2="71" stroke="#475569" strokeWidth="1.3" />
        <line x1="28" y1="75" x2="48" y2="75" stroke="#475569" strokeWidth="1.3" />
        <line x1="28" y1="79" x2="48" y2="79" stroke="#475569" strokeWidth="1.3" />
        <path d="M32 83 L44 83 L40 87 L36 87 Z" fill="#1e293b" />
        <line x1="26" y1="86" x2="26" y2="100" stroke="#ef4444" strokeWidth="2.5" />
        <line x1="50" y1="86" x2="50" y2="100" stroke="#3b82f6" strokeWidth="2.5" />
      </>
    );
  }

  if (comp.kind === 'ac_pump') {
    return wrapSvg(
      <>
        {/* Realistic Royal-Blue Centrifugal Water Pump + 3-Phase Induction Motor Housing */}
        {/* Left Centrifugal Volute Pump Head */}
        {/* Top Discharge Flange & Neck */}
        <rect x="19" y="34" width="18" height="22" fill="url(#pumpBlueVolute)" stroke="#0f2561" strokeWidth="1" />
        <ellipse cx="28" cy="33" rx="16" ry="5.5" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1.4" />
        <ellipse cx="28" cy="33" rx="8.5" ry="2.8" fill="#091122" />
        {/* Flange Bolts (Top) */}
        {[16, 23, 33, 40].map((bx) => (
          <circle key={`tfb_${bx}`} cx={bx} cy="33" r="1.4" fill="#dbeafe" />
        ))}

        {/* Cast-Iron Volute Spiral Chamber & Left Mounting Foot */}
        <path
          d="M12 104 L18 88 L44 88 L46 112 L10 112 Z"
          fill="#1e3a8a"
          stroke="#0f2561"
          strokeWidth="1.2"
        />
        <ellipse cx="32" cy="74" rx="22" ry="24" fill="url(#pumpBlueVolute)" stroke="#1e3a8a" strokeWidth="1.5" />
        {/* Front/Left Suction Flange Ring + 6 Bolts */}
        <ellipse cx="16" cy="74" rx="10" ry="20" fill="#2563eb" stroke="#60a5fa" strokeWidth="1.2" />
        <ellipse cx="15" cy="74" rx="5.5" ry="11" fill="#091122" stroke="#1d4ed8" strokeWidth="1" />
        {[57, 63, 74, 85, 91].map((by, idx) => (
          <circle
            key={`sfb_${idx}`}
            cx={idx === 2 ? 9 : 13}
            cy={by}
            r="1.5"
            fill="#dbeafe"
          />
        ))}
        {/* Shaft Coupling Housing Bridge */}
        <rect x="46" y="54" width="12" height="38" fill="#1e40af" stroke="#0f2561" strokeWidth="1" />

        {/* Finned Blue Induction Motor Stator Cylinder */}
        <rect
          x="56"
          y="42"
          width="74"
          height="62"
          rx="4"
          fill="url(#pumpBlueBody)"
          stroke="#0f2561"
          strokeWidth="1.4"
        />
        {/* Motor Mounting Base Feet with Bolt Slots */}
        <path
          d="M60 102 L126 102 L130 114 L56 114 Z"
          fill="#1e3a8a"
          stroke="#0f2561"
          strokeWidth="1.2"
        />
        <rect x="66" y="106" width="12" height="5" rx="2" fill="#091122" />
        <rect x="108" y="106" width="12" height="5" rx="2" fill="#091122" />

        {/* Longitudinal Horizontal Cooling Fins */}
        {[47, 53, 59, 65, 71, 77, 83, 89, 95].map((fy) => (
          <g key={`fin_${fy}`}>
            <line x1="58" y1={fy} x2="128" y2={fy} stroke="#60a5fa" strokeOpacity="0.65" strokeWidth="1.1" />
            <line x1="58" y1={fy + 1.5} x2="128" y2={fy + 1.5} stroke="#0f172a" strokeOpacity="0.6" strokeWidth="1" />
          </g>
        ))}

        {/* Riveted Black Aluminum Motor Nameplate */}
        <rect x="70" y="69" width="44" height="24" rx="1.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="0.9" />
        <circle cx="72.5" cy="71.5" r="0.9" fill="#e2e8f0" />
        <circle cx="111.5" cy="71.5" r="0.9" fill="#e2e8f0" />
        <circle cx="72.5" cy="90.5" r="0.9" fill="#e2e8f0" />
        <circle cx="111.5" cy="90.5" r="0.9" fill="#e2e8f0" />
        <text x="92" y="76" textAnchor="middle" fill="#e2e8f0" fontSize="4.5" fontWeight="bold">
          CENTRIFUGAL PUMP
        </text>
        <text x="92" y="83" textAnchor="middle" fill={energized ? '#34d399' : '#38bdf8'} fontSize="6" fontWeight="bold">
          {(comp.loadKw ?? 2.2).toFixed(1)} kW · 230V
        </text>
        <text x="92" y="89.5" textAnchor="middle" fill="#94a3b8" fontSize="4.2">
          {energized ? 'RUNNING · 2900 RPM' : '50Hz · IP55 · IEC'}
        </text>

        {/* Rounded Blue Rear Fan Cowl / End Bell */}
        <path
          d="M128 43 L140 43 C152 43, 157 57, 157 73 C157 89, 152 103, 140 103 L128 103 Z"
          fill="url(#pumpBlueBody)"
          stroke="#0f2561"
          strokeWidth="1.4"
        />
        <path d="M138 48 C146 53, 149 62, 149 73 C149 84, 146 93, 138 98" fill="none" stroke="#60a5fa" strokeOpacity="0.45" strokeWidth="1.3" />

        {/* Top Blue Terminal Junction Box */}
        <rect
          x="65"
          y="7"
          width="66"
          height="33"
          rx="3"
          fill="url(#pumpBlueBody)"
          stroke="#60a5fa"
          strokeWidth="1.1"
        />
        {/* Left Black M20 Cable Gland */}
        <rect x="54" y="18" width="11" height="11" rx="2" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
        <line x1="57" y1="18" x2="57" y2="29" stroke="#475569" strokeWidth="1.2" />
        {/* Box Corner Screws */}
        <circle cx="69" cy="11" r="1.3" fill="#cbd5e1" />
        <circle cx="127" cy="11" r="1.3" fill="#cbd5e1" />
        <circle cx="69" cy="36" r="1.3" fill="#cbd5e1" />
        <circle cx="127" cy="36" r="1.3" fill="#cbd5e1" />

        {/* Green PE Earth Indicator Terminal on Left */}
        <circle cx="76" cy="18" r="5" fill="#16a34a" stroke="#bbf7d0" strokeWidth="1" />
        <circle cx="76" cy="18" r="2.2" fill="#f8fafc" />
        <text x="76" y="30" textAnchor="middle" fill="#ffffff" fontSize="5.5" fontWeight="bold">
          PE
        </text>

        {/* Orange Terminal Block Plate Inside Box (L, N) */}
        <rect x="85" y="10" width="43" height="22" rx="2" fill="#ea580c" stroke="#fed7aa" strokeWidth="0.9" />
        <circle cx="98" cy="18" r="4.8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
        <circle cx="118" cy="18" r="4.8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
        <text x="98" y="30" textAnchor="middle" fill="#ffffff" fontSize="5.5" fontWeight="bold">
          L
        </text>
        <text x="118" y="30" textAnchor="middle" fill="#ffffff" fontSize="5.5" fontWeight="bold">
          N
        </text>

        {/* Active Running Water Flow & Audio Badge */}
        {energized && (
          <g>
            {/* Discharge Water Jet Pulse */}
            <path d="M24 27 Q28 17 32 27" fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="28" cy="16" r="2.2" fill="#7dd3fc" />
            {/* Circular Blue Sound / Running Badge (matching reference screenshot) */}
            <circle cx="158" cy="24" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
            <polygon points="153,22 156,22 159,19 159,29 156,26 153,26" fill="#38bdf8" />
            <path d="M161.5 21.5 A 3.5 3.5 0 0 1 161.5 26.5" fill="none" stroke="#38bdf8" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        )}
      </>
    );
  }

  if (comp.kind === 'ac_home_load') {
    return wrapSvg(
      <>
        {/* Realistic Residential Distribution Sub-Panel / Load Center */}
        <rect x="8" y="12" width="104" height="84" rx="6" fill={dinBodyFill} stroke={housingStroke} strokeWidth="2" />
        <rect x="14" y="18" width="92" height="54" rx="4" fill="#1e293b" stroke="#475569" />
        {/* Miniature House Load Telemetry Display */}
        <path d="M24 44 L38 30 L52 44 L52 60 L24 60 Z" fill="#0f172a" stroke={energized ? '#fbbf24' : '#64748b'} strokeWidth="1.6" />
        <rect x="34" y="47" width="8" height="13" fill={energized ? '#fef08a' : '#334155'} />
        <text x="79" y="42" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">
          {comp.loadKw ?? 3.5} kW
        </text>
        <text x="79" y="55" textAnchor="middle" fill={energized ? '#34d399' : '#94a3b8'} fontSize="7" fontWeight="bold">
          {energized ? 'AC ACTIVE' : 'STANDBY'}
        </text>
        <text x="60" y="87" textAnchor="middle" fill="#334155" fontSize="7.5" fontWeight="bold">
          HOME DB PANEL
        </text>
      </>
    );
  }

  if (comp.kind === 'dc_load') {
    return wrapSvg(
      <>
        {/* Realistic DC Power Terminal Load Unit */}
        <rect x="8" y="12" width="80" height="68" rx="6" fill="#1e293b" stroke={energized ? '#f59e0b' : '#475569'} strokeWidth="2" />
        <rect x="15" y="20" width="66" height="34" rx="3" fill="#0f172a" stroke="#334155" />
        <text x="48" y="36" textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontWeight="bold">
          DC LOAD
        </text>
        <text x="48" y="49" textAnchor="middle" fill={energized ? '#34d399' : '#94a3b8'} fontSize="7.5" fontWeight="bold">
          {comp.ratedVolts ?? 48}V · {comp.loadKw ?? 0.6}kW
        </text>
        <circle cx="30" cy="66" r="4" fill="#dc2626" stroke="#fca5a5" strokeWidth="1" />
        <circle cx="66" cy="66" r="4" fill="#2563eb" stroke="#93c5fd" strokeWidth="1" />
      </>
    );
  }

  // earth_rod
  return wrapSvg(
    <>
      {/* Copper-Bonded Earthing Rod with Brass Clamp */}
      <rect x="32.5" y="10" width="7" height="36" rx="2" fill="url(#copperGrad)" stroke="#78350f" strokeWidth="1" />
      <rect x="26" y="14" width="20" height="8" rx="2" fill="#eab308" stroke="#854d0e" strokeWidth="1" />
      <circle cx="43" cy="18" r="2.2" fill="#78350f" />
      <line x1="14" y1="47" x2="58" y2="47" stroke="#16a34a" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="21" y1="56" x2="51" y2="56" stroke="#16a34a" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="29" y1="65" x2="43" y2="65" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" />
      <text x="36" y="80" textAnchor="middle" fill={isLight ? '#15803d' : '#4ade80'} fontSize="8" fontWeight="bold">
        PE EARTH ROD
      </text>
    </>
  );
};
