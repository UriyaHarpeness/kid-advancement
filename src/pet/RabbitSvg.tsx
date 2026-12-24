import type { EquippedItems, PetAppearance } from '../domain/types';
import { computeFurPalette } from './colorUtils';

export type RabbitMood = 'idle' | 'reading' | 'happy' | 'eating' | 'sneeze' | 'petted';

interface RabbitSvgProps {
  appearance: PetAppearance;
  equipped: EquippedItems;
  level: number;
  mood: RabbitMood;
  onPet?: () => void;
  onNoseTap?: () => void;
  onEarTap?: () => void;
}

export function RabbitSvg({
  appearance,
  equipped,
  level,
  mood,
  onPet,
  onNoseTap,
  onEarTap,
}: RabbitSvgProps) {
  const palette = computeFurPalette(appearance.furColor);
  const leftEarLop = appearance.earStyle === 'lop';
  const rightEarLop = appearance.earStyle === 'lop' || appearance.earStyle === 'half_lop';

  const bodyClass = `rabbit-rig rabbit-mood-${mood}`;

  return (
    <svg
      viewBox="0 0 240 240"
      className={bodyClass}
      role="img"
      aria-label="דמות הארנב"
    >
      <defs>
        <radialGradient id="furGrad" cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor={palette.highlight} />
          <stop offset="65%" stopColor={appearance.furColor} />
          <stop offset="100%" stopColor={palette.shade} />
        </radialGradient>
      </defs>

      {/* Dynamic floor shadow */}
      <ellipse
        cx="120"
        cy="214"
        rx={mood === 'happy' ? 42 : 56}
        ry="11"
        fill="rgba(46, 36, 29, 0.16)"
      />

      {/* Level 6-8 aura */}
      {level >= 6 && (
        <circle
          cx="120"
          cy="128"
          r="84"
          fill="none"
          stroke={level >= 8 ? '#f5b82e' : '#8b6ce8'}
          strokeWidth="3"
          strokeDasharray="8 8"
          opacity="0.55"
        />
      )}

      {/* Back equipment: wings or cape */}
      {equipped.body === 'dragon_wings' && (
        <g>
          <path
            d="M72 130 Q30 95 42 152 Q62 156 78 148 Z"
            fill="#56b881"
            stroke="#2a6846"
            strokeWidth="3"
          />
          <path
            d="M168 130 Q210 95 198 152 Q178 156 162 148 Z"
            fill="#56b881"
            stroke="#2a6846"
            strokeWidth="3"
          />
        </g>
      )}
      {equipped.body === 'hero_cape' && (
        <path
          d="M76 126 Q120 144 164 126 L180 198 Q120 212 60 198 Z"
          fill="#d94545"
          stroke="#8a2323"
          strokeWidth="3"
        />
      )}

      {/* Fluffy tail */}
      <circle
        cx="166"
        cy="176"
        r="15"
        fill={appearance.secondaryColor}
        stroke={palette.outline}
        strokeWidth="3.5"
      />

      {/* Body */}
      <g onClick={onPet} style={{ cursor: onPet ? 'pointer' : 'default' }}>
        <ellipse
          cx="120"
          cy="162"
          rx="44"
          ry="46"
          fill="url(#furGrad)"
          stroke={palette.outline}
          strokeWidth="4"
        />

        {/* Belly / fur pattern */}
        {appearance.furPattern === 'belly' && (
          <ellipse cx="120" cy="168" rx="25" ry="30" fill={appearance.secondaryColor} />
        )}
        {appearance.furPattern === 'spotted' && (
          <g fill={appearance.secondaryColor} opacity="0.85">
            <circle cx="102" cy="154" r="9" />
            <circle cx="138" cy="168" r="11" />
            <circle cx="114" cy="182" r="7" />
          </g>
        )}
        {appearance.furPattern === 'sparkles' && (
          <g fill="#f5c542">
            <circle cx="100" cy="152" r="3" />
            <circle cx="140" cy="162" r="3.5" />
            <circle cx="118" cy="178" r="2.5" />
          </g>
        )}

        {/* Body outfit */}
        {equipped.body === 'rescue_vest' && (
          <path
            d="M84 140 L156 140 L150 184 L90 184 Z"
            fill="#f29f24"
            stroke="#945b09"
            strokeWidth="3"
          />
        )}
        {equipped.body === 'scarf' && (
          <path
            d="M86 128 Q120 142 154 128 L150 142 Q120 154 90 142 Z"
            fill="#3b82c4"
            stroke="#1f4d78"
            strokeWidth="2.5"
          />
        )}
        {equipped.body === 'bowtie' && (
          <g fill="#e04f7b" stroke="#852242" strokeWidth="2">
            <polygon points="104,132 120,140 104,148" />
            <polygon points="136,132 120,140 136,148" />
            <circle cx="120" cy="140" r="4" />
          </g>
        )}
      </g>

      {/* Feet */}
      <ellipse cx="96" cy="204" rx="18" ry="10" fill="url(#furGrad)" stroke={palette.outline} strokeWidth="3.5" />
      <ellipse cx="144" cy="204" rx="18" ry="10" fill="url(#furGrad)" stroke={palette.outline} strokeWidth="3.5" />

      {/* Ears */}
      <g onClick={onEarTap} style={{ cursor: onEarTap ? 'pointer' : 'default' }}>
        <g
          transform={leftEarLop ? 'rotate(-130 94 78)' : 'rotate(-10 94 78)'}
          className="rabbit-ear-left"
        >
          <ellipse cx="94" cy="48" rx="15" ry="36" fill="url(#furGrad)" stroke={palette.outline} strokeWidth="4" />
          <ellipse cx="94" cy="52" rx="7" ry="23" fill={appearance.innerEarColor} />
          {appearance.furPattern === 'ear_tips' && (
            <ellipse cx="94" cy="20" rx="11" ry="10" fill={appearance.secondaryColor} />
          )}
        </g>

        <g
          transform={rightEarLop ? 'rotate(130 146 78)' : 'rotate(10 146 78)'}
          className="rabbit-ear-right"
        >
          <ellipse cx="146" cy="48" rx="15" ry="36" fill="url(#furGrad)" stroke={palette.outline} strokeWidth="4" />
          <ellipse cx="146" cy="52" rx="7" ry="23" fill={appearance.innerEarColor} />
          {appearance.furPattern === 'ear_tips' && (
            <ellipse cx="146" cy="20" rx="11" ry="10" fill={appearance.secondaryColor} />
          )}
        </g>
      </g>

      {/* Head */}
      <circle
        cx="120"
        cy="98"
        r="44"
        fill="url(#furGrad)"
        stroke={palette.outline}
        strokeWidth="4"
        onClick={onPet}
        style={{ cursor: onPet ? 'pointer' : 'default' }}
      />

      {/* Cheeks */}
      <ellipse cx="92" cy="108" rx="8" ry="5" fill={appearance.innerEarColor} opacity="0.6" />
      <ellipse cx="148" cy="108" rx="8" ry="5" fill={appearance.innerEarColor} opacity="0.6" />

      {/* Eyes */}
      {mood === 'petted' || mood === 'sneeze' ? (
        <g stroke={palette.mouthStroke} strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d="M96 94 Q103 88 110 94" />
          <path d="M130 94 Q137 88 144 94" />
        </g>
      ) : (
        <g className="rabbit-eyes">
          <circle cx="103" cy="94" r="6.5" fill={appearance.eyeColor} />
          <circle cx="101" cy="91.5" r="2.2" fill="#ffffff" />
          <circle cx="137" cy="94" r="6.5" fill={appearance.eyeColor} />
          <circle cx="135" cy="91.5" r="2.2" fill="#ffffff" />
        </g>
      )}

      {/* Face accessories */}
      {equipped.face === 'sunglasses' && (
        <g>
          <rect x="88" y="84" width="28" height="18" rx="6" fill="#222" stroke="#111" strokeWidth="2.5" />
          <rect x="124" y="84" width="28" height="18" rx="6" fill="#222" stroke="#111" strokeWidth="2.5" />
          <line x1="116" y1="92" x2="124" y2="92" stroke="#111" strokeWidth="3" />
        </g>
      )}
      {equipped.face === 'goggles' && (
        <g>
          <circle cx="103" cy="94" r="13" fill="rgba(255,255,255,0.25)" stroke="#7c8794" strokeWidth="4" />
          <circle cx="137" cy="94" r="13" fill="rgba(255,255,255,0.25)" stroke="#7c8794" strokeWidth="4" />
          <line x1="116" y1="94" x2="124" y2="94" stroke="#7c8794" strokeWidth="4" />
        </g>
      )}

      {/* Nose */}
      <ellipse
        cx="120"
        cy="104"
        rx="6"
        ry="4.5"
        fill={appearance.innerEarColor}
        stroke={palette.outline}
        strokeWidth="2"
        onClick={onNoseTap}
        style={{ cursor: onNoseTap ? 'pointer' : 'default' }}
      />

      {/* Mouth */}
      {mood === 'eating' ? (
        <circle cx="120" cy="116" r="6" fill="#d96b7c" stroke={palette.mouthStroke} strokeWidth="2.5" />
      ) : (
        <path
          d="M111 113 Q120 122 129 113"
          fill="none"
          stroke={palette.mouthStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      )}

      {/* Hats */}
      {equipped.hat === 'wizard_hat' && (
        <g>
          <polygon points="120,16 90,62 150,62" fill="#4f3ca8" stroke="#2c1f69" strokeWidth="3" />
          <ellipse cx="120" cy="62" rx="38" ry="8" fill="#4f3ca8" stroke="#2c1f69" strokeWidth="3" />
          <circle cx="120" cy="40" r="4" fill="#f5c542" />
        </g>
      )}
      {equipped.hat === 'crown' && (
        <polygon
          points="94,62 98,38 110,50 120,34 130,50 142,38 146,62"
          fill="#f5c542"
          stroke="#9e740b"
          strokeWidth="3"
        />
      )}
      {equipped.hat === 'rescue_helmet' && (
        <g>
          <path d="M84 68 Q120 34 156 68 Z" fill="#e0463c" stroke="#852019" strokeWidth="3" />
          <rect x="78" y="64" width="84" height="8" rx="4" fill="#f5c542" stroke="#852019" strokeWidth="2.5" />
        </g>
      )}

      {/* Front paws + hand item */}
      <ellipse cx="94" cy="154" rx="12" ry="9" fill="url(#furGrad)" stroke={palette.outline} strokeWidth="3" />
      <ellipse cx="146" cy="154" rx="12" ry="9" fill="url(#furGrad)" stroke={palette.outline} strokeWidth="3" />

      {equipped.hand === 'golden_carrot_wand' && (
        <g transform="translate(154, 128) rotate(20)">
          <line x1="0" y1="30" x2="0" y2="0" stroke="#9e6d2b" strokeWidth="4" strokeLinecap="round" />
          <polygon points="0,-10 7,4 -7,4" fill="#f5b82e" stroke="#9e740b" strokeWidth="2" />
        </g>
      )}

      {/* Petting hearts */}
      {mood === 'petted' && (
        <g fill="#e85d75" fontSize="18">
          <text x="58" y="70">♥</text>
          <text x="168" y="64">♥</text>
        </g>
      )}
    </svg>
  );
}
