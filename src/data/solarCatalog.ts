export type PanelTechnology =
  | 'N-Type TOPCon'
  | 'N-Type HJT'
  | 'IBC Back-Contact'
  | 'Mono PERC'
  | 'Bifacial Dual-Glass'
  | 'Thin-Film CdTe'
  | 'Polycrystalline';

export interface SolarPanelSpec {
  id: string;
  brand: string;
  model: string;
  technology: PanelTechnology;
  pmaxW: number;
  vocV: number;
  iscA: number;
  vmpV: number;
  impA: number;
  efficiencyPct: number;
  tempCoeffPmpPct: number; // % / °C (negative)
  tempCoeffVocPct: number; // % / °C (negative)
  tempCoeffIscPct: number; // % / °C (positive)
  bifacialGainPct: number; // 0 for monofacial, 10-25 for bifacial
  maxSystemV: 1000 | 1500;
  dimensionsMm: string;
  weightKg: number;
  warrantyYears: number;
}

export type InverterTopology =
  | 'On-Grid String'
  | 'Hybrid ESS'
  | 'Off-Grid MPPT'
  | 'Microinverter'
  | 'Solar Pump VFD';

export interface SolarInverterSpec {
  id: string;
  brand: string;
  model: string;
  topology: InverterTopology;
  phase: '1P 230V' | '3P 400V';
  acRatedKw: number;
  maxPvKw: number;
  mpptCount: number;
  mpptVmin: number;
  mpptVmax: number;
  maxDcV: number;
  maxIscPerMpptA: number;
  maxImpPerMpptA: number;
  efficiencyPct: number;
  batterySupported: boolean;
  batteryVoltageLabel: string;
  ipRating: string;
}

export interface SolarBatterySpec {
  id: string;
  brand: string;
  model: string;
  chemistry: 'LiFePO4 LV' | 'LiFePO4 HV' | 'Gel / Tubular';
  nominalV: number;
  capacityKwh: number;
  dodPct: number;
  maxChargeKw: number;
  cycles: number;
}

export const SOLAR_PANELS: SolarPanelSpec[] = [
  {
    id: 'jinko_tiger_neo_585',
    brand: 'JinkoSolar',
    model: 'Tiger Neo N-Type 585W (JKM585N-72HL4-BDV)',
    technology: 'N-Type TOPCon',
    pmaxW: 585,
    vocV: 52.31,
    iscA: 14.01,
    vmpV: 43.76,
    impA: 13.37,
    efficiencyPct: 22.65,
    tempCoeffPmpPct: -0.29,
    tempCoeffVocPct: -0.25,
    tempCoeffIscPct: 0.045,
    bifacialGainPct: 15,
    maxSystemV: 1500,
    dimensionsMm: '2278 × 1134 × 30',
    weightKg: 32.0,
    warrantyYears: 30,
  },
  {
    id: 'jinko_tiger_440_black',
    brand: 'JinkoSolar',
    model: 'Tiger Neo All-Black 440W (JKM440N-54HL4R-B)',
    technology: 'N-Type TOPCon',
    pmaxW: 440,
    vocV: 39.38,
    iscA: 13.86,
    vmpV: 32.81,
    impA: 13.41,
    efficiencyPct: 22.02,
    tempCoeffPmpPct: -0.29,
    tempCoeffVocPct: -0.25,
    tempCoeffIscPct: 0.045,
    bifacialGainPct: 0,
    maxSystemV: 1500,
    dimensionsMm: '1762 × 1134 × 30',
    weightKg: 22.0,
    warrantyYears: 25,
  },
  {
    id: 'longi_himo7_610',
    brand: 'LONGi Solar',
    model: 'Hi-MO 7 Bifacial 610W (LR5-72HGD-610M)',
    technology: 'Bifacial Dual-Glass',
    pmaxW: 610,
    vocV: 52.4,
    iscA: 14.61,
    vmpV: 44.1,
    impA: 13.84,
    efficiencyPct: 22.8,
    tempCoeffPmpPct: -0.28,
    tempCoeffVocPct: -0.24,
    tempCoeffIscPct: 0.045,
    bifacialGainPct: 18,
    maxSystemV: 1500,
    dimensionsMm: '2278 × 1134 × 30',
    weightKg: 31.8,
    warrantyYears: 30,
  },
  {
    id: 'longi_himox6_450',
    brand: 'LONGi Solar',
    model: 'Hi-MO X6 Explorer 450W (HPBC)',
    technology: 'IBC Back-Contact',
    pmaxW: 450,
    vocV: 39.88,
    iscA: 14.23,
    vmpV: 33.48,
    impA: 13.44,
    efficiencyPct: 23.0,
    tempCoeffPmpPct: -0.28,
    tempCoeffVocPct: -0.24,
    tempCoeffIscPct: 0.045,
    bifacialGainPct: 0,
    maxSystemV: 1500,
    dimensionsMm: '1722 × 1134 × 30',
    weightKg: 20.8,
    warrantyYears: 25,
  },
  {
    id: 'trina_vertex_n_700',
    brand: 'Trina Solar',
    model: 'Vertex N 700W (NEG21C.20)',
    technology: 'N-Type TOPCon',
    pmaxW: 700,
    vocV: 48.6,
    iscA: 18.32,
    vmpV: 40.5,
    impA: 17.29,
    efficiencyPct: 22.5,
    tempCoeffPmpPct: -0.29,
    tempCoeffVocPct: -0.24,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 20,
    maxSystemV: 1500,
    dimensionsMm: '2384 × 1303 × 33',
    weightKg: 38.3,
    warrantyYears: 30,
  },
  {
    id: 'trina_vertex_s_445',
    brand: 'Trina Solar',
    model: 'Vertex S+ Dual-Glass 445W (NEG9R.28)',
    technology: 'Bifacial Dual-Glass',
    pmaxW: 445,
    vocV: 52.6,
    iscA: 10.71,
    vmpV: 44.3,
    impA: 10.05,
    efficiencyPct: 22.3,
    tempCoeffPmpPct: -0.3,
    tempCoeffVocPct: -0.24,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 12,
    maxSystemV: 1500,
    dimensionsMm: '1762 × 1134 × 30',
    weightKg: 21.0,
    warrantyYears: 30,
  },
  {
    id: 'canadian_topbihiku_665',
    brand: 'Canadian Solar',
    model: 'TOPBiHiKu7 665W (CS7N-665TB-AG)',
    technology: 'Bifacial Dual-Glass',
    pmaxW: 665,
    vocV: 45.9,
    iscA: 18.55,
    vmpV: 38.5,
    impA: 17.28,
    efficiencyPct: 21.4,
    tempCoeffPmpPct: -0.29,
    tempCoeffVocPct: -0.25,
    tempCoeffIscPct: 0.05,
    bifacialGainPct: 18,
    maxSystemV: 1500,
    dimensionsMm: '2384 × 1303 × 33',
    weightKg: 37.9,
    warrantyYears: 30,
  },
  {
    id: 'canadian_hiku6_550',
    brand: 'Canadian Solar',
    model: 'HiKu6 Mono PERC 550W (CS6W-550MS)',
    technology: 'Mono PERC',
    pmaxW: 550,
    vocV: 49.6,
    iscA: 14.0,
    vmpV: 41.7,
    impA: 13.2,
    efficiencyPct: 21.5,
    tempCoeffPmpPct: -0.34,
    tempCoeffVocPct: -0.26,
    tempCoeffIscPct: 0.05,
    bifacialGainPct: 0,
    maxSystemV: 1500,
    dimensionsMm: '2261 × 1134 × 35',
    weightKg: 27.6,
    warrantyYears: 25,
  },
  {
    id: 'ja_deepblue4_630',
    brand: 'JA Solar',
    model: 'DeepBlue 4.0 Pro 630W (JAM72D42-630/LB)',
    technology: 'N-Type TOPCon',
    pmaxW: 630,
    vocV: 52.5,
    iscA: 15.1,
    vmpV: 44.0,
    impA: 14.32,
    efficiencyPct: 22.5,
    tempCoeffPmpPct: -0.29,
    tempCoeffVocPct: -0.25,
    tempCoeffIscPct: 0.045,
    bifacialGainPct: 18,
    maxSystemV: 1500,
    dimensionsMm: '2465 × 1134 × 30',
    weightKg: 34.6,
    warrantyYears: 30,
  },
  {
    id: 'sunpower_maxeon6_440',
    brand: 'SunPower (Maxeon)',
    model: 'Maxeon 6 Commercial 440W (SPR-MAX6-440)',
    technology: 'IBC Back-Contact',
    pmaxW: 440,
    vocV: 48.2,
    iscA: 11.4,
    vmpV: 40.5,
    impA: 10.86,
    efficiencyPct: 22.8,
    tempCoeffPmpPct: -0.27,
    tempCoeffVocPct: -0.24,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 0,
    maxSystemV: 1000,
    dimensionsMm: '1872 × 1032 × 40',
    weightKg: 21.8,
    warrantyYears: 40,
  },
  {
    id: 'rec_alpha_pure_430',
    brand: 'REC Solar',
    model: 'REC Alpha Pure-R 430W (HJT)',
    technology: 'N-Type HJT',
    pmaxW: 430,
    vocV: 59.4,
    iscA: 8.89,
    vmpV: 50.5,
    impA: 8.52,
    efficiencyPct: 22.3,
    tempCoeffPmpPct: -0.24,
    tempCoeffVocPct: -0.24,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 0,
    maxSystemV: 1000,
    dimensionsMm: '1730 × 1118 × 30',
    weightKg: 21.5,
    warrantyYears: 25,
  },
  {
    id: 'risen_hyperion_710',
    brand: 'Risen Energy',
    model: 'Hyper-ion HJT 710W (RSM132-8-710BHDG)',
    technology: 'N-Type HJT',
    pmaxW: 710,
    vocV: 50.14,
    iscA: 18.08,
    vmpV: 42.1,
    impA: 16.87,
    efficiencyPct: 22.86,
    tempCoeffPmpPct: -0.24,
    tempCoeffVocPct: -0.22,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 22,
    maxSystemV: 1500,
    dimensionsMm: '2384 × 1303 × 33',
    weightKg: 37.5,
    warrantyYears: 30,
  },
  {
    id: 'qcells_qpeak_585',
    brand: 'Qcells',
    model: 'Q.PEAK DUO XL-G11.3 585W',
    technology: 'Mono PERC',
    pmaxW: 585,
    vocV: 53.46,
    iscA: 13.79,
    vmpV: 44.57,
    impA: 13.13,
    efficiencyPct: 21.4,
    tempCoeffPmpPct: -0.34,
    tempCoeffVocPct: -0.27,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 10,
    maxSystemV: 1500,
    dimensionsMm: '2416 × 1134 × 35',
    weightKg: 30.8,
    warrantyYears: 25,
  },
  {
    id: 'astronergy_astron5_585',
    brand: 'Astronergy (CHINT)',
    model: 'ASTRO N5 Bifacial 585W (CHSM72N(DG)/F-BH)',
    technology: 'N-Type TOPCon',
    pmaxW: 585,
    vocV: 51.82,
    iscA: 14.31,
    vmpV: 43.32,
    impA: 13.51,
    efficiencyPct: 22.65,
    tempCoeffPmpPct: -0.29,
    tempCoeffVocPct: -0.25,
    tempCoeffIscPct: 0.043,
    bifacialGainPct: 15,
    maxSystemV: 1500,
    dimensionsMm: '2278 × 1134 × 30',
    weightKg: 32.1,
    warrantyYears: 30,
  },
  {
    id: 'firstsolar_s7_540',
    brand: 'First Solar',
    model: 'Series 7 TR1 540W (CdTe Thin-Film)',
    technology: 'Thin-Film CdTe',
    pmaxW: 540,
    vocV: 226.4,
    iscA: 2.98,
    vmpV: 189.2,
    impA: 2.86,
    efficiencyPct: 19.3,
    tempCoeffPmpPct: -0.32,
    tempCoeffVocPct: -0.28,
    tempCoeffIscPct: 0.04,
    bifacialGainPct: 0,
    maxSystemV: 1500,
    dimensionsMm: '2300 × 1215 × 47',
    weightKg: 37.1,
    warrantyYears: 30,
  },
  {
    id: 'poly_classic_340',
    brand: 'Classic Poly-Si',
    model: 'Standard Polycrystalline 340W (72-Cell)',
    technology: 'Polycrystalline',
    pmaxW: 340,
    vocV: 46.2,
    iscA: 9.42,
    vmpV: 37.8,
    impA: 9.0,
    efficiencyPct: 17.5,
    tempCoeffPmpPct: -0.4,
    tempCoeffVocPct: -0.31,
    tempCoeffIscPct: 0.05,
    bifacialGainPct: 0,
    maxSystemV: 1000,
    dimensionsMm: '1956 × 992 × 40',
    weightKg: 22.5,
    warrantyYears: 25,
  },
];

export const SOLAR_INVERTERS: SolarInverterSpec[] = [
  {
    id: 'huawei_sun2000_10ktl',
    brand: 'Huawei',
    model: 'SUN2000-10KTL-M1 (3P Hybrid Ready)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 10,
    maxPvKw: 15,
    mpptCount: 2,
    mpptVmin: 200,
    mpptVmax: 950,
    maxDcV: 1100,
    maxIscPerMpptA: 19.5,
    maxImpPerMpptA: 13.5,
    efficiencyPct: 98.6,
    batterySupported: true,
    batteryVoltageLabel: '600–980V HV LUNA2000',
    ipRating: 'IP65',
  },
  {
    id: 'huawei_sun2000_100ktl',
    brand: 'Huawei',
    model: 'SUN2000-100KTL-M2 (Commercial 3P)',
    topology: 'On-Grid String',
    phase: '3P 400V',
    acRatedKw: 100,
    maxPvKw: 150,
    mpptCount: 10,
    mpptVmin: 200,
    mpptVmax: 1000,
    maxDcV: 1100,
    maxIscPerMpptA: 40,
    maxImpPerMpptA: 30,
    efficiencyPct: 98.8,
    batterySupported: false,
    batteryVoltageLabel: '—',
    ipRating: 'IP66',
  },
  {
    id: 'sma_stp_10se',
    brand: 'SMA',
    model: 'Sunny Tripower 10.0 Smart Energy',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 10,
    maxPvKw: 15,
    mpptCount: 2,
    mpptVmin: 280,
    mpptVmax: 800,
    maxDcV: 1000,
    maxIscPerMpptA: 25,
    maxImpPerMpptA: 18,
    efficiencyPct: 98.2,
    batterySupported: true,
    batteryVoltageLabel: '150–600V HV',
    ipRating: 'IP65',
  },
  {
    id: 'sma_sb_50',
    brand: 'SMA',
    model: 'Sunny Boy 5.0 (SB5.0-1AV-41)',
    topology: 'On-Grid String',
    phase: '1P 230V',
    acRatedKw: 5,
    maxPvKw: 7.5,
    mpptCount: 2,
    mpptVmin: 175,
    mpptVmax: 500,
    maxDcV: 600,
    maxIscPerMpptA: 18,
    maxImpPerMpptA: 15,
    efficiencyPct: 97.0,
    batterySupported: false,
    batteryVoltageLabel: '—',
    ipRating: 'IP65',
  },
  {
    id: 'fronius_symo_gen24_10',
    brand: 'Fronius',
    model: 'Symo GEN24 10.0 Plus (3P)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 10,
    maxPvKw: 15,
    mpptCount: 2,
    mpptVmin: 278,
    mpptVmax: 800,
    maxDcV: 1000,
    maxIscPerMpptA: 37.5,
    maxImpPerMpptA: 25,
    efficiencyPct: 98.2,
    batterySupported: true,
    batteryVoltageLabel: '160–700V HV BYD',
    ipRating: 'IP66',
  },
  {
    id: 'fronius_primo_gen24_6',
    brand: 'Fronius',
    model: 'Primo GEN24 6.0 Plus (1P)',
    topology: 'Hybrid ESS',
    phase: '1P 230V',
    acRatedKw: 6,
    maxPvKw: 9,
    mpptCount: 2,
    mpptVmin: 170,
    mpptVmax: 530,
    maxDcV: 600,
    maxIscPerMpptA: 33,
    maxImpPerMpptA: 22,
    efficiencyPct: 97.6,
    batterySupported: true,
    batteryVoltageLabel: '160–500V HV',
    ipRating: 'IP66',
  },
  {
    id: 'deye_sun_12k_sg04lp3',
    brand: 'Deye',
    model: 'SUN-12K-SG04LP3-EU (3P LV Hybrid)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 12,
    maxPvKw: 15.6,
    mpptCount: 2,
    mpptVmin: 200,
    mpptVmax: 650,
    maxDcV: 800,
    maxIscPerMpptA: 34,
    maxImpPerMpptA: 26,
    efficiencyPct: 97.6,
    batterySupported: true,
    batteryVoltageLabel: '48V LV (40–60V)',
    ipRating: 'IP65',
  },
  {
    id: 'deye_sun_8k_sg01lp1',
    brand: 'Deye',
    model: 'SUN-8K-SG01LP1-EU (1P LV Hybrid)',
    topology: 'Hybrid ESS',
    phase: '1P 230V',
    acRatedKw: 8,
    maxPvKw: 10.4,
    mpptCount: 2,
    mpptVmin: 150,
    mpptVmax: 425,
    maxDcV: 500,
    maxIscPerMpptA: 34,
    maxImpPerMpptA: 26,
    efficiencyPct: 97.6,
    batterySupported: true,
    batteryVoltageLabel: '48V LV (40–60V)',
    ipRating: 'IP65',
  },
  {
    id: 'sungrow_sh10rt',
    brand: 'Sungrow',
    model: 'SH10RT-V112 (3P Hybrid)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 10,
    maxPvKw: 15,
    mpptCount: 2,
    mpptVmin: 200,
    mpptVmax: 950,
    maxDcV: 1000,
    maxIscPerMpptA: 32,
    maxImpPerMpptA: 25,
    efficiencyPct: 98.4,
    batterySupported: true,
    batteryVoltageLabel: '150–600V HV',
    ipRating: 'IP65',
  },
  {
    id: 'growatt_spf_5000_es',
    brand: 'Growatt',
    model: 'SPF 5000 ES (Off-Grid MPPT)',
    topology: 'Off-Grid MPPT',
    phase: '1P 230V',
    acRatedKw: 5,
    maxPvKw: 6,
    mpptCount: 1,
    mpptVmin: 120,
    mpptVmax: 430,
    maxDcV: 450,
    maxIscPerMpptA: 27,
    maxImpPerMpptA: 22,
    efficiencyPct: 93.0,
    batterySupported: true,
    batteryVoltageLabel: '48V LV',
    ipRating: 'IP20',
  },
  {
    id: 'growatt_mod_15ktl3_xh',
    brand: 'Growatt',
    model: 'MOD 15KTL3-XH (3P Hybrid)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 15,
    maxPvKw: 30,
    mpptCount: 2,
    mpptVmin: 140,
    mpptVmax: 1000,
    maxDcV: 1100,
    maxIscPerMpptA: 20,
    maxImpPerMpptA: 16,
    efficiencyPct: 98.6,
    batterySupported: true,
    batteryVoltageLabel: '600–980V HV',
    ipRating: 'IP66',
  },
  {
    id: 'victron_multiplus_48_5000',
    brand: 'Victron Energy',
    model: 'MultiPlus-II 48/5000 + SmartSolar 250/100',
    topology: 'Off-Grid MPPT',
    phase: '1P 230V',
    acRatedKw: 4.5,
    maxPvKw: 5.8,
    mpptCount: 1,
    mpptVmin: 60,
    mpptVmax: 245,
    maxDcV: 250,
    maxIscPerMpptA: 70,
    maxImpPerMpptA: 70,
    efficiencyPct: 95.0,
    batterySupported: true,
    batteryVoltageLabel: '48V LV (Smart ESS)',
    ipRating: 'IP22 / IP43',
  },
  {
    id: 'goodwe_gw10k_et',
    brand: 'GoodWe',
    model: 'GW10K-ET Plus+ (3P Hybrid)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 10,
    maxPvKw: 15,
    mpptCount: 2,
    mpptVmin: 200,
    mpptVmax: 850,
    maxDcV: 1000,
    maxIscPerMpptA: 21.2,
    maxImpPerMpptA: 15,
    efficiencyPct: 98.2,
    batterySupported: true,
    batteryVoltageLabel: '180–600V HV',
    ipRating: 'IP66',
  },
  {
    id: 'solis_s6_15k_eh3p',
    brand: 'Solis',
    model: 'S6-EH3P15K-H-EU (3P Hybrid)',
    topology: 'Hybrid ESS',
    phase: '3P 400V',
    acRatedKw: 15,
    maxPvKw: 24,
    mpptCount: 4,
    mpptVmin: 200,
    mpptVmax: 850,
    maxDcV: 1000,
    maxIscPerMpptA: 25,
    maxImpPerMpptA: 16,
    efficiencyPct: 97.9,
    batterySupported: true,
    batteryVoltageLabel: '120–600V HV',
    ipRating: 'IP66',
  },
  {
    id: 'voltronic_axpert_11k',
    brand: 'Voltronic / Axpert',
    model: 'Axpert MAX II 11kW Twin (Off-Grid)',
    topology: 'Off-Grid MPPT',
    phase: '1P 230V',
    acRatedKw: 11,
    maxPvKw: 11,
    mpptCount: 2,
    mpptVmin: 90,
    mpptVmax: 450,
    maxDcV: 500,
    maxIscPerMpptA: 27,
    maxImpPerMpptA: 27,
    efficiencyPct: 93.5,
    batterySupported: true,
    batteryVoltageLabel: '48V LV',
    ipRating: 'IP20',
  },
  {
    id: 'enphase_iq8hc',
    brand: 'Enphase',
    model: 'IQ8HC Microinverter (Per-Module)',
    topology: 'Microinverter',
    phase: '1P 230V',
    acRatedKw: 0.38,
    maxPvKw: 0.56,
    mpptCount: 1,
    mpptVmin: 29.5,
    mpptVmax: 45,
    maxDcV: 60,
    maxIscPerMpptA: 25,
    maxImpPerMpptA: 14,
    efficiencyPct: 97.5,
    batterySupported: false,
    batteryVoltageLabel: 'AC-Coupled IQ Battery',
    ipRating: 'IP67',
  },
  {
    id: 'invt_bpd_15kw_pump',
    brand: 'INVTSolar',
    model: 'BPD 15kW 3P Solar Pump Inverter (VFD)',
    topology: 'Solar Pump VFD',
    phase: '3P 400V',
    acRatedKw: 15,
    maxPvKw: 20,
    mpptCount: 1,
    mpptVmin: 350,
    mpptVmax: 780,
    maxDcV: 850,
    maxIscPerMpptA: 42,
    maxImpPerMpptA: 35,
    efficiencyPct: 97.8,
    batterySupported: false,
    batteryVoltageLabel: '—',
    ipRating: 'IP54',
  },
];

export const SOLAR_BATTERIES: SolarBatterySpec[] = [
  {
    id: 'none',
    brand: 'No Battery',
    model: 'Grid-Tied Only (Without Storage)',
    chemistry: 'LiFePO4 LV',
    nominalV: 0,
    capacityKwh: 0,
    dodPct: 0,
    maxChargeKw: 0,
    cycles: 0,
  },
  {
    id: 'deye_rw_m61',
    brand: 'Deye',
    model: 'RW-M6.1 (51.2V 120Ah)',
    chemistry: 'LiFePO4 LV',
    nominalV: 51.2,
    capacityKwh: 6.14,
    dodPct: 90,
    maxChargeKw: 5.0,
    cycles: 6000,
  },
  {
    id: 'pylontech_us5000',
    brand: 'Pylontech',
    model: 'US5000 (48V 100Ah)',
    chemistry: 'LiFePO4 LV',
    nominalV: 48,
    capacityKwh: 4.8,
    dodPct: 95,
    maxChargeKw: 4.8,
    cycles: 6000,
  },
  {
    id: 'huawei_luna_15',
    brand: 'Huawei',
    model: 'LUNA2000-15-S0 (HV Rack)',
    chemistry: 'LiFePO4 HV',
    nominalV: 400,
    capacityKwh: 15.0,
    dodPct: 100,
    maxChargeKw: 5.0,
    cycles: 6000,
  },
  {
    id: 'byd_hvs_102',
    brand: 'BYD',
    model: 'Battery-Box Premium HVS 10.2',
    chemistry: 'LiFePO4 HV',
    nominalV: 409,
    capacityKwh: 10.24,
    dodPct: 95,
    maxChargeKw: 10.2,
    cycles: 6000,
  },
  {
    id: 'gel_tubular_96',
    brand: 'Tubular / Gel',
    model: '4 × 12V 200Ah Deep-Cycle Bank',
    chemistry: 'Gel / Tubular',
    nominalV: 48,
    capacityKwh: 9.6,
    dodPct: 50,
    maxChargeKw: 2.0,
    cycles: 1500,
  },
];

export interface SolarSimulationInput {
  panel: SolarPanelSpec;
  inverter: SolarInverterSpec;
  battery: SolarBatterySpec;
  batteryCount: number;
  seriesPerString: number;
  parallelStrings: number;
  irradianceWm2: number; // 0..1200
  ambientTempC: number; // -10..55
  minSiteTempC: number; // -15..25 (for cold Voc check)
  tiltDeg: number; // 0..60
  shadingPct: number; // 0..60
  albedoPct: number; // 10..50 (for bifacial)
  loadKw: number; // 0..100
  batterySocPct: number; // 5..100
}

export interface SolarSimulationResult {
  totalPanels: number;
  stcArrayKw: number;
  dcAcRatio: number;
  cellTempC: number;
  vocColdStringV: number;
  vocArrayV: number;
  vmpArrayV: number;
  impArrayA: number;
  iscArrayA: number;
  dcPowerKw: number;
  acPowerKw: number;
  clippedKw: number;
  batteryFlowKw: number; // + charging, - discharging
  gridFlowKw: number; // + export to grid, - import from grid
  autonomyHours: number;
  dailyYieldKwh: number;
  annualYieldMwh: number;
  co2OffsetTonsYr: number;
  recommendedDcFuseA: number;
  recommendedAcBreakerA: number;
  recommendedDcCableMm2: number;
  recommendedAcCableMm2: number;
  checks: {
    vocSafe: boolean;
    mpptInWindow: boolean;
    currentSafe: boolean;
    dcAcHealthy: boolean;
    overallPass: boolean;
  };
  ivCurvePoints: Array<{ v: number; i: number; p: number }>;
  hourlyProfile: Array<{ hour: number; pvKw: number; loadKw: number }>;
}

function pickStandardBreaker(amps: number): number {
  const standards = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];
  return standards.find((s) => s >= amps) ?? Math.ceil(amps / 50) * 50;
}

function pickCableSizeMm2(amps: number): number {
  if (amps <= 18) return 2.5;
  if (amps <= 25) return 4;
  if (amps <= 34) return 6;
  if (amps <= 46) return 10;
  if (amps <= 62) return 16;
  if (amps <= 82) return 25;
  if (amps <= 102) return 35;
  if (amps <= 128) return 50;
  return 70;
}

export function runSolarSimulation(input: SolarSimulationInput): SolarSimulationResult {
  const {
    panel,
    inverter,
    battery,
    batteryCount,
    seriesPerString,
    parallelStrings,
    irradianceWm2,
    ambientTempC,
    minSiteTempC,
    tiltDeg,
    shadingPct,
    albedoPct,
    loadKw,
    batterySocPct,
  } = input;

  const totalPanels = Math.max(1, seriesPerString * parallelStrings);
  const stcArrayKw = (totalPanels * panel.pmaxW) / 1000;
  const dcAcRatio = stcArrayKw / Math.max(0.1, inverter.acRatedKw);

  // NOCT-based cell temperature approximation (NOCT ~ 45°C)
  const cellTempC = ambientTempC + ((45 - 20) / 800) * irradianceWm2;

  // Coldest Voc calculation (IEC 62548 / NEC 690.7)
  const deltaTCold = minSiteTempC - 25;
  const vocColdPanelV = panel.vocV * (1 + (panel.tempCoeffVocPct / 100) * deltaTCold);
  const vocColdStringV = vocColdPanelV * seriesPerString;

  // Operating temperature derating
  const deltaTOp = cellTempC - 25;
  const irrFactor = Math.max(0, irradianceWm2 / 1000);
  const tiltFactor = 1 - Math.abs(tiltDeg - 28) * 0.0022;
  const shadingFactor = 1 - shadingPct / 100;
  const bifacialBoost =
    panel.bifacialGainPct > 0 ? 1 + (panel.bifacialGainPct / 100) * (albedoPct / 30) * 0.65 : 1;

  const vocPanelOp = panel.vocV * (1 + (panel.tempCoeffVocPct / 100) * deltaTOp);
  const vmpPanelOp = panel.vmpV * (1 + (panel.tempCoeffVocPct / 100) * deltaTOp);
  const iscPanelOp =
    panel.iscA * irrFactor * (1 + (panel.tempCoeffIscPct / 100) * deltaTOp) * bifacialBoost;
  const impPanelOp =
    panel.impA *
    irrFactor *
    tiltFactor *
    shadingFactor *
    bifacialBoost *
    (1 + ((panel.tempCoeffPmpPct - panel.tempCoeffVocPct) / 100) * deltaTOp);

  const vocArrayV = vocPanelOp * seriesPerString;
  const vmpArrayV = Math.max(0, vmpPanelOp * seriesPerString);
  const iscArrayA = iscPanelOp * parallelStrings;
  const impArrayA = Math.max(0, impPanelOp * parallelStrings);

  // Raw DC power in kW
  const dcPowerKw = Math.max(0, (vmpArrayV * impArrayA) / 1000);

  // Inverter conversion & clipping
  const invEfficiency = inverter.efficiencyPct / 100;
  const maxConvertibleDcKw = inverter.acRatedKw / invEfficiency;
  const clippedKw = Math.max(0, dcPowerKw - maxConvertibleDcKw);
  const acPowerKw = Math.min(inverter.acRatedKw, dcPowerKw * invEfficiency);

  // Battery & Grid Energy Balance
  const totalBattKwh =
    inverter.batterySupported && battery.id !== 'none'
      ? battery.capacityKwh * Math.max(1, batteryCount)
      : 0;
  const usableBattKwh = totalBattKwh * (battery.dodPct / 100) * (batterySocPct / 100);
  const maxBattPowerKw =
    totalBattKwh > 0 ? battery.maxChargeKw * Math.max(1, batteryCount) : 0;

  let batteryFlowKw = 0; // + charging, - discharging
  let gridFlowKw = 0; // + export, - import

  const netSurplusKw = acPowerKw - loadKw;
  if (netSurplusKw >= 0) {
    if (totalBattKwh > 0 && batterySocPct < 99) {
      batteryFlowKw = Math.min(netSurplusKw, maxBattPowerKw);
    }
    const remainingSurplus = netSurplusKw - batteryFlowKw;
    if (inverter.topology === 'On-Grid String' || inverter.topology === 'Hybrid ESS' || inverter.topology === 'Microinverter') {
      gridFlowKw = remainingSurplus;
    }
  } else {
    const deficitKw = Math.abs(netSurplusKw);
    if (totalBattKwh > 0 && batterySocPct > 100 - battery.dodPct + 2) {
      const dischargeKw = Math.min(deficitKw, maxBattPowerKw, inverter.acRatedKw);
      batteryFlowKw = -dischargeKw;
      const unservedKw = deficitKw - dischargeKw;
      if (inverter.topology !== 'Off-Grid MPPT' && inverter.topology !== 'Solar Pump VFD') {
        gridFlowKw = -unservedKw;
      }
    } else if (inverter.topology !== 'Off-Grid MPPT' && inverter.topology !== 'Solar Pump VFD') {
      gridFlowKw = -deficitKw;
    }
  }

  const autonomyHours = loadKw > 0.05 && usableBattKwh > 0 ? usableBattKwh / loadKw : 0;

  // Daily & Annual estimation (assuming peak sun hours ~ 5.2h scaled by tilt & shading)
  const psh = 5.2 * tiltFactor * shadingFactor * bifacialBoost;
  const dailyYieldKwh = Math.min(inverter.acRatedKw * 9.5, stcArrayKw * psh * invEfficiency * 0.88);
  const annualYieldMwh = (dailyYieldKwh * 365) / 1000;
  const co2OffsetTonsYr = annualYieldMwh * 0.45;

  // Protection & Cable Sizing
  const stringFuseRawA = panel.iscA * 1.56;
  const recommendedDcFuseA = pickStandardBreaker(stringFuseRawA);
  const stringsPerMppt = Math.max(1, Math.ceil(parallelStrings / inverter.mpptCount));
  const dcCurrentPerMpptA = panel.impA * stringsPerMppt;
  const recommendedDcCableMm2 = pickCableSizeMm2(dcCurrentPerMpptA * 1.25);

  const acNominalAmps =
    inverter.phase === '3P 400V'
      ? (inverter.acRatedKw * 1000) / (Math.sqrt(3) * 400)
      : (inverter.acRatedKw * 1000) / 230;
  const recommendedAcBreakerA = pickStandardBreaker(acNominalAmps * 1.25);
  const recommendedAcCableMm2 = pickCableSizeMm2(acNominalAmps * 1.25);

  // Safety checks
  const vocSafe = vocColdStringV <= inverter.maxDcV;
  const mpptInWindow =
    vmpArrayV >= inverter.mpptVmin && vmpArrayV <= inverter.mpptVmax;
  const currentSafe =
    panel.iscA * stringsPerMppt <= inverter.maxIscPerMpptA &&
    panel.impA * stringsPerMppt <= inverter.maxImpPerMpptA * 1.1;
  const dcAcHealthy = dcAcRatio >= 0.75 && dcAcRatio <= 1.55;

  // I-V & P-V Curve Points (32 steps from 0 to vocArrayV)
  const ivCurvePoints: Array<{ v: number; i: number; p: number }> = [];
  const curveSteps = 30;
  const vMaxPlot = Math.max(10, vocArrayV);
  const kneeRatio = vmpArrayV / vMaxPlot;
  for (let idx = 0; idx <= curveSteps; idx++) {
    const ratio = idx / curveSteps;
    const v = ratio * vMaxPlot;
    let iVal = 0;
    if (ratio <= kneeRatio) {
      const slope = (iscArrayA - impArrayA) / Math.max(0.05, kneeRatio);
      iVal = iscArrayA - slope * ratio * 0.85;
    } else {
      const tail = (ratio - kneeRatio) / Math.max(0.05, 1 - kneeRatio);
      iVal = impArrayA * Math.max(0, 1 - Math.pow(tail, 1.8));
    }
    iVal = Math.max(0, iVal);
    ivCurvePoints.push({
      v: Number(v.toFixed(1)),
      i: Number(iVal.toFixed(2)),
      p: Number(((v * iVal) / 1000).toFixed(2)),
    });
  }

  // 24-Hour Simulation Profile
  const hourlyProfile: Array<{ hour: number; pvKw: number; loadKw: number }> = [];
  for (let h = 0; h < 24; h++) {
    const sunBell =
      h >= 6 && h <= 18
        ? Math.sin(((h - 6) / 12) * Math.PI)
        : 0;
    const pvKw = Math.min(
      inverter.acRatedKw,
      stcArrayKw * Math.pow(sunBell, 1.15) * tiltFactor * shadingFactor * bifacialBoost * invEfficiency
    );
    const loadFactor =
      h >= 18 && h <= 22 ? 1.15 : h >= 10 && h <= 16 ? 0.95 : 0.45;
    hourlyProfile.push({
      hour: h,
      pvKw: Number(pvKw.toFixed(2)),
      loadKw: Number((loadKw * loadFactor).toFixed(2)),
    });
  }

  return {
    totalPanels,
    stcArrayKw,
    dcAcRatio,
    cellTempC,
    vocColdStringV,
    vocArrayV,
    vmpArrayV,
    impArrayA,
    iscArrayA,
    dcPowerKw,
    acPowerKw,
    clippedKw,
    batteryFlowKw,
    gridFlowKw,
    autonomyHours,
    dailyYieldKwh,
    annualYieldMwh,
    co2OffsetTonsYr,
    recommendedDcFuseA,
    recommendedAcBreakerA,
    recommendedDcCableMm2,
    recommendedAcCableMm2,
    checks: {
      vocSafe,
      mpptInWindow,
      currentSafe,
      dcAcHealthy,
      overallPass: vocSafe && mpptInWindow && currentSafe,
    },
    ivCurvePoints,
    hourlyProfile,
  };
}
