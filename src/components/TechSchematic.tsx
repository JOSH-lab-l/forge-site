import { InnovationAreaName } from '../types/forge';

export function HeroBlueprintVisual() {
  return (
    <div className="relative w-full h-full min-h-[340px] lg:min-h-[440px] rounded-xl border border-slate-800/90 bg-[#0B1221]/90 overflow-hidden flex items-center justify-center p-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 forge-grid-pattern opacity-70"
      />
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#2563EB]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#FF6B00]/12 blur-3xl"
      />

      <svg
        viewBox="0 0 480 380"
        className="relative z-10 w-full max-w-[460px] h-auto animate-forge-drift"
        role="img"
        aria-label="INNOVATION FORGE systems architecture schematic connecting AI, IoT, Software Engineering, and Research"
      >
        <defs>
          <linearGradient id="forgeLineBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="forgeLineOrange" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF6B00" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Outer geometric frame */}
        <rect
          x="24"
          y="24"
          width="432"
          height="332"
          rx="12"
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth="1"
        />

        {/* Interconnecting System Vectors */}
        <path
          d="M 120 96 L 240 190 L 360 96"
          fill="none"
          stroke="url(#forgeLineBlue)"
          strokeWidth="1.5"
        />
        <path
          d="M 120 284 L 240 190 L 360 284"
          fill="none"
          stroke="url(#forgeLineOrange)"
          strokeWidth="1.5"
        />
        <line
          x1="120"
          y1="96"
          x2="120"
          y2="284"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeDasharray="4 4"
        />
        <line
          x1="360"
          y1="96"
          x2="360"
          y2="284"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeDasharray="4 4"
        />

        {/* Central Forge Core */}
        <circle
          cx="240"
          cy="190"
          r="46"
          fill="#050A14"
          stroke="#FF6B00"
          strokeWidth="1.75"
        />
        <circle
          cx="240"
          cy="190"
          r="62"
          fill="none"
          stroke="rgba(59, 130, 246, 0.3)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <polygon
          points="240,162 262,190 240,218 218,190"
          fill="none"
          stroke="#F8FAFC"
          strokeWidth="2"
        />
        <text
          x="240"
          y="247"
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="1.5"
        >
          PRACTICAL CORE
        </text>

        {/* Node 1: AI */}
        <g transform="translate(56, 62)">
          <rect
            width="128"
            height="56"
            rx="8"
            fill="#101A2E"
            stroke="rgba(59, 130, 246, 0.45)"
          />
          <text
            x="16"
            y="25"
            fill="#3B82F6"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            01
          </text>
          <text
            x="16"
            y="42"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="Outfit, sans-serif"
          >
            Artificial Intelligence
          </text>
        </g>

        {/* Node 2: IoT */}
        <g transform="translate(296, 62)">
          <rect
            width="128"
            height="56"
            rx="8"
            fill="#101A2E"
            stroke="rgba(59, 130, 246, 0.45)"
          />
          <text
            x="16"
            y="25"
            fill="#3B82F6"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            02
          </text>
          <text
            x="16"
            y="42"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="Outfit, sans-serif"
          >
            Internet of Things
          </text>
        </g>

        {/* Node 3: Software Engineering */}
        <g transform="translate(56, 262)">
          <rect
            width="128"
            height="56"
            rx="8"
            fill="#101A2E"
            stroke="rgba(255, 107, 0, 0.45)"
          />
          <text
            x="16"
            y="25"
            fill="#FF6B00"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            03
          </text>
          <text
            x="16"
            y="42"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="Outfit, sans-serif"
          >
            Software Systems
          </text>
        </g>

        {/* Node 4: Research & Innovation */}
        <g transform="translate(296, 262)">
          <rect
            width="128"
            height="56"
            rx="8"
            fill="#101A2E"
            stroke="rgba(255, 107, 0, 0.45)"
          />
          <text
            x="16"
            y="25"
            fill="#FF6B00"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            04
          </text>
          <text
            x="16"
            y="42"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="600"
            fontFamily="Outfit, sans-serif"
          >
            Applied Research
          </text>
        </g>
      </svg>
    </div>
  );
}

export function AreaSchematicBanner({
  area,
}: {
  area: InnovationAreaName;
}) {
  const accent =
    area === 'Artificial Intelligence' || area === 'Internet of Things'
      ? '#3B82F6'
      : '#FF6B00';

  return (
    <div className="relative aspect-[16/9] w-full rounded-t-xl border-b border-slate-800/80 bg-[#080F1E] overflow-hidden flex items-center justify-center p-5">
      <div aria-hidden="true" className="absolute inset-0 forge-grid-pattern opacity-50" />
      <svg
        viewBox="0 0 320 160"
        className="relative z-10 w-full h-full max-h-[140px]"
        aria-hidden="true"
      >
        {area === 'Artificial Intelligence' && (
          <g stroke={accent} strokeWidth="1.5" fill="none">
            <circle cx="60" cy="45" r="8" fill="#101A2E" />
            <circle cx="60" cy="115" r="8" fill="#101A2E" />
            <circle cx="160" cy="35" r="8" fill="#101A2E" />
            <circle cx="160" cy="80" r="10" fill="#101A2E" stroke="#FF6B00" />
            <circle cx="160" cy="125" r="8" fill="#101A2E" />
            <circle cx="260" cy="80" r="11" fill="#101A2E" />
            <path d="M68 45 L152 35 M68 45 L150 80 M68 115 L150 80 M68 115 L152 125" opacity="0.65" />
            <path d="M168 35 L249 80 M170 80 L249 80 M168 125 L249 80" opacity="0.75" />
          </g>
        )}
        {area === 'Internet of Things' && (
          <g stroke={accent} strokeWidth="1.5" fill="none">
            <rect x="115" y="45" width="90" height="70" rx="6" fill="#101A2E" />
            <rect x="135" y="65" width="50" height="30" rx="3" stroke="#FF6B00" />
            <path d="M130 45 V28 M160 45 V28 M190 45 V28 M130 115 V132 M160 115 V132 M190 115 V132" />
            <path d="M115 65 H92 M115 95 H92 M205 65 H228 M205 95 H228" />
            <circle cx="260" cy="80" r="18" strokeDasharray="3 3" opacity="0.6" />
          </g>
        )}
        {area === 'Software Engineering' && (
          <g stroke={accent} strokeWidth="1.5" fill="none">
            <rect x="55" y="28" width="210" height="104" rx="8" fill="#101A2E" />
            <line x1="55" y1="52" x2="265" y2="52" opacity="0.5" />
            <line x1="115" y1="52" x2="115" y2="132" opacity="0.4" />
            <rect x="132" y="68" width="114" height="20" rx="4" stroke="#3B82F6" />
            <rect x="132" y="98" width="76" height="18" rx="4" opacity="0.7" />
          </g>
        )}
        {area === 'Research and Innovation' && (
          <g stroke={accent} strokeWidth="1.5" fill="none">
            <polygon points="160,24 218,58 218,106 160,136 102,106 102,58" fill="#101A2E" />
            <circle cx="160" cy="80" r="24" stroke="#3B82F6" />
            <line x1="160" y1="24" x2="160" y2="136" opacity="0.45" />
            <line x1="102" y1="58" x2="218" y2="106" opacity="0.45" />
            <line x1="218" y1="58" x2="102" y2="106" opacity="0.45" />
          </g>
        )}
      </svg>
    </div>
  );
}
