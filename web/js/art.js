// Original cartoon art, drawn as inline SVG from simple shapes so it scales
// to any screen and needs no image files. Every dino faces right in a
// 200x160 box with its feet near the bottom.
//
// Face details (eyes, mouths, teeth, nostrils, whiskers, blush) carry
// class="fx". The colouring game keeps those as they are and turns every
// other shape into a white region a child can fill in.

const eye = (x, y, r = 7) =>
  `<g class="fx"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="none"/>` +
  `<circle cx="${x + 1.5}" cy="${y + 1}" r="${r * 0.55}" fill="#2b211b" stroke="none"/>` +
  `<circle cx="${x + 3}" cy="${y - 1.5}" r="${r * 0.2}" fill="#fff" stroke="none"/></g>`;

const blush = (x, y) =>
  `<ellipse class="fx" cx="${x}" cy="${y}" rx="6" ry="3.5" fill="#ff8fa3" opacity=".6" stroke="none"/>`;

const smile = (d) =>
  `<path class="fx" d="${d}" fill="none" stroke="#3a2a1a" stroke-width="3" stroke-linecap="round"/>`;

const leg = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="${fill}"/>`;

const SPECIES = {
  trex: {
    name: 'T-Rex',
    diet: 'meat',
    size: 1.3,
    c: { body: '#f28c28', belly: '#ffd9a8', line: '#a8551a', accent: '#ffb74d' },
    draw: (c) => `
      <path d="M62 108 Q30 110 6 134 Q38 132 72 128 Z" fill="${c.body}"/>
      ${leg(66, 116, 22, 34, c.line)}
      <ellipse cx="92" cy="106" rx="40" ry="30" fill="${c.body}"/>
      <ellipse cx="104" cy="114" rx="24" ry="17" fill="${c.belly}" stroke="none"/>
      ${leg(96, 118, 22, 32, c.body)}
      <ellipse cx="122" cy="82" rx="20" ry="26" fill="${c.body}"/>
      <rect x="108" y="28" width="84" height="50" rx="24" fill="${c.body}"/>
      <polygon class="fx" points="150,65 154,73 158,66" fill="#fff" stroke="none"/>
      <polygon class="fx" points="162,66 166,74 170,65" fill="#fff" stroke="none"/>
      <polygon class="fx" points="174,63 178,71 182,62" fill="#fff" stroke="none"/>
      ${smile('M138 64 Q162 70 186 60')}
      ${eye(146, 46, 8)}
      <circle class="fx" cx="182" cy="40" r="2.5" fill="${c.line}" stroke="none"/>
      ${blush(160, 56)}
      <path d="M126 102 q14 2 15 13" fill="none" stroke="${c.line}" stroke-width="7" stroke-linecap="round"/>`,
  },

  triceratops: {
    name: 'Triceratops',
    diet: 'plants',
    size: 1.1,
    c: { body: '#5b9bd5', belly: '#cfe4f7', line: '#2f6496', accent: '#ffb74d' },
    draw: (c) => `
      <path d="M45 100 Q20 104 6 118 Q28 122 50 116 Z" fill="${c.body}"/>
      ${leg(72, 118, 20, 30, c.line)}${leg(130, 118, 20, 30, c.line)}
      <ellipse cx="92" cy="104" rx="54" ry="32" fill="${c.body}"/>
      <ellipse cx="96" cy="118" rx="34" ry="12" fill="${c.belly}" stroke="none"/>
      ${leg(48, 118, 22, 32, c.body)}${leg(108, 118, 22, 32, c.body)}
      <circle cx="142" cy="76" r="34" fill="${c.accent}"/>
      <circle cx="128" cy="58" r="4" fill="#fff3d6" stroke="none"/>
      <circle cx="144" cy="50" r="4" fill="#fff3d6" stroke="none"/>
      <circle cx="160" cy="54" r="4" fill="#fff3d6" stroke="none"/>
      <circle cx="120" cy="76" r="4" fill="#fff3d6" stroke="none"/>
      <ellipse cx="160" cy="96" rx="28" ry="22" fill="${c.body}"/>
      <path d="M150 70 L178 28 L162 74 Z" fill="#fff3d6"/>
      <path d="M164 74 L196 40 L174 80 Z" fill="#fff3d6"/>
      <path d="M178 88 L186 72 L186 90 Z" fill="#fff3d6"/>
      <path d="M180 90 Q198 98 186 112 Q176 110 176 100 Z" fill="${c.line}"/>
      ${eye(158, 90, 7)}
      ${smile('M162 107 Q170 111 177 106')}
      ${blush(148, 102)}`,
  },

  stego: {
    name: 'Stegosaurus',
    diet: 'plants',
    size: 1.1,
    c: { body: '#6cc070', belly: '#d8f5c8', line: '#3e7d3a', accent: '#ff8a50' },
    draw: (c) => `
      ${[[54, 84], [74, 70], [98, 64], [122, 68], [142, 82]]
        .map(([x, y]) => `<path d="M${x - 13} ${y + 16} L${x} ${y - 18} L${x + 13} ${y + 16} Z" fill="${c.accent}"/>`)
        .join('')}
      <path d="M42 106 Q18 102 4 88 Q16 112 44 120 Z" fill="${c.body}"/>
      <polygon points="8,96 0,80 14,94" fill="#fff3d6"/>
      <polygon points="18,101 13,84 24,99" fill="#fff3d6"/>
      ${leg(62, 118, 20, 30, c.line)}${leg(120, 118, 20, 30, c.line)}
      <ellipse cx="92" cy="108" rx="56" ry="30" fill="${c.body}"/>
      <ellipse cx="96" cy="122" rx="36" ry="9" fill="${c.belly}" stroke="none"/>
      ${leg(46, 118, 22, 32, c.body)}${leg(104, 118, 22, 32, c.body)}
      <ellipse cx="150" cy="116" rx="18" ry="12" fill="${c.body}"/>
      <ellipse cx="170" cy="118" rx="22" ry="15" fill="${c.body}"/>
      ${eye(172, 113, 6)}
      ${smile('M176 125 Q183 128 188 123')}
      ${blush(166, 125)}`,
  },

  bronto: {
    name: 'Brontosaurus',
    diet: 'plants',
    size: 1.4,
    c: { body: '#a07cd6', belly: '#e6dbf7', line: '#64479a', accent: '#c9b1ef' },
    draw: (c) => `
      <path d="M50 110 Q20 118 2 102 Q14 130 54 128 Z" fill="${c.body}"/>
      ${leg(58, 120, 22, 30, c.line)}${leg(104, 120, 22, 30, c.line)}
      <path d="M108 104 Q132 70 146 34" fill="none" stroke="${c.line}" stroke-width="30" stroke-linecap="round"/>
      <path d="M108 104 Q132 70 146 34" fill="none" stroke="${c.body}" stroke-width="24" stroke-linecap="round"/>
      <ellipse cx="82" cy="114" rx="46" ry="30" fill="${c.body}"/>
      <ellipse cx="86" cy="127" rx="30" ry="9" fill="${c.belly}" stroke="none"/>
      <circle cx="70" cy="98" r="6" fill="${c.accent}" stroke="none"/>
      <circle cx="90" cy="92" r="5" fill="${c.accent}" stroke="none"/>
      <circle cx="104" cy="102" r="4" fill="${c.accent}" stroke="none"/>
      ${leg(44, 120, 24, 30, c.body)}${leg(90, 120, 24, 30, c.body)}
      <ellipse cx="158" cy="30" rx="23" ry="15" fill="${c.body}"/>
      ${eye(160, 25, 6)}
      ${smile('M166 37 Q172 40 178 35')}
      ${blush(153, 36)}`,
  },

  ptero: {
    name: 'Pteranodon',
    diet: 'meat',
    size: 0.8,
    c: { body: '#ef6f8e', belly: '#fcd3dd', line: '#a63d58', accent: '#ffd54f' },
    draw: (c) => `
      <path d="M96 84 L8 56 Q24 96 70 106 Z" fill="${c.body}"/>
      <path d="M104 84 L192 56 Q176 96 130 106 Z" fill="${c.body}"/>
      <path d="M90 88 L30 68 M110 88 L170 68" stroke="${c.belly}" stroke-width="3" fill="none"/>
      <path d="M94 120 l-5 14 M106 120 l5 14" stroke="${c.line}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <ellipse cx="100" cy="98" rx="16" ry="26" fill="${c.body}"/>
      <ellipse cx="100" cy="104" rx="9" ry="16" fill="${c.belly}" stroke="none"/>
      <path d="M96 54 L62 36 L98 66 Z" fill="${c.body}"/>
      <path d="M116 56 L162 64 L116 70 Z" fill="${c.accent}"/>
      <ellipse cx="106" cy="62" rx="16" ry="13" fill="${c.body}"/>
      ${eye(108, 59, 6)}
      ${blush(112, 68)}`,
  },

  ankylo: {
    name: 'Ankylosaurus',
    diet: 'plants',
    size: 1.0,
    c: { body: '#c9a14a', belly: '#f3e2b6', line: '#7f6224', accent: '#8d6e2f' },
    draw: (c) => `
      <path d="M44 112 Q24 110 16 104 L18 120 Q32 122 46 122 Z" fill="${c.body}"/>
      <ellipse cx="14" cy="112" rx="13" ry="11" fill="${c.accent}"/>
      ${leg(62, 120, 20, 28, c.line)}${leg(118, 120, 20, 28, c.line)}
      <path d="M36 128 Q38 72 98 72 Q158 72 160 128 Z" fill="${c.body}"/>
      ${[[60, 102], [80, 90], [100, 86], [120, 90], [140, 102], [72, 116], [98, 106], [124, 116]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c.accent}" stroke="none"/>`)
        .join('')}
      ${[44, 70, 98, 126, 152]
        .map((x) => `<polygon points="${x - 6},128 ${x},140 ${x + 6},128" fill="#fff3d6"/>`)
        .join('')}
      ${leg(48, 122, 22, 28, c.body)}${leg(126, 122, 22, 28, c.body)}
      <polygon points="160,106 154,94 168,102" fill="#fff3d6"/>
      <ellipse cx="172" cy="116" rx="21" ry="15" fill="${c.body}"/>
      ${eye(174, 111, 6)}
      ${smile('M178 123 Q184 126 189 121')}
      ${blush(167, 123)}`,
  },

  raptor: {
    name: 'Velociraptor',
    diet: 'meat',
    size: 0.7,
    c: { body: '#2bb3a8', belly: '#c4f0ec', line: '#1a746c', accent: '#ff7043' },
    draw: (c) => `
      <path d="M72 96 Q30 88 2 78 Q28 104 74 112 Z" fill="${c.body}"/>
      ${leg(96, 108, 14, 36, c.line)}
      <ellipse cx="92" cy="148" rx="12" ry="5" fill="${c.line}"/>
      <ellipse cx="108" cy="146" rx="12" ry="5" fill="${c.line}"/>
      <ellipse cx="96" cy="100" rx="32" ry="20" fill="${c.body}" transform="rotate(-10 96 100)"/>
      <ellipse cx="104" cy="106" rx="18" ry="10" fill="${c.belly}" stroke="none"/>
      <path d="M72 88 q8 -6 14 0 M86 84 q8 -6 14 0" stroke="${c.accent}" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${leg(78, 110, 16, 38, c.body)}
      <ellipse cx="124" cy="80" rx="12" ry="18" fill="${c.body}" transform="rotate(30 124 80)"/>
      <path d="M124 56 q-10 -14 2 -16 q2 9 8 11 Z" fill="${c.accent}"/>
      <ellipse cx="148" cy="64" rx="27" ry="13" fill="${c.body}"/>
      ${eye(146, 59, 6)}
      ${smile('M156 71 Q164 73 172 68')}
      ${blush(140, 70)}
      <path d="M118 96 q10 6 8 15" fill="none" stroke="${c.line}" stroke-width="5" stroke-linecap="round"/>`,
  },

  parasaur: {
    name: 'Parasaurolophus',
    diet: 'plants',
    size: 1.0,
    c: { body: '#f2c94c', belly: '#fff2c4', line: '#a8862a', accent: '#ef6f8e' },
    draw: (c) => `
      <path d="M48 106 Q20 112 4 100 Q16 124 52 124 Z" fill="${c.body}"/>
      ${leg(60, 118, 20, 30, c.line)}${leg(104, 118, 20, 30, c.line)}
      <ellipse cx="86" cy="108" rx="46" ry="30" fill="${c.body}"/>
      <ellipse cx="92" cy="121" rx="30" ry="10" fill="${c.belly}" stroke="none"/>
      ${leg(48, 118, 22, 32, c.body)}${leg(92, 118, 22, 32, c.body)}
      <ellipse cx="126" cy="84" rx="16" ry="24" fill="${c.body}"/>
      <path d="M140 56 L100 28" fill="none" stroke="${c.line}" stroke-width="15" stroke-linecap="round"/>
      <path d="M140 56 L100 28" fill="none" stroke="${c.accent}" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="150" cy="64" rx="24" ry="15" fill="${c.body}"/>
      <ellipse cx="172" cy="70" rx="12" ry="7" fill="${c.belly}"/>
      ${eye(148, 60, 6)}
      ${blush(154, 72)}`,
  },

  spino: {
    name: 'Spinosaurus',
    diet: 'meat',
    size: 1.35,
    c: { body: '#e0533d', belly: '#ffd2c4', line: '#93301f', accent: '#ffcc80' },
    draw: (c) => `
      <path d="M60 108 Q28 116 4 132 Q36 132 70 126 Z" fill="${c.body}"/>
      <path d="M52 100 Q58 30 92 32 Q126 30 132 92 Z" fill="${c.accent}"/>
      <path d="M68 96 L70 48 M84 94 L86 36 M100 94 L100 34 M116 94 L114 44" stroke="${c.line}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>
      ${leg(64, 116, 22, 34, c.line)}
      <ellipse cx="92" cy="106" rx="42" ry="28" fill="${c.body}"/>
      <ellipse cx="104" cy="114" rx="24" ry="15" fill="${c.belly}" stroke="none"/>
      ${leg(96, 118, 22, 32, c.body)}
      <ellipse cx="128" cy="88" rx="16" ry="22" fill="${c.body}"/>
      <rect x="124" y="62" width="72" height="28" rx="14" fill="${c.body}"/>
      <ellipse cx="140" cy="68" rx="18" ry="14" fill="${c.body}"/>
      <polygon class="fx" points="156,86 159,93 162,87" fill="#fff" stroke="none"/>
      <polygon class="fx" points="168,87 171,94 174,87" fill="#fff" stroke="none"/>
      <polygon class="fx" points="180,86 183,93 186,86" fill="#fff" stroke="none"/>
      ${smile('M148 84 Q170 89 192 82')}
      ${eye(142, 64, 7)}
      <circle class="fx" cx="189" cy="70" r="2.5" fill="${c.line}" stroke="none"/>
      ${blush(152, 78)}
      <path d="M122 102 q14 2 15 13" fill="none" stroke="${c.line}" stroke-width="7" stroke-linecap="round"/>`,
  },

  pachy: {
    name: 'Pachycephalosaurus',
    diet: 'plants',
    size: 0.9,
    c: { body: '#9ccc3c', belly: '#ecf7c8', line: '#5f8420', accent: '#e6a23c' },
    draw: (c) => `
      <path d="M62 106 Q30 106 6 122 Q36 128 70 124 Z" fill="${c.body}"/>
      ${leg(72, 114, 20, 36, c.line)}
      <ellipse cx="96" cy="104" rx="36" ry="28" fill="${c.body}"/>
      <ellipse cx="104" cy="113" rx="20" ry="14" fill="${c.belly}" stroke="none"/>
      ${leg(98, 116, 20, 34, c.body)}
      <ellipse cx="124" cy="82" rx="15" ry="22" fill="${c.body}"/>
      <ellipse cx="146" cy="68" rx="26" ry="20" fill="${c.body}"/>
      <ellipse cx="168" cy="76" rx="11" ry="9" fill="${c.body}"/>
      <path d="M122 60 Q126 24 152 26 Q176 30 172 58 Z" fill="${c.accent}"/>
      ${[[122, 64], [128, 54], [172, 62]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#fff3d6"/>`)
        .join('')}
      ${eye(150, 66, 6)}
      ${smile('M158 81 Q166 84 174 79')}
      ${blush(144, 78)}
      <path d="M118 98 q11 4 10 13" fill="none" stroke="${c.line}" stroke-width="6" stroke-linecap="round"/>`,
  },

  dilo: {
    name: 'Dilophosaurus',
    diet: 'meat',
    size: 0.9,
    c: { body: '#5c6bc0', belly: '#d9ddf5', line: '#33408a', accent: '#ef5350' },
    draw: (c) => `
      <path d="M64 102 Q30 102 4 120 Q34 126 70 118 Z" fill="${c.body}"/>
      ${leg(72, 110, 18, 38, c.line)}
      <ellipse cx="94" cy="102" rx="36" ry="24" fill="${c.body}"/>
      <ellipse cx="104" cy="110" rx="20" ry="13" fill="${c.belly}" stroke="none"/>
      ${leg(96, 112, 18, 38, c.body)}
      <ellipse cx="124" cy="80" rx="13" ry="22" fill="${c.body}" transform="rotate(25 124 80)"/>
      <path d="M124 58 Q130 14 154 50 Z" fill="${c.accent}"/>
      <path d="M142 54 Q154 10 176 50 Z" fill="${c.accent}"/>
      <ellipse cx="152" cy="62" rx="30" ry="14" fill="${c.body}"/>
      ${eye(148, 58, 6)}
      ${smile('M158 68 Q168 71 178 65')}
      <circle class="fx" cx="178" cy="58" r="2.2" fill="${c.line}" stroke="none"/>
      ${blush(140, 68)}
      <path d="M118 96 q11 4 9 13" fill="none" stroke="${c.line}" stroke-width="6" stroke-linecap="round"/>`,
  },

  iguano: {
    name: 'Iguanodon',
    diet: 'plants',
    size: 1.15,
    c: { body: '#90a4ae', belly: '#e3eaee', line: '#546e7a', accent: '#fff3d6' },
    draw: (c) => `
      <path d="M48 100 Q20 98 4 84 Q14 112 52 118 Z" fill="${c.body}"/>
      ${leg(60, 116, 20, 32, c.line)}${leg(108, 118, 18, 30, c.line)}
      <ellipse cx="86" cy="104" rx="46" ry="28" fill="${c.body}"/>
      <ellipse cx="92" cy="117" rx="30" ry="9" fill="${c.belly}" stroke="none"/>
      ${leg(46, 116, 22, 32, c.body)}${leg(94, 118, 20, 30, c.body)}
      <ellipse cx="128" cy="86" rx="16" ry="21" fill="${c.body}"/>
      <ellipse cx="152" cy="74" rx="26" ry="15" fill="${c.body}"/>
      <ellipse cx="174" cy="80" rx="10" ry="8" fill="${c.belly}"/>
      <path d="M120 98 q10 8 8 20" fill="none" stroke="${c.line}" stroke-width="14" stroke-linecap="round"/>
      <path d="M120 98 q10 8 8 20" fill="none" stroke="${c.body}" stroke-width="9" stroke-linecap="round"/>
      <path d="M121 118 L144 94 L133 124 Z" fill="${c.accent}"/>
      ${eye(150, 68, 6)}
      ${smile('M160 83 Q166 85 172 81')}
      ${blush(146, 80)}`,
  },

  therizino: {
    name: 'Therizinosaurus',
    diet: 'plants',
    size: 1.2,
    c: { body: '#c08a5b', belly: '#f7e3cc', line: '#7d5432', accent: '#f5deb3' },
    draw: (c) => `
      <path d="M58 100 Q30 96 14 82 Q22 110 62 114 Z" fill="${c.body}"/>
      ${leg(78, 116, 18, 32, c.line)}
      ${[[64, 86], [76, 76], [92, 72], [108, 76]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c.accent}"/>`)
        .join('')}
      <path d="M112 86 L138 48" fill="none" stroke="${c.line}" stroke-width="20" stroke-linecap="round"/>
      <path d="M112 86 L138 48" fill="none" stroke="${c.body}" stroke-width="14" stroke-linecap="round"/>
      <ellipse cx="90" cy="104" rx="34" ry="32" fill="${c.body}"/>
      <ellipse cx="96" cy="114" rx="22" ry="20" fill="${c.belly}" stroke="none"/>
      ${leg(94, 118, 20, 30, c.body)}
      <ellipse cx="148" cy="42" rx="18" ry="11" fill="${c.body}"/>
      ${eye(150, 38, 5)}
      ${smile('M154 47 Q159 49 164 45')}
      ${blush(143, 46)}
      <path d="M114 92 Q132 96 136 108" fill="none" stroke="${c.line}" stroke-width="14" stroke-linecap="round"/>
      <path d="M114 92 Q132 96 136 108" fill="none" stroke="${c.body}" stroke-width="9" stroke-linecap="round"/>
      ${[0, 7, 14]
        .map((d) => `<path d="M${128 + d} 106 Q${150 + d} 118 ${146 + d} 142 Q${142 + d} 122 ${126 + d} 112 Z" fill="#fff3d6"/>`)
        .join('')}`,
  },

  carno: {
    name: 'Carnotaurus',
    diet: 'meat',
    size: 1.2,
    c: { body: '#b23a48', belly: '#f6cfd4', line: '#6e1f2a', accent: '#ffcc80' },
    draw: (c) => `
      <path d="M62 106 Q30 108 6 130 Q38 130 72 126 Z" fill="${c.body}"/>
      ${leg(66, 116, 22, 34, c.line)}
      <ellipse cx="92" cy="104" rx="40" ry="28" fill="${c.body}"/>
      ${[[70, 86], [86, 80], [102, 80], [118, 86]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c.accent}" stroke="none"/>`)
        .join('')}
      <ellipse cx="104" cy="112" rx="24" ry="16" fill="${c.belly}" stroke="none"/>
      ${leg(96, 118, 22, 32, c.body)}
      <ellipse cx="122" cy="82" rx="18" ry="24" fill="${c.body}"/>
      <rect x="110" y="40" width="70" height="42" rx="20" fill="${c.body}"/>
      <polygon points="124,46 112,22 136,42" fill="#fff3d6"/>
      <polygon points="146,44 152,20 160,44" fill="#fff3d6"/>
      <polygon class="fx" points="146,74 149,81 152,75" fill="#fff" stroke="none"/>
      <polygon class="fx" points="158,75 161,82 164,75" fill="#fff" stroke="none"/>
      ${smile('M134 72 Q154 78 176 70')}
      ${eye(142, 56, 7)}
      <circle class="fx" cx="174" cy="52" r="2.5" fill="${c.line}" stroke="none"/>
      ${blush(156, 64)}
      <path d="M124 102 q6 1 7 7" fill="none" stroke="${c.line}" stroke-width="6" stroke-linecap="round"/>`,
  },

  // The family cats, dino-fied: a cat head, ears and whiskers on a dino body
  // with back spikes and a long tail held up high, like in their photos.
  pipo: {
    name: 'Piposaurus',
    diet: 'meat',
    size: 1.0,
    meow: true,
    c: { body: '#44464f', belly: '#ffffff', line: '#1c1d22', accent: '#9aa0ab', eye: '#f2c230', whisker: '#e3e6ec', ear: '#f4a7b9' },
    draw: (c) => catDino(c, ''),
  },

  milo: {
    name: 'Milosaurus',
    diet: 'meat',
    size: 1.1,
    meow: true,
    c: { body: '#e9a35f', belly: '#fff6ea', line: '#a8622a', accent: '#c46a24', eye: '#bccf52', whisker: '#7a4a22', ear: '#f7b6a8' },
    draw: (c) => {
      // Ginger tabby stripes on the head, back and tail.
      const stripes = `
        <path d="M144 48 l2 9 M152 46 v10 M160 48 l-2 9" stroke="${c.accent}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M76 86 q4 10 0 18 M94 82 q4 10 0 20 M112 84 q4 10 0 18" stroke="${c.accent}" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M30 104 l10 -6 M22 88 l11 -2 M20 72 l11 2" stroke="${c.accent}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
      return catDino(c, stripes);
    },
  },
};

/** Shared body for the cat-dinos; `extra` is drawn over the body (markings). */
function catDino(c, extra) {
  const catEye = (x, y) =>
    `<g class="fx"><circle cx="${x}" cy="${y}" r="7.5" fill="${c.eye}" stroke="${c.line}" stroke-width="2"/>` +
    `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="5.5" fill="#1a1a1a" stroke="none"/>` +
    `<circle cx="${x + 2.5}" cy="${y - 3}" r="1.8" fill="#fff" stroke="none"/></g>`;
  const paw = (x) => `<ellipse cx="${x}" cy="148" rx="12" ry="6" fill="#fff"/>`;
  return `
    <path d="M62 112 Q22 112 16 66" fill="none" stroke="${c.line}" stroke-width="24" stroke-linecap="round"/>
    <path d="M62 112 Q22 112 16 66" fill="none" stroke="${c.body}" stroke-width="18" stroke-linecap="round"/>
    ${[[56, 91], [74, 82], [92, 80], [110, 82], [126, 89]]
      .map(([x, y]) => `<path d="M${x - 10} ${y + 8} L${x} ${y - 20} L${x + 10} ${y + 8} Z" fill="${c.accent}"/>`)
      .join('')}
    ${leg(64, 118, 20, 30, c.line)}${leg(112, 118, 20, 30, c.line)}
    ${paw(74)}${paw(122)}
    <ellipse cx="92" cy="108" rx="46" ry="28" fill="${c.body}"/>
    ${leg(50, 120, 22, 28, c.body)}${leg(100, 120, 22, 28, c.body)}
    ${paw(61)}${paw(111)}
    <path d="M124 62 L130 28 L148 46 Z" fill="${c.body}"/>
    <path d="M154 46 L176 30 L178 62 Z" fill="${c.body}"/>
    <path d="M130 55 L132 37 L142 48 Z" fill="${c.ear}" stroke="none"/>
    <path d="M159 48 L172 37 L173 56 Z" fill="${c.ear}" stroke="none"/>
    <ellipse cx="146" cy="108" rx="17" ry="12" fill="${c.belly}"/>
    <circle cx="150" cy="74" r="30" fill="${c.body}"/>
    ${extra}
    <ellipse cx="155" cy="90" rx="14" ry="9" fill="${c.belly}" stroke="none"/>
    ${catEye(140, 72)}${catEye(166, 72)}
    <path class="fx" d="M151 83 L159 83 L155 88 Z" fill="#f48fb1" stroke="none"/>
    <path class="fx" d="M149 91 q3 4 6 0 q3 4 6 0" fill="none" stroke="#3a2a1a" stroke-width="2.5" stroke-linecap="round"/>
    <path class="fx" d="M144 88 L118 84 M144 92 L120 96 M166 88 L194 84 M166 92 L192 96" stroke="${c.whisker}" stroke-width="2" stroke-linecap="round"/>
    ${blush(134, 86)}${blush(174, 86)}`;
}

/** Public, read-only facts about each species (name, diet, roar size, colours). */
export const DINOS = Object.fromEntries(
  Object.entries(SPECIES).map(([id, s]) => [
    id,
    { id, name: s.name, diet: s.diet, size: s.size, meow: !!s.meow, line: s.c.line, body: s.c.body },
  ]),
);
export const DINO_IDS = Object.keys(SPECIES);

export function dinoSVG(id) {
  const s = SPECIES[id];
  return `<svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${s.name}">
    <g stroke="${s.c.line}" stroke-width="3" stroke-linejoin="round">${s.draw(s.c)}</g></svg>`;
}

// ---- Eggs ----

export const EGG_COLOURS = ['#fff6dc', '#e3f2fd', '#fce4ec', '#e8f5e9', '#f3e5f5', '#fff3e0'];
const EGG_PATH = 'M50 8 C80 8 92 60 92 78 C92 102 72 116 50 116 C28 116 8 102 8 78 C8 60 20 8 50 8 Z';
const CRACKS = [
  '',
  'M30 54 l8 -7 l7 8 l8 -8',
  'M18 56 l8 -8 l8 8 l8 -10 l8 10 l8 -8 l8 8 l8 -8 M50 48 l-3 -12 l6 -8',
];

/** An egg with 0, 1 or 2 cracks showing. */
export function eggSVG(stage = 0, colour = EGG_COLOURS[0]) {
  const crack = CRACKS[stage]
    ? `<path d="${CRACKS[stage]}" fill="none" stroke="#6d5a3a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`
    : '';
  return `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg">
    <path d="${EGG_PATH}" fill="${colour}" stroke="#c9b48a" stroke-width="4"/>
    <circle cx="34" cy="40" r="7" fill="#9ccc65" opacity=".7"/>
    <circle cx="64" cy="70" r="9" fill="#9ccc65" opacity=".7"/>
    <circle cx="40" cy="92" r="6" fill="#9ccc65" opacity=".7"/>
    ${crack}</svg>`;
}

/** The bottom half of a hatched egg, zig-zag edge on top. */
export function shellSVG(colour = EGG_COLOURS[0]) {
  return `<svg viewBox="0 0 100 62" xmlns="http://www.w3.org/2000/svg">
    <path d="M8 18 L20 6 L32 18 L44 6 L56 18 L68 6 L80 18 L92 6 C94 40 74 58 50 58 C26 58 6 40 8 18 Z"
      fill="${colour}" stroke="#c9b48a" stroke-width="4" stroke-linejoin="round"/></svg>`;
}

// ---- Food ----

export const leafSVG = () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="leaf">
  <path d="M18 82 Q18 22 86 14 Q80 80 18 82 Z" fill="#66bb6a" stroke="#2e7d32" stroke-width="4" stroke-linejoin="round"/>
  <path d="M20 80 Q48 52 78 22 M44 56 l-4 -16 M58 42 l12 2 M36 64 l14 4" stroke="#2e7d32" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

export const meatSVG = () => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="meat">
  <g transform="rotate(-35 50 50)">
    <rect x="12" y="44" width="34" height="12" rx="6" fill="#fff8e7" stroke="#bfa98a" stroke-width="3"/>
    <circle cx="12" cy="44" r="8" fill="#fff8e7" stroke="#bfa98a" stroke-width="3"/>
    <circle cx="12" cy="56" r="8" fill="#fff8e7" stroke="#bfa98a" stroke-width="3"/>
    <ellipse cx="64" cy="50" rx="28" ry="24" fill="#c0504d" stroke="#7b2e2c" stroke-width="4"/>
    <ellipse cx="70" cy="44" rx="10" ry="6" fill="#e57373" stroke="none"/>
  </g></svg>`;

export const FOOD_SVG = { plants: leafSVG, meat: meatSVG };

// ---- A three-toed footprint (card backs, Mystery Dino footsteps) ----

export const footprintSVG = (fill = '#fff') => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <g fill="${fill}" opacity=".85">
    <ellipse cx="50" cy="66" rx="18" ry="16"/>
    <ellipse cx="28" cy="38" rx="7" ry="15" transform="rotate(-25 28 38)"/>
    <ellipse cx="50" cy="28" rx="7" ry="16"/>
    <ellipse cx="72" cy="38" rx="7" ry="15" transform="rotate(25 72 38)"/>
  </g></svg>`;

// ---- Mystery Dino: the bush something hides in, and a paint splash ----

export const bushSVG = () => `<svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">
  <g stroke="#2e7d32" stroke-width="3">
    <circle cx="58" cy="98" r="44" fill="#66bb6a"/>
    <circle cx="142" cy="98" r="44" fill="#66bb6a"/>
    <circle cx="100" cy="66" r="50" fill="#81c784"/>
    <rect x="18" y="100" width="164" height="52" rx="26" fill="#66bb6a"/>
  </g>
  <g fill="#a5d6a7"><circle cx="78" cy="46" r="6"/><circle cx="130" cy="58" r="5"/><circle cx="46" cy="96" r="5"/><circle cx="154" cy="104" r="6"/></g>
  <g class="bush-eyes">
    <ellipse cx="86" cy="92" rx="10" ry="12" fill="#fff"/><circle cx="88" cy="95" r="5.5" fill="#222"/>
    <ellipse cx="116" cy="92" rx="10" ry="12" fill="#fff"/><circle cx="118" cy="95" r="5.5" fill="#222"/>
  </g></svg>`;

export const splashSVG = (fill) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M50 8 C62 8 64 24 74 22 C88 20 92 36 84 46 C96 56 90 74 76 72 C74 88 58 94 50 84
    C40 96 22 88 26 74 C10 76 6 58 18 50 C8 40 14 22 28 26 C30 12 42 8 50 8 Z"
    fill="${fill}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>
  <circle cx="90" cy="20" r="5" fill="${fill}"/><circle cx="10" cy="88" r="4" fill="${fill}"/></svg>`;
