import { useId } from 'react';
import type { FigureProps } from '../characters/types';
import { computeFurPalette } from './colorUtils';
import { Aura, BackWear, BodyWear, FaceWear, HandWear, HatWear, StageExtras } from './outfits';

const HORNS = {
  upright: 'M88 66 Q74 48 76 26 Q94 38 102 58 Z',
  lop: 'M86 68 Q56 62 60 34 Q72 48 100 56 Z',
  half_lop: 'M88 64 Q80 54 84 42 Q96 48 102 58 Z',
};

/** A round, friendly dragon. Its wings grow with it. */
export function DragonSvg({ appearance, equipped, level, mood, onPet, onNoseTap, onEarTap }: FigureProps) {
  const skin = `drg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = computeFurPalette(appearance.furColor);
  const { secondaryColor: belly, innerEarColor: wing, furPattern } = appearance;
  const line = { stroke: p.outline, strokeWidth: 3.5, strokeLinejoin: 'round' as const };
  const pet = { onClick: onPet, style: { cursor: onPet ? 'pointer' : 'default' } };
  const wingScale = 0.55 + level * 0.065;
  const mirror = 'translate(240 0) scale(-1 1)';

  return (
    <svg viewBox="0 0 240 240" className={`rabbit-rig rabbit-mood-${mood}`} role="img" aria-label="דמות הדרקון">
      <defs>
        <radialGradient id={skin} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor={p.highlight} />
          <stop offset="65%" stopColor={appearance.furColor} />
          <stop offset="100%" stopColor={p.shade} />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="214" rx="56" ry="11" fill="rgba(46, 36, 29, 0.16)" />
      <Aura level={level} />

      {equipped.body !== 'dragon_wings' && (
        <g className="pet-wings">
          {[undefined, mirror].map((t) => (
            <g key={t ?? 'left'} transform={t}>
              <path
                d="M84 150 Q52 92 18 104 Q30 116 26 134 Q42 132 46 150 Q62 148 84 164 Z"
                transform={`translate(84 154) scale(${wingScale}) translate(-84 -154)`}
                fill={wing}
                {...line}
              />
            </g>
          ))}
        </g>
      )}
      <BackWear body={equipped.body} />

      {/* Tail with a leaf-shaped tip */}
      <g className="pet-tail">
        <path d="M150 190 Q196 204 200 168" fill="none" stroke={p.outline} strokeWidth="19" strokeLinecap="round" />
        <path d="M150 190 Q196 204 200 168" fill="none" stroke={appearance.furColor} strokeWidth="12" strokeLinecap="round" />
        <path d="M200 172 Q184 156 202 138 Q220 156 200 172 Z" fill={wing} {...line} />
      </g>

      <g {...pet}>
        <ellipse cx="120" cy="162" rx="45" ry="46" fill={`url(#${skin})`} {...line} />
        {furPattern !== 'solid' && (
          <>
            <ellipse cx="120" cy="170" rx="27" ry="33" fill={belly} />
            <path d="M97 156 Q120 163 143 156 M94 171 Q120 178 146 171 M98 186 Q120 193 142 186" fill="none" stroke={p.shade} strokeWidth="2.5" />
          </>
        )}
        <BodyWear body={equipped.body} />
      </g>
      <ellipse cx="96" cy="205" rx="19" ry="10" fill={`url(#${skin})`} {...line} />
      <ellipse cx="144" cy="205" rx="19" ry="10" fill={`url(#${skin})`} {...line} />

      {/* Horns and cheek fins */}
      <g onClick={onEarTap} style={{ cursor: onEarTap ? 'pointer' : 'default' }}>
        {[undefined, mirror].map((t) => (
          <g key={t ?? 'left'} transform={t}>
            <path d={HORNS[appearance.earStyle]} fill="#ffe7b0" {...line} />
            <path d="M82 92 Q58 78 54 94 Q62 98 58 108 Q68 108 80 114 Z" fill={wing} {...line} />
          </g>
        ))}
      </g>
      <path d="M108 60 L112 42 L120 54 L128 42 L132 60 Z" fill={wing} {...line} />

      <circle cx="120" cy="98" r="44" fill={`url(#${skin})`} {...line} {...pet} />
      {furPattern === 'spotted' && (
        <g fill={p.shade}>
          <circle cx="100" cy="70" r="6" /><circle cx="114" cy="64" r="4" /><circle cx="142" cy="72" r="6" />
        </g>
      )}
      {furPattern === 'sparkles' && (
        <g fill="#ffe27a">
          <circle cx="98" cy="72" r="3" /><circle cx="140" cy="68" r="3.5" /><circle cx="86" cy="146" r="3" /><circle cx="154" cy="152" r="3" />
        </g>
      )}
      <ellipse cx="120" cy="116" rx="27" ry="17" fill={belly} />
      <ellipse cx="87" cy="108" rx="7" ry="5" fill="#ff8fa3" opacity="0.5" />
      <ellipse cx="153" cy="108" rx="7" ry="5" fill="#ff8fa3" opacity="0.5" />

      {mood === 'petted' || mood === 'sneeze' ? (
        <path d="M95 94 Q103 86 111 94 M129 94 Q137 86 145 94" fill="none" stroke={p.mouthStroke} strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <g className="rabbit-eyes">
          <circle cx="103" cy="92" r="7.5" fill={appearance.eyeColor} />
          <circle cx="137" cy="92" r="7.5" fill={appearance.eyeColor} />
          <circle cx="100.5" cy="89" r="2.6" fill="#fff" />
          <circle cx="134.5" cy="89" r="2.6" fill="#fff" />
        </g>
      )}
      <FaceWear face={equipped.face} />

      <g onClick={onNoseTap} style={{ cursor: onNoseTap ? 'pointer' : 'default' }}>
        <rect x="104" y="100" width="32" height="16" fill="transparent" />
        <ellipse cx="113" cy="109" rx="2.8" ry="2" fill="#6b5148" />
        <ellipse cx="127" cy="109" rx="2.8" ry="2" fill="#6b5148" />
      </g>
      {mood === 'eating'
        ? <circle cx="120" cy="122" r="6" fill="#d96b7c" stroke="#6b5148" strokeWidth="2.5" />
        : <path d="M108 119 Q120 130 132 119" fill="none" stroke="#6b5148" strokeWidth="3.2" strokeLinecap="round" />}
      {/* A sneeze is only a few warm sparks */}
      {mood === 'sneeze' && (
        <g fill="#ffb347" stroke="#e0672a" strokeWidth="2">
          <circle cx="120" cy="136" r="7" /><circle cx="106" cy="146" r="4" /><circle cx="135" cy="148" r="5" />
        </g>
      )}

      <HatWear hat={equipped.hat} />
      <ellipse cx="94" cy="154" rx="12" ry="9" fill={`url(#${skin})`} {...line} />
      <ellipse cx="146" cy="154" rx="12" ry="9" fill={`url(#${skin})`} {...line} />
      <HandWear hand={equipped.hand} />
      <StageExtras level={level} equipped={equipped} />
    </svg>
  );
}
