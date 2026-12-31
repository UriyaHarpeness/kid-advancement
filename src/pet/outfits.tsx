import type { EquippedItems } from '../domain/types';

/**
 * Clothes drawn once for every companion whose head is a circle at (120, 98)
 * with radius 44 and whose body is centred at (120, 162). A new shop item that
 * is drawn here fits all of them.
 */
const INK = '#4a3d42';
const STAR = (x: number, y: number) => `M${x} ${y - 15}l4.5 9.5 10.5 1.3-7.7 7.2 2 10.5-9.3-5.2-9.3 5.2 2-10.5-7.7-7.2 10.5-1.3z`;

export function NewHat({ hat }: Pick<EquippedItems, 'hat'>) {
  if (hat !== 'pirate_hat') return null;
  return (
    <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <path d="M70 64 Q82 58 90 42 Q120 18 150 42 Q158 58 170 64 Q120 80 70 64 Z" fill="#3a4160" />
      <path d="M78 64 Q120 76 162 64" fill="none" stroke="#ffd447" />
      <path d="M120 38l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd447" strokeWidth="1.5" />
    </g>
  );
}

export function NewFace({ face }: Pick<EquippedItems, 'face'>) {
  if (face !== 'star_glasses') return null;
  return (
    <g fill="#ffe066" fillOpacity="0.6" stroke="#d98200" strokeWidth="3" strokeLinejoin="round">
      <path d="M114 93h12" />
      <path d={STAR(102, 95)} />
      <path d={STAR(138, 95)} />
    </g>
  );
}

export function NewBody({ body }: Pick<EquippedItems, 'body'>) {
  if (body !== 'explorer_vest') return null;
  return (
    <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <path d="M84 140 L112 140 L114 188 L88 186 Z M156 140 L128 140 L126 188 L152 186 Z" fill="#c89b5a" />
      <rect x="92" y="164" width="16" height="14" rx="3" fill="#a87b3d" strokeWidth="2" />
      <rect x="132" y="164" width="16" height="14" rx="3" fill="#a87b3d" strokeWidth="2" />
    </g>
  );
}

export function NewHand({ hand }: Pick<EquippedItems, 'hand'>) {
  if (hand !== 'magic_book') return null;
  return (
    <g transform="translate(146 142) rotate(10)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
      <rect width="32" height="38" rx="4" fill="#7e57c2" />
      <path d="M6 0v38" />
      <path d="M19 9l2.6 6 6 2.6-6 2.6-2.6 6-2.6-6-6-2.6 6-2.6z" fill="#ffd447" strokeWidth="1.5" />
    </g>
  );
}

export function BackWear({ body }: Pick<EquippedItems, 'body'>) {
  if (body === 'hero_cape') return <path d="M76 126 Q120 144 164 126 L180 198 Q120 212 60 198 Z" fill="#d94545" stroke="#8a2323" strokeWidth="3" />;
  if (body === 'dragon_wings') {
    return (
      <g className="pet-wings" fill="#8a6cf0" stroke="#4b3699" strokeWidth="3" strokeLinejoin="round">
        <path d="M78 146 Q40 84 16 116 Q30 122 28 140 Q44 138 48 156 Q62 150 78 158 Z" />
        <path d="M162 146 Q200 84 224 116 Q210 122 212 140 Q196 138 192 156 Q178 150 162 158 Z" />
      </g>
    );
  }
  return null;
}

export function BodyWear({ body }: Pick<EquippedItems, 'body'>) {
  switch (body) {
    case 'rescue_vest':
      return <path d="M84 140 L156 140 L150 184 L90 184 Z" fill="#f29f24" stroke="#945b09" strokeWidth="3" />;
    case 'overalls':
      return (
        <g fill="#4c86d1" stroke="#2c4f82" strokeWidth="3" strokeLinejoin="round">
          <path d="M98 150 L90 126 M142 150 L150 126" fill="none" strokeWidth="6" />
          <path d="M98 146 H142 V170 H163 Q160 206 120 208 Q80 206 77 170 H98 Z" />
        </g>
      );
    case 'scarf':
      return <path d="M86 128 Q120 142 154 128 L150 142 Q120 154 90 142 Z" fill="#3b82c4" stroke="#1f4d78" strokeWidth="2.5" />;
    case 'bowtie':
      return (
        <g fill="#e04f7b" stroke="#852242" strokeWidth="2">
          <path d="M104 134 L120 142 L104 150 Z M136 134 L120 142 L136 150 Z" />
          <circle cx="120" cy="142" r="4" />
        </g>
      );
    default:
      return <NewBody body={body} />;
  }
}

export function FaceWear({ face }: Pick<EquippedItems, 'face'>) {
  if (face === 'sunglasses') {
    return (
      <g fill="#222" stroke="#111" strokeWidth="2.5">
        <rect x="88" y="84" width="28" height="18" rx="6" />
        <rect x="124" y="84" width="28" height="18" rx="6" />
        <path d="M116 92h8" />
      </g>
    );
  }
  if (face === 'goggles') {
    return (
      <g fill="#ffffff" fillOpacity="0.25" stroke="#7c8794" strokeWidth="4">
        <circle cx="103" cy="94" r="13" />
        <circle cx="137" cy="94" r="13" />
        <path d="M116 94h8" />
      </g>
    );
  }
  return <NewFace face={face} />;
}

export function HatWear({ hat }: Pick<EquippedItems, 'hat'>) {
  switch (hat) {
    case 'wizard_hat':
      return (
        <g fill="#4f3ca8" stroke="#2c1f69" strokeWidth="3">
          <path d="M120 16 L90 62 H150 Z" />
          <ellipse cx="120" cy="62" rx="38" ry="8" />
          <circle cx="120" cy="40" r="4" fill="#f5c542" strokeWidth="0" />
        </g>
      );
    case 'crown':
      return <path d="M94 62 L98 38 L110 50 L120 34 L130 50 L142 38 L146 62 Z" fill="#f5c542" stroke="#9e740b" strokeWidth="3" />;
    case 'rescue_helmet':
      return (
        <g stroke="#852019" strokeWidth="3">
          <path d="M84 68 Q120 34 156 68 Z" fill="#e0463c" />
          <rect x="78" y="64" width="84" height="8" rx="4" fill="#f5c542" />
        </g>
      );
    case 'plumber_cap':
    case 'pup_cap':
      // Plain caps in the colour of the item.
      return (
        <g fill={hat === 'plumber_cap' ? '#e2403a' : '#3f7fd0'} stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <path d="M82 66 Q84 34 120 34 Q156 34 158 66 Z" />
          <path d="M80 66 Q120 54 166 68 Q150 80 120 73 Q92 76 80 66 Z" />
        </g>
      );
    default:
      return <NewHat hat={hat} />;
  }
}

export function HandWear({ hand }: Pick<EquippedItems, 'hand'>) {
  if (hand !== 'golden_carrot_wand') return <NewHand hand={hand} />;
  return (
    <g transform="translate(154 128) rotate(20)" strokeLinecap="round">
      <path d="M0 30V0" stroke="#9e6d2b" strokeWidth="4" />
      <path d="M0 -10 L7 4 H-7 Z" fill="#f5b82e" stroke="#9e740b" strokeWidth="2" />
    </g>
  );
}

/** What each growth stage adds, so that growing is always visible. */
export function StageExtras({ level, equipped }: { level: number; equipped: EquippedItems }) {
  return (
    <>
      {level === 1 && (
        <g stroke="#8a5a2b" strokeWidth="3.5" strokeLinejoin="round">
          <path d="M58 178 H182 L170 218 Q120 228 70 218 Z" fill="#d9a261" />
          <path d="M64 196 Q120 206 176 196 M90 180 L96 221 M120 180 V224 M150 180 L144 221" fill="none" strokeWidth="2.5" />
          <rect x="52" y="172" width="136" height="12" rx="6" fill="#e8b878" />
        </g>
      )}
      {level === 4 && !equipped.body && (
        <g stroke="#7a3f18" strokeWidth="3" strokeLinejoin="round">
          <path d="M88 132 L152 184" fill="none" stroke="#c9743a" strokeWidth="7" />
          <rect x="138" y="174" width="26" height="20" rx="6" fill="#c9743a" />
        </g>
      )}
      {level === 5 && !equipped.hat && (
        <g fill="#4fae5a" stroke="#28703a" strokeWidth="2">
          {[-34, -17, 0, 17, 34].map((a) => <ellipse key={a} cx="120" cy="54" rx="7" ry="13" transform={`rotate(${a} 120 100)`} />)}
        </g>
      )}
      {level >= 6 && (
        <g fill="#ffcf3f">
          {[[36, 96], [206, 82], [48, 186], [198, 178], [120, 6]].slice(0, level - 3).map(([x, y]) => (
            <path key={x} d={`M${x} ${y! - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z`} className="twinkle" />
          ))}
        </g>
      )}
      {level >= 7 && !equipped.body && (
        <g stroke="#9e740b" strokeWidth="2.5">
          <path d="M92 136 Q120 160 148 136" fill="none" stroke="#f5c542" strokeWidth="6" />
          <circle cx="120" cy="156" r="9" fill="#f5c542" />
        </g>
      )}
    </>
  );
}

export function Aura({ level }: { level: number }) {
  if (level < 6) return null;
  return <circle className="pet-aura" cx="120" cy="128" r="84" fill="none" stroke={level >= 8 ? '#f5b82e' : '#8b6ce8'} strokeWidth="3" strokeDasharray="8 8" opacity="0.55" />;
}
