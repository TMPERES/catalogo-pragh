import React from 'react';

interface ProductIllustrationProps {
  sku: string;
  name: string;
  className?: string;
}

export const ProductIllustration: React.FC<ProductIllustrationProps> = ({
  sku,
  name,
  className = 'w-full h-full',
}) => {
  const renderArtwork = () => {
    switch (sku) {
      // PL-0101: BOIA INFLÁVEL CIRCULAR VERÃO 90CM
      case 'PL-0101':
        return (
          <g>
            <defs>
              <radialGradient id="ringGrad" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="55%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0369A1" />
              </radialGradient>
            </defs>
            <ellipse cx="100" cy="148" rx="58" ry="10" fill="#E2E8F0" />
            <circle cx="100" cy="96" r="54" fill="url(#ringGrad)" />
            <path d="M100,42 A54,54 0 0,1 148,72 L120,86 A22,22 0 0,0 100,74 Z" fill="#FACC15" />
            <path d="M100,150 A54,54 0 0,1 52,120 L80,106 A22,22 0 0,0 100,118 Z" fill="#FB7185" />
            <path d="M52,72 A54,54 0 0,1 100,42 L100,74 A22,22 0 0,0 80,86 Z" fill="#FFFFFF" opacity="0.88" />
            <circle cx="100" cy="96" r="22" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.5" />
            <path d="M68,64 Q85,52 115,56" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
          </g>
        );

      // PL-0102: COLCHÃO INFLÁVEL PISCINA
      case 'PL-0102':
        return (
          <g>
            <ellipse cx="100" cy="148" rx="68" ry="10" fill="#E2E8F0" />
            <g transform="rotate(-14 100 95)">
              <rect x="34" y="64" width="132" height="58" rx="14" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
              <rect x="38" y="68" width="24" height="50" rx="8" fill="#FACC15" />
              <rect x="66" y="70" width="94" height="10" rx="5" fill="#7DD3FC" opacity="0.8" />
              <rect x="66" y="88" width="94" height="10" rx="5" fill="#7DD3FC" opacity="0.8" />
              <rect x="66" y="106" width="94" height="10" rx="5" fill="#7DD3FC" opacity="0.8" />
            </g>
          </g>
        );

      // PL-0103: GUARDA-SOL PRAIA ALUMÍNIO FPS 50+
      case 'PL-0103':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="40" ry="7" fill="#E2E8F0" />
            <rect x="98" y="72" width="4" height="82" rx="2" fill="#94A3B8" />
            <path d="M28,84 C40,36 160,36 172,84 Q154,78 136,84 Q118,78 100,84 Q82,78 64,84 Q46,78 28,84 Z" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
            <path d="M64,84 C72,48 92,42 100,42 C108,42 128,48 136,84 Q118,78 100,84 Q82,78 64,84 Z" fill="#FACC15" />
            <path d="M84,84 C88,52 96,42 100,42 C104,42 112,52 116,84 Q100,78 84,84 Z" fill="#FFFFFF" opacity="0.9" />
            <circle cx="100" cy="40" r="3.5" fill="#0B193C" />
          </g>
        );

      // PL-0104: BOMBA MANUAL DUPLA AÇÃO
      case 'PL-0104':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="45" ry="7" fill="#E2E8F0" />
            <rect x="84" y="64" width="32" height="82" rx="4" fill="#162A63" />
            <rect x="88" y="68" width="8" height="74" rx="2" fill="#0099D6" opacity="0.45" />
            <rect x="64" y="142" width="72" height="10" rx="3" fill="#0B193C" />
            <rect x="97" y="42" width="6" height="24" fill="#CBD5E1" />
            <rect x="68" y="34" width="64" height="10" rx="5" fill="#FACC15" stroke="#0B193C" strokeWidth="1.5" />
            <path d="M116,74 C142,74 146,112 128,128" fill="none" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
            <polygon points="124,126 132,130 124,137" fill="#FACC15" />
          </g>
        );

      // PL-0201: BALDE PLÁSTICO REFORÇADO 12L
      case 'PL-0201':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="46" ry="8" fill="#E2E8F0" />
            <path d="M58,64 L142,64 L132,146 C132,149 68,149 68,146 Z" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
            <ellipse cx="100" cy="64" rx="44" ry="10" fill="#0284C7" stroke="#0B193C" strokeWidth="2" />
            <ellipse cx="100" cy="64" rx="38" ry="6" fill="#BAE6FD" />
            <path d="M56,66 C56,28 144,28 144,66" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="90" y="31" width="20" height="7" rx="3.5" fill="#0B193C" />
            <line x1="76" y1="84" x2="86" y2="84" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
            <line x1="78" y1="100" x2="86" y2="100" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
            <line x1="80" y1="116" x2="86" y2="116" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
          </g>
        );

      // PL-0202: RODO DUPLO BORRACHA EVA
      case 'PL-0202':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="54" ry="7" fill="#E2E8F0" />
            <rect x="97" y="30" width="6" height="104" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
            <rect x="95" y="28" width="10" height="14" rx="3" fill="#0099D6" />
            <path d="M88,132 L112,132 L106,120 L94,120 Z" fill="#162A63" />
            <rect x="42" y="132" width="116" height="12" rx="3" fill="#0099D6" stroke="#0B193C" strokeWidth="1.5" />
            <rect x="42" y="144" width="116" height="7" rx="1.5" fill="#1E293B" />
          </g>
        );

      // PL-0203: MOP GIRATÓRIO 360° BALDE INOX 12L
      case 'PL-0203':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="58" ry="8" fill="#E2E8F0" />
            <path d="M44,86 L146,86 L138,148 C138,151 52,151 52,148 Z" fill="#162A63" stroke="#0B193C" strokeWidth="2" />
            <ellipse cx="95" cy="86" rx="51" ry="9" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
            <rect x="108" y="76" width="34" height="18" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
            <rect x="74" y="32" width="5" height="92" rx="2.5" fill="#94A3B8" />
            <path d="M56,126 C64,116 90,116 98,126 L92,136 L62,136 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="71" y="28" width="11" height="14" rx="3" fill="#10B981" />
          </g>
        );

      // PL-0301: BOMBA AUTOMÁTICA PARA GALÃO DE ÁGUA USB
      case 'PL-0301':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="38" ry="7" fill="#E2E8F0" />
            <rect x="76" y="64" width="48" height="84" rx="12" fill="#0F172A" />
            <rect x="76" y="64" width="48" height="22" rx="10" fill="#1E293B" />
            <circle cx="100" cy="75" r="7" fill="#0099D6" stroke="#38BDF8" strokeWidth="2" />
            <path d="M118,86 L146,86 C154,86 156,92 156,100" fill="none" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
            <path d="M156,108 Q159,115 156,119 Q153,115 156,108 Z" fill="#38BDF8" />
            <rect x="92" y="138" width="16" height="4" rx="2" fill="#64748B" />
          </g>
        );

      // PL-0302: ESCORREDOR DE LOUÇAS DOBRÁVEL
      case 'PL-0302':
        return (
          <g>
            <ellipse cx="100" cy="150" rx="64" ry="8" fill="#E2E8F0" />
            <rect x="36" y="88" width="128" height="56" rx="8" fill="#F8FAFC" stroke="#64748B" strokeWidth="2" />
            <rect x="36" y="88" width="128" height="14" rx="6" fill="#0099D6" />
            <rect x="44" y="106" width="112" height="12" rx="3" fill="#CBD5E1" />
            <circle cx="64" cy="78" r="18" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            <circle cx="78" cy="78" r="18" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            <circle cx="92" cy="78" r="18" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            <rect x="128" y="72" width="24" height="32" rx="4" fill="#162A63" />
          </g>
        );

      // PL-0303: JOGO DE FACAS 6 PEÇAS
      case 'PL-0303':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="62" ry="7" fill="#E2E8F0" />
            {[0, 1, 2, 3, 4].map((i) => {
              const x = 44 + i * 22;
              const h = 68 - i * 6;
              return (
                <g key={i}>
                  <rect x={x} y={40} width="8" height="36" rx="3" fill="#0B193C" />
                  <path
                    d={`M${x - 1},76 L${x + 11},76 L${x + 9},${76 + h} C${x + 5},${82 + h} ${x},${78 + h} ${x - 1},${76 + h * 0.7} Z`}
                    fill="#334155"
                    stroke="#94A3B8"
                    strokeWidth="1"
                  />
                </g>
              );
            })}
            <rect x="150" y="72" width="10" height="44" rx="4" fill="#0099D6" />
          </g>
        );

      // PL-0401: LIXEIRA INOX COM PEDAL 12L
      case 'PL-0401':
        return (
          <g>
            <defs>
              <linearGradient id="inoxGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="35%" stopColor="#F8FAFC" />
                <stop offset="70%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
            </defs>
            <ellipse cx="100" cy="152" rx="44" ry="8" fill="#E2E8F0" />
            <rect x="62" y="54" width="76" height="94" rx="6" fill="url(#inoxGrad)" stroke="#475569" strokeWidth="1.5" />
            <ellipse cx="100" cy="54" rx="39" ry="9" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
            <rect x="60" y="142" width="80" height="8" rx="3" fill="#1E293B" />
            <rect x="90" y="145" width="20" height="7" rx="2" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
          </g>
        );

      // PL-0402: CONJUNTO DE POTES INOX HERMÉTICOS
      case 'PL-0402':
        return (
          <g>
            <ellipse cx="100" cy="150" rx="66" ry="8" fill="#E2E8F0" />
            <rect x="40" y="102" width="52" height="42" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            <rect x="38" y="96" width="56" height="9" rx="3" fill="#0B193C" />
            <rect x="108" y="92" width="54" height="52" rx="6" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
            <rect x="106" y="86" width="58" height="9" rx="3" fill="#0B193C" />
            <rect x="66" y="54" width="66" height="56" rx="7" fill="#F1F5F9" stroke="#475569" strokeWidth="1.5" />
            <rect x="64" y="48" width="70" height="10" rx="4" fill="#162A63" />
          </g>
        );

      // PL-0403: RALADOR INOX 4 FACES
      case 'PL-0403':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="38" ry="7" fill="#E2E8F0" />
            <path d="M84,42 C84,32 116,32 116,42" fill="none" stroke="#0B193C" strokeWidth="7" strokeLinecap="round" />
            <path d="M74,50 L126,50 L132,144 L68,144 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
            <rect x="66" y="140" width="68" height="8" rx="3" fill="#1E293B" />
            {[0, 1, 2, 3, 4].map((r) =>
              [0, 1, 2].map((c) => (
                <circle key={`${r}-${c}`} cx={85 + c * 15} cy={66 + r * 14} r="2.2" fill="#475569" />
              ))
            )}
          </g>
        );

      // PL-0501: CESTO ORGANIZADOR PARA PRENDEDOR
      case 'PL-0501':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="44" ry="8" fill="#E2E8F0" />
            <path d="M98,48 C98,32 114,32 114,42 C114,48 100,50 100,60" fill="none" stroke="#0099D6" strokeWidth="5" strokeLinecap="round" />
            <path d="M56,64 L144,64 L134,142 C134,146 66,146 66,142 Z" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
            <rect x="52" y="60" width="96" height="10" rx="4" fill="#0284C7" stroke="#0B193C" strokeWidth="1.5" />
            {[0, 1, 2].map((row) =>
              [0, 1, 2, 3].map((col) => (
                <rect
                  key={`${row}-${col}`}
                  x={72 + col * 15}
                  y={80 + row * 18}
                  width="9"
                  height="11"
                  rx="2.5"
                  fill="#FFFFFF"
                  opacity="0.88"
                />
              ))
            )}
          </g>
        );

      // PL-0502: CAIXA ORGANIZADORA EMPILHÁVEL 20L
      case 'PL-0502':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="64" ry="8" fill="#E2E8F0" />
            <path d="M40,72 L160,72 L152,144 C152,147 48,147 48,144 Z" fill="#E0F2FE" stroke="#64748B" strokeWidth="2" />
            <rect x="34" y="60" width="132" height="14" rx="4" fill="#162A63" />
            <rect x="34" y="72" width="12" height="22" rx="3" fill="#0099D6" />
            <rect x="154" y="72" width="12" height="22" rx="3" fill="#0099D6" />
            <line x1="60" y1="92" x2="140" y2="92" stroke="#FFFFFF" strokeWidth="3" opacity="0.7" />
          </g>
        );

      // PL-0503: CABIDE VELUDO SLIM KIT C/ 10
      case 'PL-0503':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="56" ry="7" fill="#E2E8F0" />
            {[10, 5, 0].map((offset, idx) => (
              <g key={idx} transform={`translate(0, ${offset})`}>
                <path d="M100,56 C100,40 112,40 112,48 C112,54 100,56 100,66" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                <path
                  d="M100,66 L44,104 C40,107 42,114 48,114 L152,114 C158,114 160,107 156,104 Z"
                  fill="none"
                  stroke={idx === 2 ? '#1E293B' : '#475569'}
                  strokeWidth="7"
                  strokeLinejoin="round"
                />
              </g>
            ))}
          </g>
        );

      // PL-0601: KIT 5 POTES HERMÉTICOS
      case 'PL-0601':
        return (
          <g>
            <ellipse cx="100" cy="150" rx="64" ry="8" fill="#E2E8F0" />
            <rect x="44" y="102" width="112" height="44" rx="6" fill="#E0F2FE" stroke="#64748B" strokeWidth="1.5" />
            <rect x="42" y="96" width="116" height="9" rx="3" fill="#0099D6" />
            <rect x="56" y="72" width="88" height="28" rx="5" fill="#F0F9FF" stroke="#64748B" strokeWidth="1.5" />
            <rect x="54" y="66" width="92" height="8" rx="3" fill="#162A63" />
            <rect x="70" y="46" width="60" height="22" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <rect x="68" y="41" width="64" height="7" rx="3" fill="#FACC15" />
          </g>
        );

      // PL-0602: JARRA GRADUADA 2L
      case 'PL-0602':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="42" ry="7" fill="#E2E8F0" />
            <path d="M126,64 C150,64 150,118 122,120" fill="none" stroke="#0099D6" strokeWidth="8" strokeLinecap="round" />
            <path d="M64,54 L132,54 L124,146 L72,146 Z" fill="#F0F9FF" stroke="#64748B" strokeWidth="2" />
            <path d="M60,54 L136,54 L132,42 L68,42 Z" fill="#0099D6" stroke="#0B193C" strokeWidth="1.5" />
            <line x1="84" y1="76" x2="96" y2="76" stroke="#0B193C" strokeWidth="2" />
            <line x1="84" y1="96" x2="96" y2="96" stroke="#0B193C" strokeWidth="2" />
            <line x1="84" y1="116" x2="96" y2="116" stroke="#0B193C" strokeWidth="2" />
          </g>
        );

      // PL-0603: BACIA PLÁSTICA REFORÇADA 18L
      case 'PL-0603':
        return (
          <g>
            <ellipse cx="100" cy="146" rx="64" ry="9" fill="#E2E8F0" />
            <path d="M32,82 L168,82 L146,138 C144,144 56,144 54,138 Z" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
            <ellipse cx="100" cy="82" rx="70" ry="14" fill="#38BDF8" stroke="#0B193C" strokeWidth="2" />
            <ellipse cx="100" cy="82" rx="60" ry="9" fill="#BAE6FD" />
          </g>
        );

      // PL-0701: GARRAFA TÉRMICA INOX 1L
      case 'PL-0701':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="34" ry="7" fill="#E2E8F0" />
            <path d="M124,68 C144,68 144,122 124,126" fill="none" stroke="#0B193C" strokeWidth="8" strokeLinecap="round" />
            <rect x="74" y="56" width="52" height="92" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            <rect x="82" y="58" width="12" height="88" fill="#FFFFFF" opacity="0.65" />
            <path d="M74,56 L82,36 L118,36 L126,56 Z" fill="#162A63" />
            <rect x="86" y="28" width="28" height="10" rx="3" fill="#0B193C" />
            <rect x="74" y="142" width="52" height="8" rx="2" fill="#0B193C" />
          </g>
        );

      // PL-0702: CAIXA TÉRMICA COOLER 32L
      case 'PL-0702':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="66" ry="9" fill="#E2E8F0" />
            <rect x="38" y="68" width="124" height="78" rx="8" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
            <rect x="34" y="56" width="132" height="18" rx="5" fill="#FFFFFF" stroke="#0B193C" strokeWidth="2" />
            <path d="M62,56 C62,32 138,32 138,56" fill="none" stroke="#162A63" strokeWidth="6" strokeLinecap="round" />
            <rect x="82" y="92" width="36" height="14" rx="3" fill="#FFFFFF" opacity="0.9" />
          </g>
        );

      // PL-0703: COPO TÉRMICO INOX 473ML
      case 'PL-0703':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="34" ry="7" fill="#E2E8F0" />
            <path d="M70,54 L130,54 L120,148 L80,148 Z" fill="#0B193C" stroke="#1E293B" strokeWidth="2" />
            <path d="M78,56 L90,56 L86,146 L82,146 Z" fill="#0099D6" opacity="0.35" />
            <rect x="68" y="44" width="64" height="12" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            <rect x="74" y="144" width="52" height="6" rx="2" fill="#94A3B8" />
          </g>
        );

      // PL-0801: JOGO 6 COPOS VIDRO TEMPERADO
      case 'PL-0801':
        return (
          <g>
            <ellipse cx="100" cy="150" rx="62" ry="8" fill="#E2E8F0" />
            {[46, 82, 118].map((x, idx) => (
              <g key={idx}>
                <path
                  d={`M${x},66 L${x + 36},66 L${x + 31},142 L${x + 5},142 Z`}
                  fill="#E0F2FE"
                  fillOpacity="0.65"
                  stroke="#64748B"
                  strokeWidth="2"
                />
                <ellipse cx={x + 18} cy="66" rx="18" ry="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
                <line x1={x + 8} y1="76" x2={x + 10} y2="132" stroke="#FFFFFF" strokeWidth="3" opacity="0.8" />
              </g>
            ))}
          </g>
        );

      // PL-0802: TRAVESSA REFRATÁRIA VIDRO
      case 'PL-0802':
        return (
          <g>
            <ellipse cx="100" cy="146" rx="68" ry="9" fill="#E2E8F0" />
            <rect x="28" y="84" width="144" height="12" rx="5" fill="#BAE6FD" stroke="#64748B" strokeWidth="1.5" />
            <path d="M40,92 L160,92 L150,136 C148,140 52,140 50,136 Z" fill="#E0F2FE" fillOpacity="0.7" stroke="#475569" strokeWidth="2" />
            <ellipse cx="100" cy="88" rx="58" ry="8" fill="#FFFFFF" fillOpacity="0.8" stroke="#64748B" strokeWidth="1.5" />
          </g>
        );

      // PL-0803: POTE DE VIDRO TAMPA BAMBU
      case 'PL-0803':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="40" ry="7" fill="#E2E8F0" />
            <rect x="64" y="54" width="72" height="94" rx="12" fill="#E0F2FE" fillOpacity="0.6" stroke="#64748B" strokeWidth="2" />
            <rect x="62" y="42" width="76" height="16" rx="5" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
            <rect x="66" y="58" width="68" height="4" fill="#F8FAFC" />
            <line x1="76" y1="68" x2="76" y2="136" stroke="#FFFFFF" strokeWidth="4" opacity="0.85" />
          </g>
        );

      // PL-0901: TRENA EMBORRACHADA 5M
      case 'PL-0901':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="46" ry="8" fill="#E2E8F0" />
            <path d="M56,118 C56,72 80,54 114,54 C138,54 150,74 150,104 L150,136 C150,142 144,146 138,146 L68,146 C60,146 56,136 56,118 Z" fill="#FACC15" stroke="#0B193C" strokeWidth="2.5" />
            <circle cx="104" cy="102" r="24" fill="#1E293B" />
            <circle cx="104" cy="102" r="14" fill="#CBD5E1" />
            <rect x="34" y="134" width="32" height="10" rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            <rect x="32" y="132" width="6" height="14" rx="1" fill="#0B193C" />
          </g>
        );

      // PL-0902: KIT CHAVES DE PRECISÃO 31 PEÇAS
      case 'PL-0902':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="52" ry="8" fill="#E2E8F0" />
            <rect x="52" y="48" width="96" height="98" rx="10" fill="#162A63" stroke="#0B193C" strokeWidth="2" />
            <rect x="62" y="58" width="76" height="78" rx="6" fill="#0F172A" />
            {[0, 1, 2, 3, 4].map((c) => (
              <rect key={`t-${c}`} x={70 + c * 13} y="66" width="7" height="22" rx="2" fill="#CBD5E1" />
            ))}
            {[0, 1, 2, 3, 4].map((c) => (
              <rect key={`b-${c}`} x={70 + c * 13} y="96" width="7" height="22" rx="2" fill="#94A3B8" />
            ))}
            <rect x="74" y="124" width="52" height="8" rx="3" fill="#FACC15" />
          </g>
        );

      // PL-0903: CADEADO LATÃO MACIÇO 35MM
      case 'PL-0903':
        return (
          <g>
            <ellipse cx="100" cy="154" rx="38" ry="7" fill="#E2E8F0" />
            <path d="M76,82 L76,56 C76,36 124,36 124,56 L124,82" fill="none" stroke="#94A3B8" strokeWidth="10" strokeLinecap="round" />
            <rect x="64" y="78" width="72" height="68" rx="8" fill="#EAB308" stroke="#854D0E" strokeWidth="2" />
            <rect x="72" y="84" width="12" height="56" rx="3" fill="#FDE047" opacity="0.6" />
            <circle cx="100" cy="110" r="6" fill="#713F12" />
            <rect x="97.5" y="112" width="5" height="14" rx="2" fill="#713F12" />
          </g>
        );

      // PL-1001: EXTENSÃO ELÉTRICA 5 TOMADAS
      case 'PL-1001':
        return (
          <g>
            <ellipse cx="100" cy="148" rx="64" ry="8" fill="#E2E8F0" />
            <path d="M36,118 C24,118 24,138 56,138 L140,138" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
            <rect x="34" y="76" width="132" height="40" rx="8" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
            <rect x="44" y="88" width="12" height="16" rx="2" fill="#EF4444" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${66 + i * 24}, 84)`}>
                <rect x="0" y="0" width="18" height="24" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
                <circle cx="5" cy="12" r="2" fill="#0F172A" />
                <circle cx="9" cy="8" r="2" fill="#0F172A" />
                <circle cx="13" cy="12" r="2" fill="#0F172A" />
              </g>
            ))}
          </g>
        );

      // PL-1002: LANTERNA LED RECARREGÁVEL
      case 'PL-1002':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="54" ry="7" fill="#E2E8F0" />
            <g transform="rotate(-18 100 96)">
              <rect x="42" y="82" width="76" height="28" rx="8" fill="#162A63" stroke="#0B193C" strokeWidth="2" />
              <path d="M116,74 L148,66 L148,126 L116,118 Z" fill="#0099D6" stroke="#0B193C" strokeWidth="2" />
              <ellipse cx="148" cy="96" rx="5" ry="26" fill="#FEF08A" stroke="#0B193C" strokeWidth="1.5" />
              <rect x="64" y="90" width="32" height="12" rx="3" fill="#F8FAFC" />
              <circle cx="56" cy="82" r="5" fill="#FACC15" />
            </g>
          </g>
        );

      // PL-1101: PISCA-PISCA LED 100 LÂMPADAS BRANCO QUENTE
      case 'PL-1101':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="56" ry="8" fill="#E2E8F0" />
            <path
              d="M42,64 C68,94 132,42 158,78 C134,116 66,78 42,126 C74,142 130,118 158,136"
              fill="none"
              stroke="#1E293B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {[
              [48, 70],
              [72, 76],
              [98, 66],
              [126, 62],
              [152, 76],
              [132, 98],
              [100, 96],
              [68, 102],
              [50, 126],
              [86, 132],
              [120, 126],
              [152, 134],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="9" fill="#FEF08A" opacity="0.45" />
                <circle cx={cx} cy={cy} r="4.5" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
              </g>
            ))}
          </g>
        );

      // PL-1102: CONJUNTO ASSADEIRA E TRAVESSA FESTAS 2 PEÇAS
      case 'PL-1102':
        return (
          <g>
            <ellipse cx="100" cy="148" rx="68" ry="9" fill="#E2E8F0" />
            <rect x="34" y="64" width="132" height="12" rx="5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
            <path d="M44,74 L156,74 L146,118 C144,122 56,122 54,118 Z" fill="#E0F2FE" fillOpacity="0.7" stroke="#475569" strokeWidth="2" />
            <rect x="48" y="102" width="104" height="10" rx="4" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
            <path d="M56,110 L144,110 L136,140 C134,143 66,143 64,140 Z" fill="#FFFFFF" fillOpacity="0.8" stroke="#475569" strokeWidth="2" />
          </g>
        );

      // PL-1003: FITA ADESIVA TRANSPARENTE
      case 'PL-1003':
      default:
        return (
          <g>
            <ellipse cx="100" cy="150" rx="48" ry="8" fill="#E2E8F0" />
            <circle cx="100" cy="96" r="50" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="2" />
            <circle cx="100" cy="96" r="44" fill="#FEF08A" opacity="0.65" />
            <circle cx="100" cy="96" r="24" fill="#FFFFFF" stroke="#0B193C" strokeWidth="4" />
            <circle cx="100" cy="96" r="19" fill="#F1F5F9" />
            <path d="M138,126 L160,126 L152,140 L126,140 Z" fill="#FEF9C3" opacity="0.85" stroke="#CA8A04" strokeWidth="1.5" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 200 180"
      role="img"
      aria-label={name}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="200" height="180" fill="#FFFFFF" />
      {renderArtwork()}
    </svg>
  );
};
