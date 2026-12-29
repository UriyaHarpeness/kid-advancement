import type { CharacterMood, FigureProps } from '../characters/types';
import { computeFurPalette } from './colorUtils';

const OUTLINE = '#4a3d42';

/** Cute puppy companion with ears, tail, 8 growth stages, outfits and moods. */
export function PuppySvg({
  appearance,
  equipped,
  level,
  mood,
  onPet,
  onNoseTap,
  onEarTap,
}: FigureProps) {
  const palette = computeFurPalette(appearance.furColor);
  const { earStyle, furPattern, secondaryColor, innerEarColor, eyeColor } = appearance;
  const moodClass = `rabbit-svg mood-${mood as CharacterMood}`;
  const big = level >= 3;

  return (
    <svg viewBox="0 0 240 240" className={moodClass} role="img" aria-label="גור כלבים">
      <defs>
        <radialGradient id="pupFurGrad" cx="42%" cy="30%" r="72%">
          <stop offset="0%" stopColor={palette.highlight} />
          <stop offset="65%" stopColor={appearance.furColor} />
          <stop offset="100%" stopColor={palette.shade} />
        </radialGradient>
        <radialGradient id="pupGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe57f" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffe57f" stopOpacity="0" />
        </radialGradient>
      </defs>

      {level >= 8 && <circle cx="120" cy="128" r="98" fill="url(#pupGlow)" className="legend-glow" />}
      {level >= 6 && (
        <g className="magic-sparks" fill="#ffd94a">
          <circle cx="42" cy="70" r="4" />
          <circle cx="198" cy="76" r="3.5" />
          <circle cx="52" cy="180" r="3" />
          <circle cx="190" cy="170" r="4" />
        </g>
      )}

      <ellipse cx="120" cy="212" rx="58" ry="12" fill="rgba(45,60,90,0.16)" />

      {/* Back accessories */}
      {equipped.body === 'hero_cape' && (
        <path d="M 80 140 Q 48 182 58 210 L 182 210 Q 192 182 160 140 Z" fill="#e53935" stroke={OUTLINE} strokeWidth="3" />
      )}
      {equipped.body === 'dragon_wings' && (
        <g fill="#6d4aff" stroke={OUTLINE} strokeWidth="3">
          <path d="M 82 145 C 32 108 16 144 46 164 C 34 176 58 188 84 172 Z" />
          <path d="M 158 145 C 208 108 224 144 194 164 C 206 176 182 188 156 172 Z" />
        </g>
      )}

      {/* Wagging tail */}
      <path
        d="M 162 172 Q 196 154 188 130 Q 178 138 164 160"
        fill="url(#pupFurGrad)"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinecap="round"
        className="ear-left"
      />

      {/* Ears */}
      <g onClick={onEarTap} style={{ cursor: onEarTap ? 'pointer' : 'default' }}>
        {earStyle === 'upright' ? (
          <>
            <path d="M 76 74 Q 60 32 90 54 Z" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 78 68 Q 68 44 86 58 Z" fill={innerEarColor} />
            <path d="M 164 74 Q 180 32 150 54 Z" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 162 68 Q 172 44 154 58 Z" fill={innerEarColor} />
          </>
        ) : earStyle === 'half_lop' ? (
          <>
            <path d="M 76 74 Q 60 32 90 54 Z" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 78 68 Q 68 44 86 58 Z" fill={innerEarColor} />
            <ellipse cx="174" cy="108" rx="16" ry="30" transform="rotate(-14 174 108)" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" />
          </>
        ) : (
          <>
            <ellipse cx="66" cy="108" rx="16" ry="32" transform="rotate(14 66 108)" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" />
            <ellipse cx="174" cy="108" rx="16" ry="32" transform="rotate(-14 174 108)" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" />
          </>
        )}
      </g>

      {/* Body */}
      <g onClick={onPet} style={{ cursor: onPet ? 'pointer' : 'default' }}>
        <ellipse cx="120" cy={big ? 164 : 168} rx={big ? 46 : 41} ry={big ? 44 : 38} fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" />
        {(furPattern === 'belly' || furPattern === 'sparkles') && (
          <ellipse cx="120" cy={big ? 170 : 172} rx="25" ry="26" fill={secondaryColor} opacity="0.9" />
        )}
        {furPattern === 'spotted' && (
          <g fill={palette.shade} opacity="0.85">
            <circle cx="96" cy="158" r="9" />
            <circle cx="144" cy="174" r="10" />
            <circle cx="136" cy="148" r="6" />
          </g>
        )}
        {/* Collar */}
        <path d="M 88 136 Q 120 148 152 136" fill="none" stroke="#e85d75" strokeWidth="8" strokeLinecap="round" />
        <circle cx="120" cy="146" r="6" fill="#ffd447" stroke={OUTLINE} strokeWidth="2" />

        {/* Body outfits */}
        {equipped.body === 'scarf' && (
          <g>
            <rect x="84" y="132" width="72" height="16" rx="8" fill="#4285f4" stroke={OUTLINE} strokeWidth="3" />
            <rect x="132" y="142" width="16" height="32" rx="6" fill="#4285f4" stroke={OUTLINE} strokeWidth="3" />
          </g>
        )}
        {equipped.body === 'bowtie' && (
          <g fill="#ff5a79" stroke={OUTLINE} strokeWidth="2.5">
            <polygon points="120,144 102,135 102,153" />
            <polygon points="120,144 138,135 138,153" />
            <circle cx="120" cy="144" r="5" fill="#ffd447" />
          </g>
        )}
        {(equipped.body === 'rescue_vest' || equipped.body === 'explorer_vest') && (
          <path
            d="M 82 146 L 158 146 L 152 194 L 88 194 Z"
            fill={equipped.body === 'explorer_vest' ? '#c89b5a' : '#ff7043'}
            stroke={OUTLINE}
            strokeWidth="3"
          />
        )}
        {equipped.body === 'overalls' && (
          <g fill="#3a7bd5" stroke={OUTLINE} strokeWidth="3">
            <path d="M 84 156 L 156 156 L 152 196 L 88 196 Z" />
            <rect x="92" y="138" width="10" height="22" rx="3" />
            <rect x="138" y="138" width="10" height="22" rx="3" />
          </g>
        )}

        {/* Paws */}
        <ellipse cx="94" cy="200" rx="16" ry="11" fill={secondaryColor} stroke={OUTLINE} strokeWidth="3" />
        <ellipse cx="146" cy="200" rx="16" ry="11" fill={secondaryColor} stroke={OUTLINE} strokeWidth="3" />
      </g>

      {/* Head */}
      <g>
        <ellipse cx="120" cy="100" rx="48" ry="42" fill="url(#pupFurGrad)" stroke={OUTLINE} strokeWidth="3.5" />
        {furPattern === 'spotted' && <ellipse cx="98" cy="96" rx="15" ry="13" fill={palette.shade} opacity="0.85" />}
        {/* Muzzle */}
        <ellipse cx="120" cy="112" rx="22" ry="15" fill={secondaryColor} />
        {/* Cheeks */}
        <ellipse cx="86" cy="110" rx="8" ry="5" fill="#ff9eb5" opacity="0.55" />
        <ellipse cx="154" cy="110" rx="8" ry="5" fill="#ff9eb5" opacity="0.55" />

        {/* Eyes */}
        {mood === 'happy' || mood === 'petted' ? (
          <g stroke={OUTLINE} strokeWidth="3.5" fill="none" strokeLinecap="round">
            <path d="M 94 94 Q 102 84 110 94" />
            <path d="M 130 94 Q 138 84 146 94" />
          </g>
        ) : (
          <g>
            <circle cx="102" cy="94" r="7.5" fill={eyeColor} />
            <circle cx="104.5" cy="91.5" r="2.5" fill="#fff" />
            <circle cx="138" cy="94" r="7.5" fill={eyeColor} />
            <circle cx="140.5" cy="91.5" r="2.5" fill="#fff" />
          </g>
        )}

        {/* Nose */}
        <ellipse
          cx="120"
          cy="107"
          rx="8"
          ry="6"
          fill="#3d2c2e"
          onClick={onNoseTap}
          style={{ cursor: onNoseTap ? 'pointer' : 'default' }}
        />
        <ellipse cx="118" cy="105" rx="2.2" ry="1.3" fill="#fff" opacity="0.6" pointerEvents="none" />

        {/* Mouth & tongue */}
        <path d="M 110 116 Q 120 124 130 116" fill="none" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
        {(mood === 'happy' || mood === 'petted' || mood === 'eating') && (
          <path d="M 115 119 Q 120 132 125 119 Z" fill="#ff6f91" stroke={OUTLINE} strokeWidth="2" />
        )}

        {/* Face accessories */}
        {equipped.face === 'sunglasses' && (
          <g fill="#263238" stroke={OUTLINE} strokeWidth="2.5">
            <rect x="86" y="84" width="28" height="18" rx="6" />
            <rect x="126" y="84" width="28" height="18" rx="6" />
            <line x1="114" y1="92" x2="126" y2="92" strokeWidth="3" />
          </g>
        )}
        {equipped.face === 'goggles' && (
          <g fill="rgba(140,220,255,0.45)" stroke="#ff9800" strokeWidth="3.5">
            <circle cx="102" cy="94" r="13" />
            <circle cx="138" cy="94" r="13" />
            <line x1="115" y1="94" x2="125" y2="94" />
          </g>
        )}
        {equipped.face === 'star_glasses' && (
          <g fill="rgba(255,224,102,0.5)" stroke="#f59e0b" strokeWidth="3">
            <circle cx="102" cy="94" r="12" />
            <circle cx="138" cy="94" r="12" />
            <line x1="114" y1="94" x2="126" y2="94" />
          </g>
        )}

        {/* Hats */}
        {equipped.hat === 'crown' && (
          <path d="M 92 62 L 98 38 L 112 52 L 120 32 L 128 52 L 142 38 L 148 62 Z" fill="#ffd447" stroke={OUTLINE} strokeWidth="3" />
        )}
        {equipped.hat === 'wizard_hat' && (
          <g>
            <path d="M 80 64 L 120 14 L 160 64 Z" fill="#5e35b1" stroke={OUTLINE} strokeWidth="3" />
            <ellipse cx="120" cy="64" rx="46" ry="8" fill="#5e35b1" stroke={OUTLINE} strokeWidth="3" />
            <circle cx="120" cy="42" r="4" fill="#ffd447" />
          </g>
        )}
        {equipped.hat === 'rescue_helmet' && (
          <g>
            <path d="M 80 66 Q 120 26 160 66 Z" fill="#ef5350" stroke={OUTLINE} strokeWidth="3" />
            <rect x="76" y="62" width="88" height="10" rx="5" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2.5" />
          </g>
        )}
        {(equipped.hat === 'plumber_cap' || equipped.hat === 'pup_cap') && (
          <g>
            <path d="M 82 66 Q 120 32 158 66 Z" fill={equipped.hat === 'plumber_cap' ? '#e53935' : '#1e88e5'} stroke={OUTLINE} strokeWidth="3" />
            <ellipse cx="128" cy="66" rx="38" ry="7" fill={equipped.hat === 'plumber_cap' ? '#c62828' : '#1565c0'} stroke={OUTLINE} strokeWidth="2.5" />
          </g>
        )}
        {equipped.hat === 'pirate_hat' && (
          <g>
            <path d="M 76 66 Q 120 26 164 66 L 154 72 L 86 72 Z" fill="#2d3142" stroke={OUTLINE} strokeWidth="3" />
            <circle cx="120" cy="52" r="6" fill="#ffd447" />
          </g>
        )}
      </g>

      {/* Hand item */}
      {equipped.hand === 'golden_carrot_wand' && (
        <g transform="translate(166, 134) rotate(18)">
          <line x1="0" y1="0" x2="0" y2="54" stroke="#b87333" strokeWidth="5" strokeLinecap="round" />
          <polygon points="0,-16 6,-2 20,0 9,9 12,22 0,15 -12,22 -9,9 -20,0 -6,-2" fill="#ffd447" stroke={OUTLINE} strokeWidth="2" />
        </g>
      )}
      {equipped.hand === 'magic_book' && (
        <g transform="translate(160, 152)">
          <rect x="0" y="0" width="28" height="34" rx="4" fill="#7e57c2" stroke={OUTLINE} strokeWidth="2.5" />
          <circle cx="14" cy="17" r="5" fill="#ffd447" />
        </g>
      )}

      {/* Stage 1 basket */}
      {level === 1 && (
        <g>
          <path d="M 68 188 L 172 188 L 160 218 L 80 218 Z" fill="#c68642" stroke={OUTLINE} strokeWidth="3.5" />
          <rect x="64" y="182" width="112" height="12" rx="6" fill="#d99a56" stroke={OUTLINE} strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}
