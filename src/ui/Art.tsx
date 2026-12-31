import type { ReactNode, SVGProps } from 'react';

const OUTLINE = '#5b4636';

const carrot = (body: string) => (
  <>
    <path d="M34 20q-3-12-10-13 0 8 5 14M36 19q0-12 8-14 4 8-3 15M38 21q8-9 15-6-1 8-11 10" fill="#5fb85a" />
    <path d="M28 21q8-5 16 3 4 6-2 12Q30 52 12 57q-3 0-2-4 4-18 18-32z" fill={body} />
    <path d="M26 30l6 4M22 40l5 3M36 32l4 3" fill="none" />
  </>
);
const flower = (petal: string) => (
  <>
    <path d="M32 34v24M32 50q10-2 12-10-10 0-12 10" fill="#5fb85a" />
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <ellipse key={a} cx="32" cy="11" rx="6" ry="9" fill={petal} transform={`rotate(${a} 32 23)`} />
    ))}
    <circle cx="32" cy="23" r="7" fill="#a8703a" />
  </>
);
const STAR = 'M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z';

/** Every picture in the game, in the same line and palette as the rabbit. */
const PICTURES = {
  carrot: carrot('#ff9a4a'),
  golden_carrot: (
    <>
      {carrot('#ffd23f')}
      <path d="M50 38l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM12 14l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff2b0" strokeWidth="1.5" />
    </>
  ),
  berry: (
    <>
      <path d="M32 58Q8 42 11 25q4-9 21-7 17-2 21 7 3 17-21 33z" fill="#ec4b5d" />
      <path d="M32 21q-12 4-17-3 8-7 17-5 9-2 17 5-5 7-17 3zM32 14V6" fill="#5fb85a" />
      <path d="M22 31v2M32 30v2M42 31v2M26 41v2M37 41v2M32 49v1" stroke="#ffe08a" fill="none" />
    </>
  ),
  banana: (
    <>
      <path d="M46 8q4-1 5 3 7 26-13 38-14 8-27 2-2-3 1-5 32-3 32-34z" fill="#ffd94f" />
      <path d="M44 9l6-3 2 6-6 2zM11 46l-3 4 4 3z" fill="#8a5a2b" />
      <path d="M47 18q0 24-22 32" fill="none" />
    </>
  ),
  apple: (
    <>
      <path d="M32 21q-10-7-18 1-8 11 1 26 7 12 17 7 10 5 17-7 9-15 1-26-8-8-18-1z" fill="#ec4b5d" />
      <path d="M32 21q0-8 4-13" fill="none" />
      <path d="M35 14q6-9 15-6-4 9-15 6z" fill="#5fb85a" />
      <path d="M18 29q-3 6 0 12" fill="none" stroke="#ffb3bb" />
    </>
  ),
  pizza: (
    <>
      <path d="M8 18l48 0-24 40z" fill="#ffd66b" />
      <path d="M6 18q0-9 9-9h34q9 0 9 9-6 5-26 5T6 18z" fill="#d9914a" />
      <circle cx="25" cy="30" r="5" fill="#e2574c" />
      <circle cx="40" cy="31" r="5" fill="#e2574c" />
      <circle cx="32" cy="44" r="4" fill="#e2574c" />
    </>
  ),
  water: (
    <>
      <path d="M14 10h36l-5 46H19z" fill="#eef8ff" />
      <path d="M16 25q8-5 16 0t16 0l-3 31H19z" fill="#69bdf0" />
      <path d="M24 34v12" fill="none" stroke="#fff" />
    </>
  ),
  ball: (
    <>
      <circle cx="32" cy="32" r="25" fill="#fff" />
      <path d="M32 7a25 25 0 0 1 22 14Q40 20 32 32zM54 44a25 25 0 0 1-26 13Q38 46 32 32q12 0 22 12zM10 20a25 25 0 0 0 3 28Q20 36 32 32 20 30 10 20z" fill="#ec5f6f" />
      <circle cx="32" cy="32" r="5" fill="#ffd23f" />
    </>
  ),
  drum: (
    <>
      <path d="M9 26v22q23 14 46 0V26z" fill="#e2574c" />
      <path d="M9 30l12 22 11-19 11 19 12-22" fill="none" stroke="#ffe08a" />
      <ellipse cx="32" cy="25" rx="23" ry="8" fill="#fff4dd" />
      <path d="M12 6l16 17M52 6L36 23" fill="none" strokeWidth="3.5" />
      <circle cx="12" cy="6" r="3" fill="#d9914a" />
      <circle cx="52" cy="6" r="3" fill="#d9914a" />
    </>
  ),
  guitar: (
    <>
      <path d="M36 23L50 6l7 6-15 17z" fill="#8a5a2b" />
      <path d="M22 24q8-5 13 0 1 5 5 5 7 5 1 13-4 3-5 8-6 11-19 6Q5 47 10 36q3-3 7-4 2-5 5-8z" fill="#e8a04c" />
      <circle cx="27" cy="38" r="6" fill="#5b4636" />
      <path d="M17 49L48 13" fill="none" stroke="#fff4dd" strokeWidth="1.5" />
    </>
  ),
  book: (
    <>
      <path d="M6 14q14-5 26 3 12-8 26-3v38q-14-4-26 4-12-8-26-4z" fill="#4c9be0" />
      <path d="M11 13q12-3 21 5v33q-9-6-21-4zM53 13q-12-3-21 5v33q9-6 21-4z" fill="#fff" />
      <path d="M16 23q6-1 11 2M16 31q6-1 11 2M48 23q-6-1-11 2M48 31q-6-1-11 2" fill="none" strokeWidth="2" />
    </>
  ),
  bed: (
    <>
      <path d="M6 14v40M58 32v22" fill="none" strokeWidth="4" />
      <path d="M6 36h52v12H6z" fill="#a8703a" />
      <rect x="9" y="26" width="18" height="11" rx="5" fill="#fff" />
      <path d="M24 38V30q0-5 6-5h20q8 0 8 8v5z" fill="#7ea6f0" />
    </>
  ),
  umbrella: (
    <>
      <path d="M32 28v22q0 7 7 7t6-7" fill="none" strokeWidth="3.5" />
      <path d="M5 34Q8 10 32 9q24 1 27 25-5-5-9 0-5-5-9 0-4-5-9 0-5-5-9 0-4-5-9 0-4-5-9 0z" fill="#9b6ce0" />
      <path d="M32 9q-10 8-9 25M32 9q10 8 9 25M32 9V5" fill="none" />
    </>
  ),
  sunglasses: (
    <>
      <path d="M5 24h54" fill="none" strokeWidth="4" />
      <path d="M7 24h21q1 18-11 18T7 24zM36 24h21q2 18-10 18T36 24z" fill="#3b4a6b" />
      <path d="M12 29l5 6M42 29l5 6" stroke="#a9c4f5" fill="none" />
    </>
  ),
  scarf: (
    <>
      <path d="M32 30l14 26-12 3-10-24z" fill="#3b82c4" />
      <path d="M10 18q22 12 44 0 5 8-2 14-20 11-40 0-7-6-2-14z" fill="#4c9be0" />
      <path d="M38 42l-9 3M42 49l-10 4M20 23v10M44 23v10" fill="none" stroke="#fff" />
    </>
  ),
  boots: (
    <>
      <path d="M16 8h17v24q3 5 14 7 9 3 8 12H16z" fill="#b8743a" />
      <path d="M14 50h42v7H14z" fill="#5b4636" />
      <path d="M15 16h18M27 24h7M28 31h7" fill="none" stroke="#ffe08a" />
    </>
  ),
  flashlight: (
    <>
      <path d="M27 24L58 6v36z" fill="#fff0a0" stroke="none" />
      <path d="M22 26l12-8 8 13-12 8z" fill="#ffd23f" />
      <path d="M22 27L6 43q-1 9 9 9l16-14z" fill="#e2574c" />
      <circle cx="19" cy="39" r="2.500" fill="#fff" />
    </>
  ),
  telescope: (
    <>
      <path d="M29 34l-9 24M31 34l11 24M30 34v22" fill="none" strokeWidth="3.500" />
      <path d="M10 32l30-19 7 11-31 18z" fill="#6a78d8" />
      <path d="M39 10l8-5 11 17-8 5z" fill="#ffd23f" />
      <path d="M6 34l5-3 6 10-5 3z" fill="#ffd23f" />
    </>
  ),
  map: (
    <>
      <path d="M6 14l17-6 18 6 17-6v42l-17 6-18-6-17 6z" fill="#f8e3b0" />
      <path d="M23 8v42M41 14v42" fill="none" strokeWidth="1.5" />
      <path d="M13 42q8-13 17-9t13-9" fill="none" stroke="#4c9be0" strokeDasharray="4 5" />
      <path d="M44 16l8 8M52 16l-8 8" fill="none" stroke="#e2574c" strokeWidth="4" />
    </>
  ),
  key: (
    <>
      <path d="M28 30l26 22-4 5-6-5-5 5-5-5 4-5-14-12z" fill="#ffd23f" />
      <circle cx="21" cy="22" r="15" fill="#ffd23f" />
      <circle cx="19" cy="20" r="6" fill="#fff" />
    </>
  ),
  soap: (
    <>
      <rect x="7" y="29" width="48" height="25" rx="11" fill="#7fd6c2" />
      <rect x="15" y="35" width="32" height="12" rx="6" fill="#a9eadb" strokeWidth="1.5" />
      <circle cx="20" cy="19" r="8" fill="#eaf8ff" />
      <circle cx="36" cy="14" r="6" fill="#eaf8ff" />
      <circle cx="48" cy="22" r="4" fill="#eaf8ff" />
    </>
  ),
  seed: (
    <>
      <path d="M8 52q24-14 48 0v6H8z" fill="#9a6a43" />
      <path d="M32 46V24" fill="none" strokeWidth="3.5" />
      <path d="M32 27Q12 28 11 10q20-1 21 17zM32 24Q34 8 53 9q0 18-21 15z" fill="#6cc566" />
    </>
  ),
  gift: (
    <>
      <path d="M11 29h42v28H11z" fill="#ec5f6f" />
      <path d="M7 19h50v11H7z" fill="#f47c89" />
      <path d="M27 19h10v38H27z" fill="#ffd23f" />
      <path d="M32 19Q14 18 18 9q7-6 14 10zM32 19q18-1 14-10-7-6-14 10z" fill="#ffd23f" />
    </>
  ),
  rocket: (
    <>
      <path d="M26 46q6 18 12 0z" fill="#ff9a4a" />
      <path d="M21 30L9 44v8l14-7zM43 30l12 14v8l-14-7z" fill="#e2574c" />
      <path d="M32 4q14 14 11 34l-3 9H24l-3-9Q18 18 32 4z" fill="#f4f7fb" />
      <path d="M32 4q7 7 9 15H23q2-8 9-15z" fill="#e2574c" />
      <circle cx="32" cy="29" r="6" fill="#69bdf0" />
    </>
  ),
  magnet: (
    <>
      <path d="M9 10h14v22q0 10 9 10t9-10V10h14v23q0 23-23 23T9 33z" fill="#e2574c" />
      <path d="M9 10h14v10H9zM41 10h14v10H41z" fill="#eef2f7" />
    </>
  ),
  bubbles: (
    <>
      <circle cx="23" cy="38" r="17" fill="#d3f0ff" />
      <circle cx="46" cy="21" r="12" fill="#e9dcff" />
      <circle cx="47" cy="48" r="7" fill="#ffdcec" />
      <path d="M14 33q2-7 8-8M40 18q2-4 5-5" fill="none" stroke="#fff" strokeWidth="3" />
    </>
  ),
  rescue_helmet: (
    <>
      <path d="M10 43q0-31 22-31t22 31z" fill="#e2574c" />
      <rect x="4" y="41" width="56" height="10" rx="5" fill="#ffd23f" />
      <path d="M29 20h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="#fff" strokeWidth="1.5" />
    </>
  ),
  wizard_hat: (
    <>
      <path d="M36 4q-4 7 3 17l10 27H15z" fill="#6a4fc0" />
      <ellipse cx="32" cy="50" rx="27" ry="8" fill="#7c61d4" />
      <path d="M31 24l2 5 5 1-4 4 1 5-4-3-5 3 1-5-3-4 5-1z" fill="#ffd23f" strokeWidth="1.5" />
    </>
  ),
  crown: (
    <>
      <path d="M8 50L5 19l15 12L32 9l12 22 15-12-3 31z" fill="#ffd23f" />
      <circle cx="32" cy="41" r="4" fill="#ec5f6f" />
      <circle cx="18" cy="42" r="3" fill="#69bdf0" />
      <circle cx="46" cy="42" r="3" fill="#69bdf0" />
    </>
  ),
  plumber_cap: (
    <>
      <path d="M8 40Q6 12 32 11t25 27z" fill="#e2403a" />
      <path d="M8 40q22-9 50-2 5 8-4 11-22-7-44 0-6-3-2-9z" fill="#c93029" />
      <circle cx="32" cy="24" r="9" fill="#fff" />
      <path d="M27 29v-9l5 5 5-5v9" fill="none" stroke="#e2403a" />
    </>
  ),
  pup_cap: (
    <>
      <path d="M6 24q8-15 26-15t26 15l-8 16H14z" fill="#3f7fd0" />
      <path d="M13 38h38v8H13z" fill="#2c5c9c" />
      <path d="M12 46q20-6 40 0-6 10-20 10t-20-10z" fill="#2b3a55" />
      <path d="M32 15l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#ffd23f" strokeWidth="1.5" />
    </>
  ),
  overalls: (
    <>
      <path d="M14 6l8 20M50 6l-8 20" fill="none" stroke="#3f6fb5" strokeWidth="6" />
      <path d="M19 22h26v14h9v22H36V48h-8v10H10V36h9z" fill="#4c86d1" />
      <path d="M26 28h12v9H26z" fill="#3f6fb5" />
      <circle cx="21" cy="25" r="2.5" fill="#ffd23f" strokeWidth="1.5" />
      <circle cx="43" cy="25" r="2.5" fill="#ffd23f" strokeWidth="1.5" />
    </>
  ),
  pokeball: (
    <>
      <circle cx="32" cy="32" r="25" fill="#fff" />
      <path d="M7 32a25 25 0 0 1 50 0z" fill="#e2403a" />
      <circle cx="32" cy="32" r="8" fill="#fff" />
      <circle cx="32" cy="32" r="3" fill="#dfe6ee" />
    </>
  ),
  goggles: (
    <>
      <path d="M4 26h56v10H4z" fill="#8a5a2b" />
      <circle cx="19" cy="31" r="14" fill="#c4ccd6" />
      <circle cx="45" cy="31" r="14" fill="#c4ccd6" />
      <circle cx="19" cy="31" r="8" fill="#bfe9ff" />
      <circle cx="45" cy="31" r="8" fill="#bfe9ff" />
    </>
  ),
  bowtie: (
    <>
      <path d="M32 32L8 16q-5 16 0 32zM32 32l24-16q5 16 0 32z" fill="#ec5f8f" />
      <circle cx="32" cy="32" r="7" fill="#f78fb3" />
    </>
  ),
  rescue_vest: (
    <>
      <path d="M18 7l8 4q6 6 12 0l8-4 6 20v30H12V27z" fill="#ff9a4a" />
      <path d="M12 36h40v7H12z" fill="#fff0a0" />
      <path d="M32 14v43" fill="none" />
    </>
  ),
  hero_cape: (
    <>
      <path d="M20 10h24q4 24 13 44-7 6-13 0-6 6-12 0-6 6-12 0-6 6-13 0 9-20 13-44z" fill="#d8434f" />
      <path d="M17 8h30v8H17z" fill="#ffd23f" />
      <path d="M26 20l-4 30M38 20l4 30" fill="none" />
    </>
  ),
  dragon_wings: (
    <>
      <path d="M30 46Q26 16 5 11q-3 20 2 36 6-7 11 0 5-7 12-1zM34 46q4-30 25-35 3 20-2 36-6-7-11 0-5-7-12-1z" fill="#58b98a" />
      <path d="M29 42Q20 26 8 14M35 42q9-16 21-28" fill="none" />
    </>
  ),
  golden_carrot_wand: (
    <>
      <path d="M12 58l24-30" fill="none" strokeWidth="6" />
      <path d="M44 7l5 11 11 3-9 8 1 12-10-6-11 5 3-12-8-8 12-2z" fill="#ffd23f" />
    </>
  ),
  moon: <path d="M42 6Q18 8 17 32t27 26Q8 63 7 32 8 3 42 6z" fill="#ffe08a" transform="translate(6)" />,
  crystal: (
    <>
      <path d="M18 10h28l13 15-27 32L5 25z" fill="#7fd0f5" />
      <path d="M5 25h54M18 10l6 15 8 32 8-32 6-15M24 25l8-15 8 15" fill="none" strokeWidth="1.8" />
    </>
  ),
  dinosaur: (
    <>
      <path d="M4 40q8 2 12-6 6-10 16-8 6 0 8-8V14q2-8 12-8 8 2 8 9-2 5-10 5-1 12-4 18v18h-8V46H26v10h-8V46Q8 48 4 40z" fill="#7cc576" />
      <circle cx="51" cy="13" r="1.8" fill="#4a3d42" stroke="none" />
    </>
  ),
  pirate_hat: (
    <>
      <path d="M4 42q8-4 12-16 16-20 32 0 4 12 12 16-28 14-56 0z" fill="#3a4160" />
      <path d="M32 23l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd447" strokeWidth="1.5" />
    </>
  ),
  star_glasses: (
    <>
      <path d="M28 32h8" fill="none" />
      <path d="M17 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1zM47 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffe066" />
    </>
  ),
  explorer_vest: (
    <>
      <path d="M14 10h12l6 12 6-12h12v46H34V24h-4v32H14z" fill="#c89b5a" />
      <path d="M18 38h8v9h-8zM38 38h8v9h-8z" fill="#a87b3d" />
    </>
  ),
  magic_book: (
    <>
      <path d="M12 8h36q6 0 6 6v42H16q-4 0-4-5zM20 8v48" fill="#7e57c2" />
      <path d="M37 18l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ffd447" strokeWidth="1.5" />
    </>
  ),
  puppy: (
    <>
      <circle cx="32" cy="34" r="22" fill="#f1d3a4" />
      <path d="M13 22Q2 22 5 44q10 2 12-14zM51 22q11 0 8 22-10 2-12-14z" fill="#a8703a" />
      <circle cx="24" cy="31" r="3" fill={OUTLINE} />
      <circle cx="40" cy="31" r="3" fill={OUTLINE} />
      <path d="M27 38h10l-5 6z" fill={OUTLINE} />
      <path d="M32 44q-4 6-8 2M32 44q4 6 8 2" fill="none" />
    </>
  ),
  star: <path d={STAR} fill="#ffd23f" />,
  fire: (
    <>
      <path d="M33 4q3 12 13 20 14 14 4 27-8 9-18 9T14 51Q5 38 17 25q3 7 7 7 0-17 9-28z" fill="#ff8a3c" />
      <path d="M33 32q11 11 7 20-8 7-16 0-4-10 9-20z" fill="#ffd94f" />
    </>
  ),
  palette: (
    <>
      <path d="M32 9q26 1 26 21 0 12-13 11-9 0-6 8 1 7-8 7Q6 55 6 32 7 10 32 9z" fill="#e8b878" />
      <circle cx="20" cy="24" r="4" fill="#ec5f6f" />
      <circle cx="34" cy="19" r="4" fill="#ffd23f" />
      <circle cx="46" cy="28" r="4" fill="#4c9be0" />
      <circle cx="17" cy="38" r="4" fill="#5fb85a" />
    </>
  ),
  search: (
    <>
      <path d="M40 40l17 17" fill="none" strokeWidth="8" />
      <circle cx="27" cy="27" r="19" fill="#d3f0ff" strokeWidth="4" />
      <path d="M17 24q2-7 9-8" fill="none" stroke="#fff" strokeWidth="3.5" />
    </>
  ),
  target: (
    <>
      <circle cx="30" cy="34" r="24" fill="#ec5f6f" />
      <circle cx="30" cy="34" r="16" fill="#fff" />
      <circle cx="30" cy="34" r="8" fill="#ec5f6f" />
      <path d="M30 34L52 12" fill="none" strokeWidth="3.5" />
      <path d="M48 16l1-9 5-4 1 6 6 1-4 5z" fill="#4c9be0" />
    </>
  ),
  castle: (
    <>
      <path d="M12 58V26h40v32z" fill="#cdbdf0" />
      <path d="M6 58V22h14v36zM44 58V22h14v36z" fill="#b7a3e8" />
      <path d="M4 22L13 6l9 16zM42 22l9-16 9 16z" fill="#ec5f8f" />
      <path d="M25 58V46q7-10 14 0v12z" fill="#8a5a2b" />
    </>
  ),
  puzzle: (
    <>
      <path d="M8 18h14q-4-12 6-12t6 12h14v14q12-4 12 6t-12 6v14H8z" fill="#6cc566" />
      <path d="M17 28h20M17 38h24M17 48h14" fill="none" stroke="#fff" strokeWidth="4" />
    </>
  ),
  bowl: (
    <>
      <path d="M22 25l6-14 5 14zM34 25l9-13 2 14z" fill="#ff9a4a" />
      <path d="M6 28h52q0 26-15 28H21Q6 54 6 28z" fill="#4c9be0" />
      <ellipse cx="32" cy="28" rx="26" ry="6" fill="#8fc4f2" />
      <path d="M32 40q-6-6-8 0 0 5 8 9 8-4 8-9-2-6-8 0z" fill="#fff" stroke="none" />
    </>
  ),
  done: (
    <>
      <circle cx="32" cy="32" r="25" fill="#5fc583" />
      <path d="M20 33l9 9 16-19" fill="none" stroke="#fff" strokeWidth="6" />
    </>
  ),
  heart: <path d="M32 56Q6 38 8 22 12 8 24 11q6 2 8 8 2-6 8-8 12-3 16 11 2 16-24 34z" fill="#f0607c" />,
  sunflower: flower('#ffd23f'),
  daisy: flower('#ffffff'),
  tulip: (
    <>
      <path d="M32 32v26M32 54q-12-2-14-14 12 2 14 14" fill="#5fb85a" />
      <path d="M17 10l8 7 7-10 7 10 8-7q3 24-15 25-18-1-15-25z" fill="#f47ca4" />
    </>
  ),
  mushroom: (
    <>
      <path d="M24 34h16l3 24H21z" fill="#fff4dd" />
      <path d="M6 37Q8 9 32 9t26 28q-26 8-52 0z" fill="#e2574c" />
      <circle cx="22" cy="24" r="4" fill="#fff" />
      <circle cx="37" cy="19" r="4" fill="#fff" />
      <circle cx="45" cy="31" r="3" fill="#fff" />
    </>
  ),
  tree: (
    <>
      <path d="M27 46h10v13H27z" fill="#9a6a43" />
      <path d="M32 4l15 20h-7l13 23H11l13-23h-7z" fill="#4fae5a" />
    </>
  ),
  brick: (
    <>
      <rect x="12" y="17" width="10" height="11" rx="3" fill="#e2574c" />
      <rect x="24" y="17" width="10" height="11" rx="3" fill="#e2574c" />
      <rect x="36" y="17" width="10" height="11" rx="3" fill="#e2574c" />
      <rect x="48" y="17" width="10" height="11" rx="3" fill="#e2574c" transform="translate(-6)" />
      <rect x="7" y="27" width="50" height="26" rx="4" fill="#e2574c" />
      <path d="M12 34h40" fill="none" stroke="#f0857a" strokeWidth="3" />
    </>
  ),
  pancake: (
    <>
      <ellipse cx="32" cy="52" rx="25" ry="6" fill="#bcd8f0" />
      <ellipse cx="32" cy="44" rx="20" ry="7" fill="#eebd76" />
      <ellipse cx="32" cy="36" rx="17" ry="6" fill="#f7d79a" />
      <ellipse cx="32" cy="29" rx="13" ry="6" fill="#eebd76" />
      <path d="M21 27q11-7 22 0-2 5-11 5t-11-5z" fill="#c97b3f" />
      <rect x="27" y="15" width="10" height="7" rx="2" fill="#ffe98a" transform="rotate(-8 32 19)" />
    </>
  ),
  race_car: (
    <>
      <path d="M53 7h10v5H55z" fill="#374151" />
      <path d="M55 12l-4 11" fill="none" strokeWidth="3" />
      <path d="M4 44l5-13q2-5 9-5h8l8-11q2-3 7-3h5q6 1 8 7l3 7q2 2 2 6v12z" fill="#e2574c" />
      <path d="M31 24l6-9h5l5 9z" fill="#bfe9ff" />
      <rect x="7" y="35" width="50" height="4" fill="#ffd23f" stroke="none" />
      <circle cx="18" cy="46" r="8" fill="#374151" />
      <circle cx="47" cy="46" r="8" fill="#374151" />
      <circle cx="18" cy="46" r="3" fill="#cfd8e3" stroke="none" />
      <circle cx="47" cy="46" r="3" fill="#cfd8e3" stroke="none" />
    </>
  ),
  frying_pan: (
    <>
      <path d="M39 25L58 10l4 5L44 30z" fill="#374151" />
      <circle cx="28" cy="34" r="18" fill="#5b6b7a" />
      <circle cx="28" cy="34" r="13" fill="#8496a8" />
      <circle cx="28" cy="34" r="9" fill="#f2c879" />
      <path d="M22 30q6-4 12 0" fill="none" stroke="#fff" strokeWidth="2" />
    </>
  ),
  flag: (
    <>
      <path d="M14 6v52" fill="none" strokeWidth="4" />
      <rect x="16" y="8" width="38" height="24" rx="2" fill="#ffffff" />
      <rect x="16" y="8" width="13" height="12" fill="#374151" stroke="none" />
      <rect x="41" y="8" width="13" height="12" fill="#374151" stroke="none" />
      <rect x="28" y="20" width="13" height="12" fill="#374151" stroke="none" />
    </>
  ),
  wheel: (
    <>
      <circle cx="32" cy="32" r="24" fill="#374151" />
      <circle cx="32" cy="32" r="14" fill="#cfd8e3" />
      <path d="M32 18v28M21 21l22 22M43 21L21 43" fill="none" strokeWidth="3" />
      <circle cx="32" cy="32" r="5" fill="#8a97a8" />
    </>
  ),
  cookie: (
    <>
      <circle cx="32" cy="32" r="24" fill="#d99a55" />
      <circle cx="22" cy="24" r="3" fill="#6b4226" stroke="none" />
      <circle cx="37" cy="20" r="3" fill="#6b4226" stroke="none" />
      <circle cx="45" cy="31" r="3" fill="#6b4226" stroke="none" />
      <circle cx="27" cy="38" r="3" fill="#6b4226" stroke="none" />
      <circle cx="39" cy="45" r="3" fill="#6b4226" stroke="none" />
      <circle cx="20" cy="43" r="3" fill="#6b4226" stroke="none" />
    </>
  ),
  fish: (
    <>
      <path d="M42 32l16-13v26z" fill="#ff8a3c" />
      <path d="M6 32Q24 12 46 32Q24 52 6 32z" fill="#ff9a4a" />
      <path d="M26 21q7 11 0 22" fill="none" stroke="#ffd23f" strokeWidth="4" />
      <path d="M32 24q6 8 0 16" fill="none" stroke="#ffd23f" strokeWidth="4" />
      <circle cx="17" cy="29" r="3" fill={OUTLINE} stroke="none" />
    </>
  ),
  bird: (
    <>
      <path d="M14 42q-5-17 9-24 13-7 26 2l9 7-10 3q2 12-8 18-15 8-26-6z" fill="#69bdf0" />
      <circle cx="46" cy="23" r="9" fill="#69bdf0" />
      <path d="M54 21l9 3-9 4z" fill="#ffb347" />
      <ellipse cx="29" cy="35" rx="10" ry="6" fill="#4c9be0" transform="rotate(-18 29 35)" />
      <circle cx="48" cy="21" r="2.5" fill={OUTLINE} stroke="none" />
      <path d="M24 49v7M40 47v7" fill="none" strokeWidth="3" />
    </>
  ),
  cat: (
    <>
      <path d="M15 26l-3-13 13 6zM49 26l3-13-13 6z" fill="#f2c879" />
      <path d="M17 22l-1-6 7 3zM47 22l1-6-7 3z" fill="#f7a8b8" stroke="none" />
      <circle cx="32" cy="35" r="20" fill="#f2c879" />
      <circle cx="25" cy="33" r="3" fill={OUTLINE} stroke="none" />
      <circle cx="39" cy="33" r="3" fill={OUTLINE} stroke="none" />
      <path d="M29 40h6l-3 4z" fill="#ec5f8f" stroke="none" />
      <path d="M32 44v3M32 47q-4 4-8 1M32 47q4 4 8 1" fill="none" strokeWidth="2" />
      <path d="M10 38H20M11 45l9-2M54 38H44M53 45l-9-2" fill="none" strokeWidth="1.8" />
    </>
  ),
  butterfly: (
    <>
      <ellipse cx="19" cy="26" rx="13" ry="9" fill="#9b6ce0" transform="rotate(-30 19 26)" />
      <ellipse cx="45" cy="26" rx="13" ry="9" fill="#9b6ce0" transform="rotate(30 45 26)" />
      <ellipse cx="20" cy="42" rx="11" ry="8" fill="#ec5f8f" transform="rotate(25 20 42)" />
      <ellipse cx="44" cy="42" rx="11" ry="8" fill="#ec5f8f" transform="rotate(-25 44 42)" />
      <ellipse cx="32" cy="34" rx="4" ry="15" fill="#5b4636" stroke="none" />
      <circle cx="32" cy="18" r="5" fill="#5b4636" stroke="none" />
      <path d="M29 14Q22 6 15 8M35 14q7-8 14-6" fill="none" strokeWidth="2.5" />
      <circle cx="19" cy="25" r="3" fill="#fff" stroke="none" />
      <circle cx="45" cy="25" r="3" fill="#fff" stroke="none" />
    </>
  ),
  bee: (
    <>
      <ellipse cx="26" cy="20" rx="10" ry="6" fill="#cfe9ff" transform="rotate(-25 26 20)" />
      <ellipse cx="40" cy="20" rx="10" ry="6" fill="#cfe9ff" transform="rotate(25 40 20)" />
      <ellipse cx="32" cy="38" rx="17" ry="13" fill="#ffd23f" />
      <path d="M26 27q-2 11 0 22M36 26q2 12 0 24" fill="none" stroke="#5b4636" strokeWidth="5" />
      <circle cx="20" cy="35" r="2.5" fill={OUTLINE} stroke="none" />
      <path d="M49 38l8 2-8 3z" fill="#5b4636" stroke="none" />
    </>
  ),
  rainbow: (
    <>
      <path d="M8 50a24 24 0 0 1 48 0" fill="none" stroke="#ec5f6f" strokeWidth="6" />
      <path d="M14 50a18 18 0 0 1 36 0" fill="none" stroke="#ff9a4a" strokeWidth="6" />
      <path d="M20 50a12 12 0 0 1 24 0" fill="none" stroke="#ffd23f" strokeWidth="6" />
      <ellipse cx="10" cy="50" rx="10" ry="6" fill="#ffffff" />
      <ellipse cx="54" cy="50" rx="10" ry="6" fill="#ffffff" />
    </>
  ),
  train: (
    <>
      <circle cx="16" cy="12" r="4" fill="#eef2f7" />
      <circle cx="22" cy="8" r="5" fill="#eef2f7" />
      <rect x="12" y="16" width="8" height="12" fill="#374151" />
      <rect x="7" y="27" width="37" height="18" rx="4" fill="#5fb85a" />
      <rect x="34" y="15" width="17" height="18" rx="3" fill="#3f9e4d" />
      <rect x="38" y="18" width="9" height="8" fill="#bfe9ff" stroke="none" />
      <rect x="11" y="31" width="8" height="8" fill="#bfe9ff" stroke="none" />
      <rect x="22" y="31" width="8" height="8" fill="#bfe9ff" stroke="none" />
      <circle cx="16" cy="49" r="6" fill="#374151" />
      <circle cx="32" cy="49" r="6" fill="#374151" />
      <circle cx="46" cy="49" r="6" fill="#374151" />
    </>
  ),
  boat: (
    <>
      <path d="M34 36V10l17 19z" fill="#fff4dd" />
      <path d="M34 36V16l-13 15z" fill="#ffd9a0" />
      <path d="M34 8v30" fill="none" strokeWidth="3" />
      <path d="M34 8l10 3-10 4z" fill="#ec5f6f" stroke="none" />
      <path d="M7 36h50l-7 15H15z" fill="#b8743a" />
      <path d="M4 56q7-5 14 0t14 0 14 0 14 0" fill="none" stroke="#69bdf0" strokeWidth="3" />
    </>
  ),
  plane: (
    <>
      <path d="M10 30l-3-13h9l9 12z" fill="#e2574c" />
      <path d="M6 38q27-14 52-5l-2 9q-26 6-50-4z" fill="#eef2f7" />
      <path d="M30 40l9 13h-9l-7-11z" fill="#69bdf0" />
      <circle cx="22" cy="35" r="3" fill="#69bdf0" stroke="none" />
      <circle cx="32" cy="34" r="3" fill="#69bdf0" stroke="none" />
      <circle cx="42" cy="34" r="3" fill="#69bdf0" stroke="none" />
    </>
  ),
  turtle: (
    <>
      <ellipse cx="44" cy="47" rx="7" ry="4" fill="#a5d68f" />
      <ellipse cx="20" cy="47" rx="7" ry="4" fill="#a5d68f" />
      <ellipse cx="30" cy="36" rx="20" ry="14" fill="#7cc576" />
      <path d="M18 32q12-8 24 0M22 42q8-6 16 0" fill="none" stroke="#4f9f57" strokeWidth="2.5" />
      <circle cx="52" cy="31" r="8" fill="#a5d68f" />
      <circle cx="55" cy="29" r="2" fill={OUTLINE} stroke="none" />
    </>
  ),
  lion: (
    <>
      <circle cx="32" cy="33" r="24" fill="#d97a34" />
      <circle cx="17" cy="17" r="6" fill="#f2b84b" />
      <circle cx="47" cy="17" r="6" fill="#f2b84b" />
      <circle cx="32" cy="34" r="16" fill="#f7c96b" />
      <circle cx="26" cy="31" r="2.5" fill={OUTLINE} stroke="none" />
      <circle cx="38" cy="31" r="2.5" fill={OUTLINE} stroke="none" />
      <path d="M29 37h6l-3 4z" fill={OUTLINE} stroke="none" />
      <path d="M32 41q-4 4-7 1M32 41q4 4 7 1" fill="none" strokeWidth="2" />
    </>
  ),
  elephant: (
    <>
      <ellipse cx="14" cy="31" rx="10" ry="15" fill="#9fb0c2" />
      <ellipse cx="50" cy="31" rx="10" ry="15" fill="#9fb0c2" />
      <circle cx="32" cy="30" r="16" fill="#b4c4d4" />
      <path d="M28 36q0 16 10 18 4 0 4-5-6 0-6-13" fill="#b4c4d4" />
      <circle cx="26" cy="27" r="2.5" fill={OUTLINE} stroke="none" />
      <circle cx="38" cy="27" r="2.5" fill={OUTLINE} stroke="none" />
    </>
  ),
  whale: (
    <>
      <path d="M46 36l12-10v16z" fill="#4c9be0" />
      <path d="M8 38q2-20 22-20t20 18q0 12-18 14H14q-6 0-6-12z" fill="#4c9be0" />
      <path d="M12 42q14 6 28 2" fill="none" stroke="#dceeff" strokeWidth="5" />
      <circle cx="19" cy="32" r="2.5" fill={OUTLINE} stroke="none" />
      <path d="M28 18V9M28 9q-5-5-9-2M28 9q5-5 9-2" fill="none" stroke="#69bdf0" strokeWidth="2.5" />
    </>
  ),
  robot: (
    <>
      <path d="M32 14V7" fill="none" strokeWidth="3" />
      <circle cx="32" cy="6" r="3" fill="#ec5f6f" />
      <rect x="16" y="14" width="32" height="22" rx="6" fill="#9fb0c2" />
      <circle cx="25" cy="24" r="3.5" fill="#ffd23f" />
      <circle cx="39" cy="24" r="3.5" fill="#ffd23f" />
      <path d="M25 31h14" fill="none" strokeWidth="2.5" />
      <rect x="18" y="38" width="28" height="18" rx="4" fill="#69bdf0" />
      <rect x="26" y="43" width="12" height="8" rx="2" fill="#fff4dd" />
    </>
  ),
  ice_cream: (
    <>
      <path d="M20 34h24L32 58z" fill="#e8b06b" />
      <circle cx="24" cy="29" r="9" fill="#f7a8b8" />
      <circle cx="40" cy="29" r="9" fill="#fff2b0" />
      <circle cx="32" cy="19" r="9" fill="#9be0b8" />
      <circle cx="32" cy="9" r="3.5" fill="#ec4b5d" />
    </>
  ),
  tent: (
    <>
      <path d="M6 52L32 12l26 40z" fill="#ff9a4a" />
      <path d="M24 52l8-18 8 18z" fill="#5b4636" />
      <path d="M32 12v-5" fill="none" strokeWidth="3" />
    </>
  ),
  monkey: (
    <>
      <path d="M50 44q14-1 11-13" fill="none" stroke="#a86832" strokeWidth="4" />
      <circle cx="13" cy="27" r="7" fill="#a86832" />
      <circle cx="51" cy="27" r="7" fill="#a86832" />
      <circle cx="13" cy="27" r="3.5" fill="#f7a8b8" stroke="none" />
      <circle cx="51" cy="27" r="3.5" fill="#f7a8b8" stroke="none" />
      <circle cx="32" cy="30" r="19" fill="#a86832" />
      <ellipse cx="32" cy="33" rx="13" ry="11" fill="#f2c879" />
      <ellipse cx="32" cy="38" rx="8" ry="6" fill="#ffe0b3" stroke="none" />
      <circle cx="26" cy="30" r="2.5" fill={OUTLINE} stroke="none" />
      <circle cx="38" cy="30" r="2.5" fill={OUTLINE} stroke="none" />
      <path d="M28 42q4 3 8 0" fill="none" strokeWidth="2" />
    </>
  ),
  owl: (
    <>
      <path d="M20 21l-4-10 10 5zM44 21l4-10-10 5z" fill="#8a5a8f" />
      <ellipse cx="32" cy="36" rx="16" ry="20" fill="#8a5a8f" />
      <ellipse cx="32" cy="41" rx="10" ry="13" fill="#f2e2c9" stroke="none" />
      <ellipse cx="16" cy="38" rx="5" ry="11" fill="#6f4673" transform="rotate(12 16 38)" />
      <ellipse cx="48" cy="38" rx="5" ry="11" fill="#6f4673" transform="rotate(-12 48 38)" />
      <circle cx="25" cy="27" r="6" fill="#ffffff" />
      <circle cx="39" cy="27" r="6" fill="#ffffff" />
      <circle cx="25" cy="27" r="2.8" fill={OUTLINE} stroke="none" />
      <circle cx="39" cy="27" r="2.8" fill={OUTLINE} stroke="none" />
      <path d="M29 33h6l-3 4z" fill="#ffb347" />
      <path d="M25 56v4M39 56v4" fill="none" stroke="#ff9a4a" strokeWidth="3" />
    </>
  ),
  camel: (
    <>
      <path d="M8 34q-3 10 3 14" fill="none" stroke="#d99a55" strokeWidth="3.5" />
      <rect x="17" y="42" width="6" height="15" rx="3" fill="#d99a55" />
      <rect x="24" y="42" width="6" height="15" rx="3" fill="#e8b06b" />
      <rect x="38" y="42" width="6" height="15" rx="3" fill="#d99a55" />
      <rect x="45" y="42" width="6" height="15" rx="3" fill="#e8b06b" />
      <ellipse cx="31" cy="37" rx="20" ry="12" fill="#e8b06b" />
      <path d="M21 30q10-13 20 0z" fill="#e8b06b" />
      <path d="M45 32l10-17h9l-8 19z" fill="#e8b06b" />
      <ellipse cx="59" cy="16" rx="9" ry="7" fill="#e8b06b" />
      <circle cx="61" cy="14" r="2" fill={OUTLINE} stroke="none" />
      <path d="M52 9q1-4 4-5" fill="none" stroke="#d99a55" strokeWidth="3" />
    </>
  ),
  dragon: (
    <>
      <path d="M47 44q15 2 12 11-2 7-11 4" fill="none" stroke="#58b98a" strokeWidth="5" />
      <path d="M17 32Q4 28 3 14q9 3 14 8z" fill="#3f9e6e" />
      <ellipse cx="32" cy="40" rx="17" ry="14" fill="#58b98a" />
      <ellipse cx="32" cy="43" rx="10" ry="10" fill="#bfe9c9" stroke="none" />
      <path d="M24 28l-4-8 8 3zM40 28l4-8-8 3z" fill="#ffd23f" />
      <circle cx="32" cy="21" r="12" fill="#58b98a" />
      <ellipse cx="32" cy="26" rx="8" ry="6" fill="#bfe9c9" stroke="none" />
      <circle cx="27" cy="18" r="2.2" fill={OUTLINE} stroke="none" />
      <circle cx="37" cy="18" r="2.2" fill={OUTLINE} stroke="none" />
      <circle cx="29" cy="25" r="1.3" fill={OUTLINE} stroke="none" />
      <circle cx="35" cy="25" r="1.3" fill={OUTLINE} stroke="none" />
      <path d="M20 30l-4 7M16 38l-3 7" fill="none" stroke="#ffd23f" strokeWidth="3" />
    </>
  ),
  snowman: (
    <>
      <path d="M22 30L11 21M42 30l11-9" fill="none" stroke="#8a5a2b" strokeWidth="3.5" />
      <circle cx="32" cy="45" r="14" fill="#eef8ff" />
      <circle cx="32" cy="28" r="10.5" fill="#eef8ff" />
      <circle cx="32" cy="15" r="8" fill="#eef8ff" />
      <circle cx="29" cy="14" r="1.5" fill={OUTLINE} stroke="none" />
      <circle cx="35" cy="14" r="1.5" fill={OUTLINE} stroke="none" />
      <path d="M32 15l9 2-9 3z" fill="#ff9a4a" stroke="none" />
      <rect x="24" y="21" width="16" height="4.5" rx="2" fill="#ec5f6f" />
      <rect x="35" y="24" width="5" height="9" rx="2" fill="#ec5f6f" transform="rotate(10 37 28)" />
      <circle cx="32" cy="29" r="1.8" fill={OUTLINE} stroke="none" />
      <circle cx="32" cy="36" r="1.8" fill={OUTLINE} stroke="none" />
      <circle cx="32" cy="44" r="1.8" fill={OUTLINE} stroke="none" />
      <rect x="25" y="3" width="14" height="8" rx="2" fill="#374151" />
      <rect x="21" y="10" width="22" height="3.5" rx="1.5" fill="#374151" />
    </>
  ),
  lighthouse: (
    <>
      <path d="M37 17L59 8v9L37 22z" fill="#ffe98a" stroke="none" />
      <path d="M27 17L5 8v9l22 5z" fill="#ffe98a" stroke="none" />
      <path d="M25 13l7-8 7 8z" fill="#374151" />
      <rect x="27" y="13" width="10" height="9" fill="#ffd23f" />
      <rect x="28" y="13" width="8" height="9" fill="#fff3b0" stroke="none" />
      <path d="M26 22h12l2 32H24z" fill="#ec5f6f" />
      <path d="M27 30h10l.8 6H26.2z" fill="#ffffff" stroke="none" />
      <path d="M25.4 44h13.2l.7 6H24.7z" fill="#ffffff" stroke="none" />
      <rect x="30" y="44" width="4.5" height="10" rx="2" fill="#5b4636" />
      <path d="M4 57q7-5 14 0t14 0 14 0 14 0" fill="none" stroke="#69bdf0" strokeWidth="3.5" />
    </>
  ),
  octopus: (
    <>
      <circle cx="32" cy="24" r="16" fill="#9b6ce0" />
      <circle cx="26" cy="23" r="2.5" fill={OUTLINE} stroke="none" />
      <circle cx="38" cy="23" r="2.5" fill={OUTLINE} stroke="none" />
      <path d="M28 29q4 3 8 0" fill="none" strokeWidth="2" />
      <path d="M18 36q-8 10-4 18M24 38q-4 12 0 18M32 39v17M40 38q4 12 0 18M46 36q8 10 4 18" fill="none" stroke="#9b6ce0" strokeWidth="5" />
    </>
  ),
  penguin: (
    <>
      <ellipse cx="32" cy="36" rx="17" ry="21" fill="#374151" />
      <ellipse cx="32" cy="39" rx="11" ry="15" fill="#ffffff" stroke="none" />
      <circle cx="27" cy="24" r="2.5" fill="#ffffff" stroke="none" />
      <circle cx="37" cy="24" r="2.5" fill="#ffffff" stroke="none" />
      <circle cx="27" cy="24" r="1.2" fill={OUTLINE} stroke="none" />
      <circle cx="37" cy="24" r="1.2" fill={OUTLINE} stroke="none" />
      <path d="M28 28h8l-4 5z" fill="#ff9a4a" />
      <ellipse cx="24" cy="56" rx="6" ry="3" fill="#ff9a4a" />
      <ellipse cx="40" cy="56" rx="6" ry="3" fill="#ff9a4a" />
    </>
  ),
  volcano: (
    <>
      <path d="M6 56L24 22h16l18 34z" fill="#8a5a3b" />
      <path d="M24 22q4 9 8 4t8-4q-3 10-16 0z" fill="#ff6b35" />
      <path d="M32 20q-4-8-10-10M32 20q4-9 10-11M32 20V7" fill="none" stroke="#ff9a4a" strokeWidth="3.5" />
      <circle cx="22" cy="9" r="3" fill="#ffd23f" stroke="none" />
      <circle cx="42" cy="8" r="3" fill="#ffd23f" stroke="none" />
    </>
  ),
  planet: (
    <>
      <circle cx="32" cy="32" r="16" fill="#f2b84b" />
      <ellipse cx="32" cy="32" rx="27" ry="8" fill="none" stroke="#69bdf0" strokeWidth="4.5" transform="rotate(-20 32 32)" />
      <path d="M20 26q12-4 24 0" fill="none" stroke="#d98b32" strokeWidth="3" />
    </>
  ),
  treasure: (
    <>
      <rect x="8" y="28" width="48" height="26" rx="4" fill="#a86832" />
      <path d="M8 28q0-14 24-14t24 14z" fill="#c97e3e" />
      <rect x="8" y="26" width="48" height="5" fill="#ffd23f" />
      <rect x="28" y="24" width="8" height="12" rx="2" fill="#ffd23f" />
      <circle cx="32" cy="30" r="1.8" fill={OUTLINE} stroke="none" />
    </>
  ),
  kite: (
    <>
      <path d="M32 6l18 20-18 20-18-20z" fill="#ec5f6f" />
      <path d="M32 6v40M14 26h36" fill="none" stroke="#ffd23f" strokeWidth="2.5" />
      <path d="M32 46q6 6-2 10t6 4" fill="none" strokeWidth="2.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type ArtName = keyof typeof PICTURES;

interface ArtProps extends SVGProps<SVGSVGElement> {
  name: ArtName;
}

/** Sized by the surrounding font, like an emoji, unless given a size. */
export function Art({ name, className = '', ...rest }: ArtProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="1em"
      height="1em"
      className={`art ${className}`}
      stroke={OUTLINE}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {PICTURES[name]}
    </svg>
  );
}
