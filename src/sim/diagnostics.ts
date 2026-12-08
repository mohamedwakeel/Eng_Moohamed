import { getComponentPins } from './catalog';
import {
  CircuitDiagnostic,
  ComponentRuntimeState,
  Potential,
  SchematicComponent,
  SchematicWire,
} from './types';

function isAcPhase(p: Potential): boolean {
  return p === 'L1' || p === 'L2' || p === 'L3';
}

function measureAcrossVoltage(a: Potential[], b: Potential[]): { volts: number; isDc: boolean } {
  if (a.length === 0 || b.length === 0) return { volts: 0, isDc: false };
  const pa = a.find(isAcPhase);
  const pb = b.find(isAcPhase);
  if (pa && pb && pa !== pb) return { volts: 400, isDc: false };
  if ((pa && b.includes('N')) || (pb && a.includes('N'))) return { volts: 230, isDc: false };
  if ((a.includes('DC24') && b.includes('DC0')) || (b.includes('DC24') && a.includes('DC0'))) {
    return { volts: 24, isDc: true };
  }
  return { volts: 0, isDc: false };
}

export function analyzeCircuitDiagnostics(
  components: SchematicComponent[],
  wires: SchematicWire[],
  pinPotentials: Record<string, Potential[]>,
  compState: Record<string, ComponentRuntimeState>,
  shortCircuitActive: boolean,
  shortCircuitMessage: string | null,
  running: boolean
): CircuitDiagnostic[] {
  const diags: CircuitDiagnostic[] = [];
  const compById = new Map(components.map((c) => [c.id, c]));

  // 1. Active Short Circuit
  if (running && shortCircuitActive && shortCircuitMessage) {
    diags.push({
      id: 'diag-short-circuit',
      severity: 'error',
      code: 'SHORT_CIRCUIT',
      titleAr: 'قصر كهربائي مباشر!',
      titleEn: 'Direct Short Circuit!',
      detailAr: shortCircuitMessage,
      detailEn: `Short circuit fault detected: ${shortCircuitMessage}`,
    });
  }

  // 2. Floating / Dangling Wires & Incompatible Wire Types
  const connectedPins = new Set<string>();
  for (const w of wires) {
    const cFrom = compById.get(w.fromCompId);
    const cTo = compById.get(w.toCompId);
    const fromPins = cFrom ? getComponentPins(cFrom) : [];
    const toPins = cTo ? getComponentPins(cTo) : [];
    const fromOk = Boolean(cFrom && fromPins.some((p) => p.id === w.fromPinId));
    const toOk = Boolean(cTo && toPins.some((p) => p.id === w.toPinId));

    if (!fromOk || !toOk) {
      diags.push({
        id: `diag-float-${w.id}`,
        severity: 'warning',
        code: 'FLOATING_WIRE',
        titleAr: 'سلك غير متصل بشكل سليم',
        titleEn: 'Floating / Disconnected Wire',
        detailAr: `السلك ${w.label || w.id} مرتبط بطرف غير موجود.`,
        detailEn: `Wire ${w.label || w.id} references a missing terminal.`,
        wireId: w.id,
      });
      continue;
    }

    connectedPins.add(`${w.fromCompId}:${w.fromPinId}`);
    connectedPins.add(`${w.toCompId}:${w.toPinId}`);

    // Detect incompatible Earth wire carrying live AC phase
    if (running && w.wireType === 'earth') {
      const pots = [
        ...(pinPotentials[`${w.fromCompId}:${w.fromPinId}`] ?? []),
        ...(pinPotentials[`${w.toCompId}:${w.toPinId}`] ?? []),
      ];
      if (pots.some(isAcPhase) || pots.includes('DC24')) {
        diags.push({
          id: `diag-incompat-earth-${w.id}`,
          severity: 'error',
          code: 'INCOMPATIBLE_CONNECTION',
          titleAr: 'توصيل خطأ على سلك التأريض PE',
          titleEn: 'Live Voltage on Earth (PE) Wire',
          detailAr: `السلك المصنّف كأرضي (${w.label || cFrom?.tag}) يحمل جهداً كهربائياً حياً.`,
          detailEn: `Wire marked as Earth (${w.label || cFrom?.tag}) is carrying live voltage.`,
          wireId: w.id,
          compId: cFrom?.id,
        });
      }
    }
  }

  // 3. Per-Component Electrical Checks (Trips, Phase Loss, Phase Reversal, Coil Voltage Mismatch)
  let totalUnusedPins = 0;
  let unusedComps = 0;

  for (const c of components) {
    const st = compState[c.id];
    const pins = getComponentPins(c);

    // Count unused pins (excluding mechanical actuators, junction nodes, & grouped supply rails)
    if (pins.length >= 2 && c.type !== 'junction_node' && !c.type.startsWith('source_')) {
      const unusedOnComp = pins.filter((p) => !connectedPins.has(`${c.id}:${p.id}`)).length;
      if (unusedOnComp > 0) {
        totalUnusedPins += unusedOnComp;
        unusedComps += 1;
      }
    }

    if (!running || !st) continue;

    // Tripped Breaker (Overcurrent)
    if (st.breakerTripped) {
      diags.push({
        id: `diag-brk-trip-${c.id}`,
        severity: 'error',
        code: 'OVERCURRENT_TRIP',
        titleAr: `فصل القاطع ${c.tag} بسبب زيادة التيار`,
        titleEn: `Breaker ${c.tag} Tripped (Overcurrent)`,
        detailAr: st.faultMessage || `تجاوز التيار حدود القاطع ${c.tag} (${c.params.ratedCurrent ?? 16}A).`,
        detailEn: st.faultMessage || `Current exceeded breaker ${c.tag} rating (${c.params.ratedCurrent ?? 16}A).`,
        compId: c.id,
      });
    }

    // Tripped Thermal Overload
    if (c.type === 'overload_3p' && st.tripped) {
      diags.push({
        id: `diag-ol-trip-${c.id}`,
        severity: 'error',
        code: 'OVERLOAD_TRIP',
        titleAr: `فصل الأوفرلود الحراري ${c.tag}`,
        titleEn: `Thermal Overload ${c.tag} Tripped`,
        detailAr: `فصل الأوفرلود ${c.tag} (Class ${c.params.overloadClass ?? 10}) لحماية المحرك. اضغط RESET بعد التبريد.`,
        detailEn: `Overload ${c.tag} (Class ${c.params.overloadClass ?? 10}) tripped. Press RESET after cooling.`,
        compId: c.id,
      });
    }

    // Single Phasing Fault on Motor
    if (c.type === 'motor_3p' && st.fault) {
      diags.push({
        id: `diag-phase-loss-${c.id}`,
        severity: 'error',
        code: 'PHASE_LOSS',
        titleAr: `سقوط فاز على المحرك ${c.tag}`,
        titleEn: `Single-Phasing Fault on ${c.tag}`,
        detailAr: `المحرك ${c.tag} يتغذى بفازين فقط ويسحب تياراً عالياً (${(st.currentAmps ?? 0).toFixed(1)}A).`,
        detailEn: `Motor ${c.tag} lost a phase and draws high locked current (${(st.currentAmps ?? 0).toFixed(1)}A).`,
        compId: c.id,
      });
    }

    // Phase Reversal on Phase Relay
    if (c.type === 'phase_relay' && st.phaseReversed) {
      diags.push({
        id: `diag-phase-rev-${c.id}`,
        severity: 'warning',
        code: 'PHASE_REVERSAL',
        titleAr: `انعكاس تتابع الفازات في ${c.tag}`,
        titleEn: `Phase Sequence Reversal on ${c.tag}`,
        detailAr: `مرحل الفازات ${c.tag} اكتشف انعكاس التتابع (L1-L3-L2) وفتح ملامس الحماية 11-14.`,
        detailEn: `Phase relay ${c.tag} detected reversed sequence (L1-L3-L2) and opened contact 11-14.`,
        compId: c.id,
      });
    }

    // Coil Voltage / AC-DC Mismatch Check
    if (
      ['coil_km', 'coil_ka', 'timer_ton', 'timer_tof', 'timer_star_delta', 'solenoid'].includes(c.type)
    ) {
      const p1 = pinPotentials[`${c.id}:A1`] ?? [];
      const p2 = pinPotentials[`${c.id}:A2`] ?? [];
      const applied = measureAcrossVoltage(p1, p2);
      if (applied.volts > 0) {
        const expectedV = c.params.coilVoltage;
        const expectedType = c.params.coilType;
        if (expectedV && Math.abs(applied.volts - expectedV) > 40) {
          diags.push({
            id: `diag-vmismatch-${c.id}`,
            severity: 'warning',
            code: 'VOLTAGE_MISMATCH',
            titleAr: `عدم توافق جهد الملف ${c.tag}`,
            titleEn: `Coil Voltage Mismatch on ${c.tag}`,
            detailAr: `الملف ${c.tag} مصمم لـ ${expectedV}V لكن الجهد المطبق هو ${applied.volts}V (${applied.isDc ? 'DC' : 'AC'}).`,
            detailEn: `Coil ${c.tag} is rated ${expectedV}V but energized with ${applied.volts}V ${applied.isDc ? 'DC' : 'AC'}.`,
            compId: c.id,
          });
        } else if (expectedType === 'DC' && !applied.isDc) {
          diags.push({
            id: `diag-acdc-${c.id}`,
            severity: 'warning',
            code: 'INCOMPATIBLE_CONNECTION',
            titleAr: `تغذية AC على ملف DC (${c.tag})`,
            titleEn: `AC Applied to DC Coil (${c.tag})`,
            detailAr: `الملف ${c.tag} من نوع DC لكن تم توصيله بتيار متردد AC ${applied.volts}V.`,
            detailEn: `Coil ${c.tag} is DC-rated but wired to ${applied.volts}V AC.`,
            compId: c.id,
          });
        } else if (expectedType === 'AC' && applied.isDc) {
          diags.push({
            id: `diag-dcac-${c.id}`,
            severity: 'warning',
            code: 'INCOMPATIBLE_CONNECTION',
            titleAr: `تغذية DC على ملف AC (${c.tag})`,
            titleEn: `DC Applied to AC Coil (${c.tag})`,
            detailAr: `الملف ${c.tag} من نوع AC لكن تم توصيله بتيار مستمر 24V DC.`,
            detailEn: `Coil ${c.tag} is AC-rated but wired to 24V DC.`,
            compId: c.id,
          });
        }
      }
    }
  }

  // 4. Summary Info for Unused Terminals (only when circuit has components)
  if (components.length > 0 && totalUnusedPins > 0) {
    diags.push({
      id: 'diag-unused-summary',
      severity: 'info',
      code: 'UNUSED_TERMINALS',
      titleAr: `أطراف غير مستخدمة (${totalUnusedPins} طرف)`,
      titleEn: `Unused Terminals (${totalUnusedPins} pins)`,
      detailAr: `يوجد ${totalUnusedPins} طرفاً غير موصل عبر ${unusedComps} عنصر. فعّل "إظهار الأطراف غير المستخدمة" لتمييزها باللون الكهرماني.`,
      detailEn: `${totalUnusedPins} terminals across ${unusedComps} components are unconnected. Toggle "Highlight Unused Terminals" to inspect.`,
    });
  }

  return diags;
}
