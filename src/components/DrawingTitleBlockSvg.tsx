import React from 'react';
import {
  AppLanguage,
  CanvasTheme,
  DrawingStandard,
  ProjectTitleBlock,
} from '../sim/types';

export const TITLE_BLOCK_HEIGHT = 104;

interface DrawingTitleBlockSvgProps {
  x: number;
  y: number;
  width: number;
  titleBlock: ProjectTitleBlock;
  pageLabel: string;
  standard: DrawingStandard;
  theme: CanvasTheme;
  lang: AppLanguage;
  interactive?: boolean;
  onEditClick?: () => void;
  clipIdPrefix?: string;
}

/**
 * Engineering Drawing Title Block (EPLAN / AutoCAD Electrical standard grid)
 * Renders all 13 required fields cleanly in pure SVG with cell clipping
 * so Arabic & English text never overlaps or overflows cell borders.
 */
export const DrawingTitleBlockSvg: React.FC<DrawingTitleBlockSvgProps> = ({
  x,
  y,
  width,
  titleBlock,
  pageLabel,
  standard,
  theme,
  lang,
  interactive = false,
  onEditClick,
  clipIdPrefix = 'tb',
}) => {
  const isLight = theme === 'light';
  const isEn = lang === 'en';
  const h = TITLE_BLOCK_HEIGHT;
  const w = Math.max(680, width);

  const bgFill = isLight ? '#ffffff' : '#15161a';
  const headerBand = isLight ? '#f1f5f9' : '#1d1f25';
  const borderStroke = isLight ? '#0f172a' : '#3c404d';
  const innerStroke = isLight ? '#334155' : '#2e323d';
  const labelFill = isLight ? '#475569' : '#8a919e';
  const valueFill = isLight ? '#0f172a' : '#e6e8ec';
  const accentFill = isLight ? '#0369a1' : '#82cfa0';

  // Proportional column layout across full sheet width (4 main vertical zones)
  const col1W = Math.round(w * 0.21); // Brand + Company
  const col2W = Math.round(w * 0.34); // Project Name (prominent) + Drawing Title + Notes
  const col3W = Math.round(w * 0.25); // Engineer / Prepared / Checked / Approved
  const col4W = w - col1W - col2W - col3W; // Drawing No / Date / Rev / Scale / Page No

  const x1 = col1W;
  const x2 = col1W + col2W;
  const x3 = col1W + col2W + col3W;

  const row1H = 38;
  const row2H = 34;
  const row3H = h - row1H - row2H; // 32px
  const y1 = row1H;
  const y2 = row1H + row2H;

  const col3Mid = x2 + Math.round(col3W / 2);
  const col4Mid = x3 + Math.round(col4W / 2);

  const fontSans = "'Cairo', 'Noto Sans Arabic', 'Tahoma', 'Segoe UI', sans-serif";
  const fontMono = "'JetBrains Mono', 'Consolas', monospace";

  // Helper to clip each cell cleanly
  const clip = (id: string) => `url(#${clipIdPrefix}_${id})`;

  const L = isEn
    ? {
        company: 'COMPANY',
        project: 'PROJECT NAME',
        drawingTitle: 'DRAWING TITLE',
        notes: 'NOTES',
        engineer: 'ENGINEER NAME',
        prepared: 'PREPARED BY',
        checked: 'CHECKED BY',
        approved: 'APPROVED BY',
        drawingNo: 'DRAWING NO.',
        date: 'DATE',
        revision: 'REVISION',
        scale: 'SCALE',
        page: 'PAGE NO.',
        std: 'STANDARD',
      }
    : {
        company: 'الشركة / Company',
        project: 'اسم المشروع / Project Name',
        drawingTitle: 'عنوان المخطط / Drawing Title',
        notes: 'ملاحظات / Notes',
        engineer: 'اسم المهندس / Engineer',
        prepared: 'إعداد / Prepared By',
        checked: 'تدقيق / Checked By',
        approved: 'مصادقة / Approved By',
        drawingNo: 'رقم المخطط / Drawing No.',
        date: 'التاريخ / Date',
        revision: 'المراجعة / Rev',
        scale: 'المقياس / Scale',
        page: 'الصفحة / Page',
        std: 'المعيار / Std',
      };

  const dash = '—';

  return (
    <g
      transform={`translate(${x}, ${y})`}
      pointerEvents={interactive ? 'all' : 'none'}
      className={interactive ? 'cursor-pointer group' : undefined}
      onClick={
        interactive && onEditClick
          ? (e) => {
              e.stopPropagation();
              onEditClick();
            }
          : undefined
      }
    >
      <defs>
        <clipPath id={`${clipIdPrefix}_c1`}>
          <rect x={2} y={2} width={Math.max(10, col1W - 4)} height={h - 4} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_proj`}>
          <rect x={x1 + 3} y={2} width={Math.max(10, col2W - 6)} height={row1H - 3} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_title`}>
          <rect x={x1 + 3} y={y1 + 1} width={Math.max(10, col2W - 6)} height={row2H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_notes`}>
          <rect x={x1 + 3} y={y2 + 1} width={Math.max(10, col2W - 6)} height={row3H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c3a`}>
          <rect x={x2 + 3} y={2} width={Math.max(10, col3W - 6)} height={row1H - 3} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c3bl`}>
          <rect x={x2 + 3} y={y1 + 1} width={Math.max(10, col3Mid - x2 - 6)} height={row2H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c3br`}>
          <rect x={col3Mid + 3} y={y1 + 1} width={Math.max(10, x3 - col3Mid - 6)} height={row2H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c3cl`}>
          <rect x={x2 + 3} y={y2 + 1} width={Math.max(10, col3Mid - x2 - 6)} height={row3H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c3cr`}>
          <rect x={col3Mid + 3} y={y2 + 1} width={Math.max(10, x3 - col3Mid - 6)} height={row3H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c4a`}>
          <rect x={x3 + 3} y={2} width={Math.max(10, col4W - 6)} height={row1H - 3} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c4bl`}>
          <rect x={x3 + 3} y={y1 + 1} width={Math.max(10, col4Mid - x3 - 6)} height={row2H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c4br`}>
          <rect x={col4Mid + 3} y={y1 + 1} width={Math.max(10, w - col4Mid - 6)} height={row2H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c4cl`}>
          <rect x={x3 + 3} y={y2 + 1} width={Math.max(10, col4Mid - x3 - 6)} height={row3H - 2} />
        </clipPath>
        <clipPath id={`${clipIdPrefix}_c4cr`}>
          <rect x={col4Mid + 3} y={y2 + 1} width={Math.max(10, w - col4Mid - 6)} height={row3H - 2} />
        </clipPath>
      </defs>

      {/* Main Title Block Background */}
      <rect x={0} y={0} width={w} height={h} fill={bgFill} />
      {/* Subtle highlight strip for Project Name cell */}
      <rect x={x1} y={0} width={col2W} height={row1H} fill={headerBand} />
      {/* Subtle highlight strip for Page Number cell */}
      <rect x={col4Mid} y={y2} width={w - col4Mid} height={row3H} fill={headerBand} />

      {/* Crisp Outer Frame */}
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        fill="none"
        stroke={borderStroke}
        strokeWidth={1.6}
      />

      {/* Primary Column Dividers */}
      <line x1={x1} y1={0} x2={x1} y2={h} stroke={borderStroke} strokeWidth={1.2} />
      <line x1={x2} y1={0} x2={x2} y2={h} stroke={borderStroke} strokeWidth={1.2} />
      <line x1={x3} y1={0} x2={x3} y2={h} stroke={borderStroke} strokeWidth={1.2} />

      {/* Horizontal Row Dividers */}
      <line x1={0} y1={y1} x2={w} y2={y1} stroke={innerStroke} strokeWidth={0.9} />
      <line x1={x1} y1={y2} x2={w} y2={y2} stroke={innerStroke} strokeWidth={0.9} />

      {/* Sub-Column Dividers inside Zone 3 & Zone 4 */}
      <line x1={col3Mid} y1={y1} x2={col3Mid} y2={h} stroke={innerStroke} strokeWidth={0.85} />
      <line x1={col4Mid} y1={y1} x2={col4Mid} y2={h} stroke={innerStroke} strokeWidth={0.85} />

      {/* ZONE 1: ELAPPRO Brand + Company */}
      <g clipPath={clip('c1')}>
        {/* Inline Vector ELAPPRO 'E' Mark */}
        <g transform="translate(8, 6)">
          <rect x={0} y={0} width={22} height={22} rx={4.5} fill="#0B1220" stroke={accentFill} strokeWidth={0.9} />
          <rect x={4.5} y={4.5} width={2.8} height={13} rx={0.6} fill="#22D3EE" />
          <line x1={8.2} y1={6} x2={15.2} y2={6} stroke="#10B981" strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={16.8} cy={6} r={1.3} fill="#0B1220" stroke="#10B981" strokeWidth={1} />
          <path d="M7.5 11 H10.5 L11.8 8.6 L12.7 13.4 L14 11 H16.5" fill="none" stroke="#22D3EE" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
          <line x1={8.2} y1={16} x2={15.2} y2={16} stroke="#E2E8F0" strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={16.8} cy={16} r={1.3} fill="#0B1220" stroke="#E2E8F0" strokeWidth={1} />
        </g>
        <text
          x={35}
          y={16}
          fill={accentFill}
          fontSize={12.5}
          fontWeight={800}
          letterSpacing="1.2"
          fontFamily={fontSans}
        >
          ELAPPRO
        </text>
        <text
          x={35}
          y={26.5}
          fill={labelFill}
          fontSize={7.2}
          fontWeight={700}
          fontFamily={fontMono}
        >
          Electrical Design &amp; Simulation
        </text>
        <text
          x={8}
          y={y1 + 12}
          fill={labelFill}
          fontSize={7.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.company}
        </text>
        <text
          x={8}
          y={y1 + 29}
          fill={valueFill}
          fontSize={10.2}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {titleBlock.company || dash}
        </text>
        <text
          x={8}
          y={h - 17}
          fill={labelFill}
          fontSize={7.2}
          fontWeight={600}
          fontFamily={fontSans}
        >
          Powered by Eng Mohammad
        </text>
        <text
          x={8}
          y={h - 6.5}
          fill={labelFill}
          fontSize={7.4}
          fontWeight={600}
          fontFamily={fontMono}
        >
          {standard === 'IEC' ? 'IEC 60617 / 81346' : 'ANSI / IEEE'}
        </text>
      </g>

      {/* ZONE 2: Project Name (Bold & Prominent), Drawing Title, Notes */}
      <g clipPath={clip('proj')}>
        <text
          x={x1 + 8}
          y={11.5}
          fill={labelFill}
          fontSize={7.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.project}
        </text>
        <text
          x={x1 + 8}
          y={29.5}
          fill={accentFill}
          fontSize={13.5}
          fontWeight={800}
          fontFamily={fontSans}
        >
          {titleBlock.projectName || dash}
        </text>
      </g>

      <g clipPath={clip('title')}>
        <text
          x={x1 + 8}
          y={y1 + 11}
          fill={labelFill}
          fontSize={7.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.drawingTitle}
        </text>
        <text
          x={x1 + 8}
          y={y1 + 26.5}
          fill={valueFill}
          fontSize={10.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {titleBlock.drawingTitle || dash}
        </text>
      </g>

      <g clipPath={clip('notes')}>
        <text
          x={x1 + 8}
          y={y2 + 10.5}
          fill={labelFill}
          fontSize={7.2}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.notes}
        </text>
        <text
          x={x1 + 8}
          y={y2 + 24.5}
          fill={valueFill}
          fontSize={9.2}
          fontWeight={600}
          fontFamily={fontSans}
        >
          {titleBlock.notes || dash}
        </text>
      </g>

      {/* ZONE 3: Engineer Name, Prepared By, Checked By, Approved By, Standard */}
      <g clipPath={clip('c3a')}>
        <text
          x={x2 + 8}
          y={11.5}
          fill={labelFill}
          fontSize={7.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.engineer}
        </text>
        <text
          x={x2 + 8}
          y={28.5}
          fill={valueFill}
          fontSize={10.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {titleBlock.engineerName || dash}
        </text>
      </g>

      <g clipPath={clip('c3bl')}>
        <text
          x={x2 + 7}
          y={y1 + 10.5}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.prepared}
        </text>
        <text
          x={x2 + 7}
          y={y1 + 26}
          fill={valueFill}
          fontSize={9.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {titleBlock.preparedBy || dash}
        </text>
      </g>

      <g clipPath={clip('c3br')}>
        <text
          x={col3Mid + 7}
          y={y1 + 10.5}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.checked}
        </text>
        <text
          x={col3Mid + 7}
          y={y1 + 26}
          fill={valueFill}
          fontSize={9.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {titleBlock.checkedBy || dash}
        </text>
      </g>

      <g clipPath={clip('c3cl')}>
        <text
          x={x2 + 7}
          y={y2 + 10}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.approved}
        </text>
        <text
          x={x2 + 7}
          y={y2 + 24.5}
          fill={valueFill}
          fontSize={9.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {titleBlock.approvedBy || dash}
        </text>
      </g>

      <g clipPath={clip('c3cr')}>
        <text
          x={col3Mid + 7}
          y={y2 + 10}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.std}
        </text>
        <text
          x={col3Mid + 7}
          y={y2 + 24.5}
          fill={valueFill}
          fontSize={9.5}
          fontWeight={700}
          fontFamily={fontMono}
        >
          {standard}
        </text>
      </g>

      {/* ZONE 4: Drawing Number, Date, Revision, Scale, Page Number */}
      <g clipPath={clip('c4a')}>
        <text
          x={x3 + 8}
          y={11.5}
          fill={labelFill}
          fontSize={7.5}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.drawingNo}
        </text>
        <text
          x={x3 + 8}
          y={28.5}
          fill={valueFill}
          fontSize={11}
          fontWeight={800}
          fontFamily={fontMono}
        >
          {titleBlock.drawingNumber || dash}
        </text>
      </g>

      <g clipPath={clip('c4bl')}>
        <text
          x={x3 + 7}
          y={y1 + 10.5}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.date}
        </text>
        <text
          x={x3 + 7}
          y={y1 + 26}
          fill={valueFill}
          fontSize={9}
          fontWeight={700}
          fontFamily={fontMono}
        >
          {titleBlock.date || dash}
        </text>
      </g>

      <g clipPath={clip('c4br')}>
        <text
          x={col4Mid + 7}
          y={y1 + 10.5}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.revision}
        </text>
        <text
          x={col4Mid + 7}
          y={y1 + 26}
          fill={valueFill}
          fontSize={9.5}
          fontWeight={700}
          fontFamily={fontMono}
        >
          {titleBlock.revision || dash}
        </text>
      </g>

      <g clipPath={clip('c4cl')}>
        <text
          x={x3 + 7}
          y={y2 + 10}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.scale}
        </text>
        <text
          x={x3 + 7}
          y={y2 + 24.5}
          fill={valueFill}
          fontSize={9.5}
          fontWeight={700}
          fontFamily={fontMono}
        >
          {titleBlock.scale || '1:1'}
        </text>
      </g>

      <g clipPath={clip('c4cr')}>
        <text
          x={col4Mid + 7}
          y={y2 + 10}
          fill={labelFill}
          fontSize={7}
          fontWeight={700}
          fontFamily={fontSans}
        >
          {L.page}
        </text>
        <text
          x={col4Mid + 7}
          y={y2 + 25}
          fill={accentFill}
          fontSize={11}
          fontWeight={800}
          fontFamily={fontMono}
        >
          {pageLabel}
        </text>
      </g>
    </g>
  );
};
