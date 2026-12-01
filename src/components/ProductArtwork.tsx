import React from 'react';

export function BMartLogoMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none shrink-0 whitespace-nowrap">
      <svg
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#14532D" />
        <path
          d="M9 17C16 9 31 8 39 15"
          stroke="#F97316"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M11 21H21.5C24.2 21 26 22.5 26 24.8C26 26.5 24.9 27.6 23.3 28.1C25.3 28.6 26.7 30 26.7 32.1C26.7 34.9 24.5 36.5 21.2 36.5H11V21ZM15.5 26.8H20.2C21.3 26.8 22 26.2 22 25.2C22 24.2 21.3 23.7 20.2 23.7H15.5V26.8ZM15.5 33.6H20.6C21.8 33.6 22.5 33 22.5 31.9C22.5 30.8 21.8 30.2 20.6 30.2H15.5V33.6Z"
          fill="#FFFFFF"
        />
        <path
          d="M28.5 21H31.3L33.2 29.5H39.8L38.2 35H30.8L28.5 21Z"
          fill="#FB923C"
        />
        <circle cx="32" cy="38.2" r="1.8" fill="#FFFFFF" />
        <circle cx="37.5" cy="38.2" r="1.8" fill="#FFFFFF" />
      </svg>
      <span className="font-display font-extrabold tracking-tight text-lg text-slate-900">
        B<span className="text-orange-600">-</span>Mart
      </span>
    </div>
  );
}

interface ProductArtworkProps {
  visualType: string;
  colorHex?: string;
  className?: string;
}

export function ProductArtwork({
  visualType,
  colorHex = '#1d4ed8',
  className = 'w-full h-full',
}: ProductArtworkProps) {
  const isCycle = visualType.startsWith('cycle_');
  const isHelmet = visualType === 'accessory_helmet';
  const isTyre = visualType === 'spare_tyre';
  const isSandal = visualType === 'shoe_sandal';
  const isBag = visualType.startsWith('bag_');

  if (isCycle) {
    const isKids = visualType === 'cycle_kids';
    const isCity = visualType === 'cycle_city';
    return (
      <svg
        viewBox="0 0 320 220"
        fill="none"
        className={className}
        role="img"
        aria-label="Wholesale cycle model illustration"
      >
        <defs>
          <radialGradient id={`shadow-${colorHex}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="160" cy="192" rx="118" ry="12" fill={`url(#shadow-${colorHex})`} />

        {/* Rear Wheel */}
        <circle cx="82" cy="142" r="44" stroke="#1e293b" strokeWidth="9" />
        <circle cx="82" cy="142" r="37" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="82" cy="142" r="10" stroke="#475569" strokeWidth="2.5" fill="#e2e8f0" />
        <line x1="82" y1="98" x2="82" y2="186" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="38" y1="142" x2="126" y2="142" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="51" y1="111" x2="113" y2="173" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="113" y1="111" x2="51" y2="173" stroke="#cbd5e1" strokeWidth="1.2" />

        {/* Front Wheel */}
        <circle cx="238" cy="142" r="44" stroke="#1e293b" strokeWidth="9" />
        <circle cx="238" cy="142" r="37" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="238" cy="142" r="11" stroke="#475569" strokeWidth="2.5" fill="#e2e8f0" />
        <line x1="238" y1="98" x2="238" y2="186" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="194" y1="142" x2="282" y2="142" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="207" y1="111" x2="269" y2="173" stroke="#cbd5e1" strokeWidth="1.2" />
        <line x1="269" y1="111" x2="207" y2="173" stroke="#cbd5e1" strokeWidth="1.2" />

        {/* Optional Rear Carrier for City/Kids */}
        {(isCity || isKids) && (
          <path
            d="M64 94H118L102 136M82 142L72 94"
            stroke="#334155"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Main Cycle Frame */}
        <path
          d={
            isKids
              ? 'M82 142L146 144L204 92L126 106L82 142Z'
              : 'M82 142L148 144L208 82L126 86L82 142Z'
          }
          stroke={colorHex}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Seat Tube */}
        <line
          x1="148"
          y1="144"
          x2="118"
          y2="68"
          stroke={colorHex}
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        {/* Front Suspension Fork */}
        <line
          x1="204"
          y1="72"
          x2="238"
          y2="142"
          stroke="#334155"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <line
          x1="204"
          y1="72"
          x2="218"
          y2="101"
          stroke={colorHex}
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Handlebar & Stem */}
        <path
          d="M204 72L198 54H220C225 54 228 57 226 62"
          stroke="#0f172a"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Saddle */}
        <path
          d="M102 66H134C137 66 138 70 132 72H106C101 72 99 66 102 66Z"
          fill="#0f172a"
        />

        {/* Crankset & Pedals */}
        <circle cx="148" cy="144" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
        <line x1="148" y1="144" x2="160" y2="164" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
        <line x1="154" y1="164" x2="166" y2="164" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (isHelmet) {
    return (
      <svg viewBox="0 0 320 220" fill="none" className={className} role="img" aria-label="Cycling helmet">
        <ellipse cx="160" cy="184" rx="88" ry="10" fill="#0f172a" fillOpacity="0.1" />
        <path
          d="M72 142C72 86 114 54 168 54C218 54 252 86 256 134L72 142Z"
          fill={colorHex}
        />
        <path
          d="M66 142H262C262 154 248 160 226 160H90C74 160 66 152 66 142Z"
          fill="#1e293b"
        />
        {/* Airflow vents */}
        <path d="M110 92L136 82L130 112L104 116L110 92Z" fill="#f8fafc" fillOpacity="0.88" />
        <path d="M152 80L184 78L180 110L148 110L152 80Z" fill="#f8fafc" fillOpacity="0.88" />
        <path d="M198 84L224 94L218 116L194 112L198 84Z" fill="#f8fafc" fillOpacity="0.88" />
        <path d="M126 158L152 184L184 158" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (isTyre) {
    return (
      <svg viewBox="0 0 320 220" fill="none" className={className} role="img" aria-label="Cycle tyre and tube kit">
        <ellipse cx="160" cy="190" rx="86" ry="10" fill="#0f172a" fillOpacity="0.12" />
        <circle cx="148" cy="112" r="64" stroke="#0f172a" strokeWidth="18" />
        <circle cx="148" cy="112" r="64" stroke="#475569" strokeWidth="3" strokeDasharray="8 8" />
        <circle cx="192" cy="126" r="46" stroke={colorHex} strokeWidth="12" />
        <line x1="192" y1="74" x2="192" y2="62" stroke="#eab308" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (isSandal) {
    return (
      <svg viewBox="0 0 320 220" fill="none" className={className} role="img" aria-label="Outdoor trekking sandal">
        <ellipse cx="160" cy="182" rx="108" ry="10" fill="#0f172a" fillOpacity="0.1" />
        {/* Molded PU Sole */}
        <path
          d="M52 152C52 142 66 138 92 140L246 144C262 144 272 150 270 160C268 168 254 172 232 172H72C58 172 52 164 52 152Z"
          fill="#1e293b"
        />
        {/* Straps */}
        <path d="M82 142C82 104 114 96 126 142" stroke={colorHex} strokeWidth="16" strokeLinecap="round" />
        <path d="M168 144C174 110 208 112 220 144" stroke={colorHex} strokeWidth="16" strokeLinecap="round" />
        <path d="M92 114H194" stroke="#f97316" strokeWidth="8" strokeLinecap="round" />
      </svg>
    );
  }

  if (isBag) {
    return (
      <svg viewBox="0 0 320 220" fill="none" className={className} role="img" aria-label="Wholesale bag model illustration">
        <ellipse cx="160" cy="190" rx="96" ry="10" fill="#0f172a" fillOpacity="0.1" />
        <rect x="92" y="86" width="136" height="92" rx="18" fill={colorHex} />
        <path d="M118 86C118 62 136 50 160 50C184 50 202 62 202 86" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
        <rect x="120" y="110" width="80" height="44" rx="10" fill="#ffffff" fillOpacity="0.25" />
        <circle cx="160" cy="132" r="6" fill="#1e293b" />
      </svg>
    );
  }

  // Athletic / Casual Wholesale Shoe Illustration
  const isCasual = visualType === 'shoe_casual';
  return (
    <svg
      viewBox="0 0 320 220"
      fill="none"
      className={className}
      role="img"
      aria-label="Wholesale footwear model illustration"
    >
      <ellipse cx="162" cy="182" rx="114" ry="10" fill="#0f172a" fillOpacity="0.11" />

      {/* Upper Body */}
      <path
        d="M58 142C58 114 72 82 96 78C112 76 122 94 142 94C164 94 182 80 202 88C228 98 250 116 268 124C276 128 278 138 272 146H58V142Z"
        fill={isCasual ? '#f1f5f9' : colorHex}
        stroke={isCasual ? '#cbd5e1' : 'none'}
        strokeWidth="2"
      />

      {/* Dynamic Athletic Stripes */}
      <path d="M138 106L158 140" stroke={isCasual ? colorHex : '#ffffff'} strokeWidth="6" strokeLinecap="round" />
      <path d="M156 104L176 140" stroke={isCasual ? colorHex : '#ffffff'} strokeWidth="6" strokeLinecap="round" />
      <path d="M174 106L194 140" stroke={isCasual ? '#f97316' : '#fb923c'} strokeWidth="6" strokeLinecap="round" />

      {/* Heel Counter Accent */}
      <path
        d="M58 142C58 122 68 106 86 104L98 142H58Z"
        fill={isCasual ? colorHex : '#0f172a'}
        fillOpacity={isCasual ? '0.9' : '0.32'}
      />

      {/* Laces */}
      <line x1="158" y1="88" x2="170" y2="82" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="172" y1="92" x2="184" y2="86" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="186" y1="97" x2="198" y2="91" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />

      {/* EVA Cushion Midsole */}
      <path
        d="M50 144H274C278 144 280 154 274 162C268 168 250 170 226 170H70C54 170 46 162 50 144Z"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="1.8"
      />
      {/* Outsole Grip */}
      <path
        d="M56 166H266C262 172 248 174 224 174H74C62 174 58 171 56 166Z"
        fill="#ea580c"
      />
    </svg>
  );
}
