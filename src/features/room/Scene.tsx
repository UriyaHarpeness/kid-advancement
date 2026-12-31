import { Art, type ArtName } from '../../ui/Art';

interface Palette {
  sky: [string, string];
  far: string;
  near: string;
  ground: string;
  night?: boolean;
  decor: [ArtName, ArtName, ArtName];
}

const PALETTES: Record<string, Palette> = {
  sunny_garden: { sky: ['#8fd8ff', '#e3f7ff'], far: '#a9df8f', near: '#82cf72', ground: '#62b95b', decor: ['sunflower', 'tulip', 'daisy'] },
  magic_forest: { sky: ['#4fb3a5', '#c9f2df'], far: '#4f9f7c', near: '#3a8566', ground: '#2f7057', decor: ['mushroom', 'tree', 'mushroom'] },
  cloud_kingdom: { sky: ['#9db8ff', '#fbe6ff'], far: '#ffffff', near: '#f1f3ff', ground: '#dfe6ff', decor: ['star', 'castle', 'star'] },
  rescue_bay: { sky: ['#7fd0ff', '#e6f8ff'], far: '#6cc3ec', near: '#3f9fd8', ground: '#f3d99b', decor: ['puppy', 'umbrella', 'star'] },
  crystal_planet: { sky: ['#1c1b4b', '#6a4bb8'], far: '#7d62cf', near: '#5f48ae', ground: '#46358c', night: true, decor: ['crystal', 'rocket', 'crystal'] },
  race_track: { sky: ['#ffb973', '#ffe6c9'], far: '#9aa5b1', near: '#7d8894', ground: '#565d66', decor: ['flag', 'wheel', 'race_car'] },
  bakery: { sky: ['#ffe3b3', '#fff6e0'], far: '#f2c879', near: '#e8a04c', ground: '#c97b3f', decor: ['pancake', 'pizza', 'frying_pan'] },
  ocean_world: { sky: ['#2689b8', '#7ed4ec'], far: '#1c729c', near: '#155c80', ground: '#e9cf96', decor: ['fish', 'bubbles', 'star'] },
  dino_valley: { sky: ['#ffb973', '#fff0c2'], far: '#8eb868', near: '#6d9b4f', ground: '#567f3d', decor: ['tree', 'mushroom', 'sunflower'] },
};

const STARS = [[40, 60], [95, 130], [150, 45], [215, 105], [290, 55], [345, 140], [370, 40], [20, 190]] as const;

/** Only plants sway in the wind; a castle or a car stands still. */
const PLANTS = new Set<ArtName>(['sunflower', 'tulip', 'daisy', 'mushroom', 'tree']);

const DECOR_SPOTS = [
  { x: '40', y: '452', width: '44', height: '44' },
  { x: '306', y: '434', width: '50', height: '50' },
  { x: '292', y: '528', width: '34', height: '34' },
];

export function Scene({ id }: { id: string }) {
  const day = PALETTES[id] ?? PALETTES.sunny_garden!;
  const hour = new Date().getHours();
  const isEvening = !day.night && (hour >= 19 || hour < 6);
  const p: Palette = isEvening ? { ...day, sky: ['#27336b', '#8f8fd0'], night: true } : day;
  return (
    <svg className="scene" viewBox="0 0 400 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sceneSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.sky[0]} />
          <stop offset="75%" stopColor={p.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="600" fill="url(#sceneSky)" />
      {p.night ? (
        <>
          {STARS.map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r="2.5" fill="#fff" className="twinkle" style={{ animationDelay: `${(i * 0.45).toFixed(2)}s` }} />
          ))}
          <line x1="60" y1="80" x2="115" y2="110" stroke="#fff9d6" strokeWidth="2.5" strokeLinecap="round" className="shooting-star" />
          {isEvening && <Art name="moon" className="scene-moon" x="306" y="236" width="62" height="62" />}
        </>
      ) : (
        <>
          <circle cx="196" cy="128" r="34" fill="#ffd84d" />
          <circle cx="196" cy="128" r="48" fill="#ffd84d" opacity="0.25" className="sun-glow" />
        </>
      )}
      {!p.night && (
        <g fill="#fff" opacity="0.9">
          <g className="cloud cloud-a">
            <ellipse cx="80" cy="170" rx="38" ry="15" />
            <circle cx="70" cy="158" r="17" />
            <circle cx="92" cy="154" r="21" />
          </g>
          <g className="cloud cloud-b">
            <ellipse cx="240" cy="235" rx="30" ry="11" />
            <circle cx="235" cy="226" r="15" />
          </g>
        </g>
      )}
      {!p.night && (id === 'sunny_garden' || id === 'magic_forest' || id === 'dino_valley') && (
        <g className="scene-flutter">
          <Art name="butterfly" x="72" y="290" width="28" height="28" />
        </g>
      )}
      <path d="M0 420 Q90 330 200 400 T400 370 V600 H0Z" fill={p.far} />
      <path d="M0 460 Q120 400 240 445 T400 430 V600 H0Z" fill={p.near} />
      <path d="M0 505 Q200 465 400 505 V600 H0Z" fill={p.ground} />
      {isEvening && <path d="M0 420 Q90 330 200 400 T400 370 V600 H0Z" fill="#1d2a5c" opacity="0.28" />}
      {id === 'ocean_world' && (
        <g fill="none" stroke="#fff" strokeWidth="2" opacity="0.7">
          <circle cx="75" cy="480" r="6" className="scene-bubble" />
          <circle cx="325" cy="460" r="4.5" className="scene-bubble" style={{ animationDelay: '2.2s' }} />
          <circle cx="260" cy="500" r="7" className="scene-bubble" style={{ animationDelay: '4.1s' }} />
        </g>
      )}
      {p.decor.map((name, i) => (
        <g key={i} className={PLANTS.has(name) ? 'scene-plant' : undefined} style={{ animationDelay: `${i * 1.1}s` }}>
          <Art name={name} {...DECOR_SPOTS[i]!} />
        </g>
      ))}
    </svg>
  );
}
