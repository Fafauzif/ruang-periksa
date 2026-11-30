const vertex = `<path d="M0-49C29-49 42-29 43 0S28 49 0 50-45 31-43 1-28-49 0-49Z" fill="#cf927d" stroke="#805c4f" stroke-width="2"/>
  <path d="M0-34v66M0-34l-13-9M0-34l13-9M0 22l-10 9m10-9 10 9M0 40l-10-9m10 9 10-9" fill="none" stroke="#724e3d" stroke-width="2.2"/>
  <path d="m0-25-9-11H9Z" fill="#b37931"/><path d="m0 20 9 10L0 41l-9-11Z" fill="#f8e7b8"/><circle cy="-47" r="4.8" fill="#9e6429"/>`;

const fetus = `<ellipse cx="0" cy="28" rx="20" ry="23" fill="#c88970" stroke="#8b6555" stroke-width="2"/>
  <path d="M-20 23q-10-5-9-22L-23-22Q-12-36 4-30L19-24Q36-11 24 4l-8 12q-10 7-16-4" fill="#ce997f" stroke="#8b6555" stroke-width="2"/>
  <path d="M12-13q4 8 9 9l-8 8m-2-25 6 3" fill="none" stroke="#8b6555" stroke-linecap="round" stroke-width="2"/>`;

export function labourPlate(view, state, L) {
  const movement = state.movement;
  const position = state.position;
  const showBones = state.landmarks;
  const axis = `<path d="M85 75Q57 112 76 160Q97 210 185 202Q264 197 285 151Q307 101 274 75Q249 54 213 58Q184 70 180 75Q158 53 131 56Q104 58 85 75Z" fill="#e6c89a" stroke="#ad8159" stroke-width="3"/>
    <path d="M112 88Q88 111 108 147Q130 177 181 177Q232 177 252 147Q270 113 245 86Q215 69 180 98Q145 71 112 88Z" fill="#f7ead1" stroke="#9c7654" stroke-width="2"/>
    <path d="M164 174l33-1-4 13-24 1Z" fill="#a57d55"/><path d="M156 61q24 1 24 18 2-14 24-17l-10-9-29 1Z" fill="#a57d55"/>`;
  const landmarkL = showBones ? `<g class="lab-plate-label">
    <text x="180" y="22" text-anchor="middle">${L('Anterior · Simfisis pubis','Anterior · Pubic symphysis')}</text>
    <text x="180" y="244" text-anchor="middle">${L('Posterior · Sakrum','Posterior · Sacrum')}</text>
    <text x="13" y="123">${L('Kanan ibu','Maternal R')}</text>
    <text x="348" y="123" text-anchor="end">${L('Kiri ibu','Maternal L')}</text>
  </g>` : '';
  const planeLine = state.plane === 'inlet' ? '<ellipse cx="180" cy="125" rx="79" ry="53" class="lab-plane-line"/>' : '';
  const vertexView = `<g transform="translate(180 128) rotate(${-(position?.angle || 0)}) scale(.88)">${vertex}</g>`;
  const useInlet = !movement && (view === 'inlet' || (view === 'front' && position?.type === 'vertex'));
  if (useInlet && position?.type === 'vertex') {
    return `<svg viewBox="0 0 360 260" role="img" aria-label="${L('Skema pintu atas panggul dan orientasi kepala janin','Diagram of the pelvic inlet and fetal head orientation')}">${axis}${planeLine}${landmarkL}${vertexView}</svg>`;
  }
  const sagittal = `<path d="M97 51Q71 77 98 116Q142 166 181 176Q224 186 254 160L244 145Q222 158 190 151Q140 131 117 96L123 58Z" fill="#e9cda3" stroke="#ae865e" stroke-width="2.5"/>
    <path d="M251 57q29 5 22 27l-10 43-17 3q-2-18 4-26l4-19-13-13Z" fill="#dcb88b" stroke="#ae865e" stroke-width="2.5"/>`;
  const sagittalPlane = ({inlet: [103, 75, 255, 78], midpelvis: [128, 118, 252, 116], outlet: [169, 153, 250, 138]})[state.plane];
  const sagittalLine = sagittalPlane ? `<path d="M${sagittalPlane[0]} ${sagittalPlane[1]}L${sagittalPlane[2]} ${sagittalPlane[3]}" class="lab-plane-line"/>` : '';
  const labels = showBones ? `<g class="lab-plate-label"><text x="61" y="32">${L('Sakrum','Sacrum')}</text><text x="316" y="41" text-anchor="end">${L('Simfisis pubis','Pubic symphysis')}</text><path d="m83 38 16 12m195-5-30 12" stroke="#75644c" fill="none"/></g>` : '';
  if (movement) {
    const x = 185 + movement.z * 55;
    const y = 76 - movement.y * 71;
    const turn = -movement.bend * 68;
    const bodyAngle = movement.tilt * -60;
    return `<svg viewBox="0 0 360 260" role="img" aria-label="${L('Skema panggul tampak samping dan gerak janin','Side view schematic of fetal movement in the pelvis')}">
      ${sagittal}${sagittalLine}${labels}
      <path d="M181 47v31Q178 140 218 175l27 29" fill="none" stroke="#58877c" stroke-width="2" stroke-dasharray="5 4"/>
      <g transform="translate(${x} ${y}) rotate(${bodyAngle})"><ellipse cx="-8" cy="-36" rx="24" ry="31" fill="#ce997f" stroke="#8b6555" stroke-width="2"/>
      <path d="M-18-57q-20 14-12 29l15 9m13-39q20 6 15 30l-11 7" fill="none" stroke="#936252" stroke-width="6" stroke-linecap="round"/>
      <g transform="rotate(${turn})"><ellipse rx="22" ry="21" fill="#c7866a" stroke="#8b6555" stroke-width="2"/><path d="M17 5l7 3-4 5m-5-17 3 2" fill="none" stroke="#8b6555" stroke-width="2" stroke-linecap="round"/><circle cx="-20" cy="3" r="4" fill="#b37931"/></g></g>
    </svg>`;
  }
  const typeRotation = position?.type === 'vertex' ? 180 : position?.type === 'transverse' ? -90 : 0;
  const feet = position?.id === 'frank' ? `<path d="M-10 47q-23-9-20-28l5-33M-1 48q-19-12-15-29l8-32" stroke="#a66855" fill="none" stroke-width="8" stroke-linecap="round"/>` : `<path d="M-11 47q-22-7-19-19l14 4m15 16q-20-3-18-16l12 5" stroke="#a66855" fill="none" stroke-width="7" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 360 260" role="img" aria-label="${L('Skema letak dan presentasi janin, tampak samping','Fetal lie and presentation, side-view schematic')}">
    ${sagittal}${sagittalLine}${labels}<path d="M172 29v146" stroke="#60857c" stroke-width="2" stroke-dasharray="5 4"/><g transform="translate(177 83) rotate(${typeRotation}) scale(1.18)">${fetus}${feet}</g>
  </svg>`;
}

const uterusPaths = `
  <path data-structure="broad" d="M145 66Q104 49 66 86L38 165Q108 189 157 143Zm70 0Q256 49 294 86l28 79q-70 24-119-22Z" fill="#cad0ae" stroke="#87967b"/>
  <path data-structure="uterosacral" d="M164 154q-19 7-43 31m75-31q19 7 43 31" fill="none" stroke="#7b8b83" stroke-width="8" stroke-linecap="round"/>
  <path data-structure="douglas" d="M164 146q16-12 32 0l-1 35q-14 14-30 0Z" fill="#a3bdd1" stroke="#6e879c"/>
  <path data-structure="cardinal" d="M162 150q-42 4-70 13m106-13q42 4 70 13" stroke="#ad937e" fill="none" stroke-width="10" stroke-linecap="round"/>
  <path data-structure="fundus" d="M130 68q3-35 50-36 47 1 50 36-21 10-50 10-29 0-50-10Z" fill="#c77f73" stroke="#8c5d54"/>
  <path data-structure="body" d="M130 68q50 17 100 0-5 36-35 63h-30q-30-27-35-63Z" fill="#d48f80" stroke="#8c5d54"/>
  <path data-structure="isthmus" d="M165 131h30l-2 12h-26Z" fill="#c27a70" stroke="#8c5d54"/>
  <path data-structure="cervix" d="M167 143h26q9 28-13 32-22-4-13-32Z" fill="#b87468" stroke="#8c5d54"/>
  <path data-structure="tubal-isthmus" d="M134 67q-14-15-29-13m121 13q14-15 29-13" fill="none" stroke="#a8675b" stroke-width="7" stroke-linecap="round"/>
  <path data-structure="ampulla" d="M105 54q-35-10-58 20m208-20q35-10 58 20" fill="none" stroke="#b27460" stroke-width="11" stroke-linecap="round"/>
  <path data-structure="fimbriae" d="M50 68 38 86l8 12m5-25-3 17 9 9m-7-26 5 13 9 7m246-25 12 18-8 12m-5-25 3 17-9 9m7-26-5 13-9 7" fill="none" stroke="#a86657" stroke-width="3" stroke-linecap="round"/>
  <path data-structure="ovarian-ligament" d="M144 88q-23 11-49 15m121-15q23 11 49 15" fill="none" stroke="#888657" stroke-width="6" stroke-linecap="round"/>
  <g data-structure="ovaries" fill="#ddb47e" stroke="#967553"><ellipse cx="77" cy="107" rx="25" ry="14" transform="rotate(-14 77 107)"/><ellipse cx="283" cy="107" rx="25" ry="14" transform="rotate(14 283 107)"/></g>
  <path data-structure="round" d="M139 76q-33 12-75 69m157-69q33 12 75 69" fill="none" stroke="#a88e58" stroke-width="4" stroke-linecap="round"/>
  <path data-structure="ureter" d="M89 180q40-6 71-24m111 24q-40-6-71-24" fill="none" stroke="#528880" stroke-width="3.5" stroke-linecap="round"/>
  <path data-structure="uterine-artery" d="M97 156q17-13 61-10-5-30-15-46m120 56q-17-13-61-10 5-30 15-46" fill="none" stroke="#a54943" stroke-width="3.5" stroke-linecap="round"/>
  <path data-structure="ovarian-artery" d="M35 48q-11 40 24 52m266-52q11 40-24 52" fill="none" stroke="#a54943" stroke-width="3.5" stroke-linecap="round"/>`;

const sagittalUterus = `
  <path data-structure="bladder" d="M91 142q-11-27 0-38 20-20 48 8 14 18-4 41-31 10-44-11Z" fill="#c7c8b6" stroke="#878f7a"/>
  <path data-structure="rectum" d="M243 60q14 20 13 44t-9 77l-20 18q-4-21 2-40 16-44-5-88Z" fill="#b7aa95" stroke="#867460"/>
  <path data-structure="fundus" d="M137 69Q119 53 129 36 142 20 163 31l23 28Z" fill="#c77f73" stroke="#8c5d54"/>
  <path data-structure="body" d="m137 69 49-10q17 21 12 52l-26 11q-15-32-35-53Z" fill="#d48f80" stroke="#8c5d54"/>
  <path data-structure="isthmus" d="m172 122 26-11 3 13-26 9Z" fill="#c27a70" stroke="#8c5d54"/>
  <path data-structure="cervix" d="m175 133 26-9q12 27-7 35-16 4-19-26Z" fill="#b87468" stroke="#8c5d54"/>
  <path data-structure="douglas" d="M202 103q10-5 24-4 7 15-8 41-9-10-16-37Z" fill="#a3bdd1" stroke="#6e879c"/>
  <path data-structure="uterosacral" d="m200 142 8-1 18-16" fill="none" stroke="#7b8b83" stroke-width="7" stroke-linecap="round"/>`;

export const sideStructures = new Set(['fundus', 'body', 'isthmus', 'cervix', 'douglas', 'uterosacral', 'bladder', 'rectum']);

const uterusCutaway = `
  <path d="M152 26q36 4 51 39t-8 67l3 40q-14 20-29 0l-4-40q-12-28-43-53-10-20 2-38t28-15Z" fill="#dca789" stroke="#9c6454" stroke-width="2"/>
  <path data-structure="myometrium" d="M147 33q32 3 47 36t-6 65l3 32q-7 10-15 2l-4-37q-15-32-41-49-13-18-1-37t17-12Z" fill="#c17c6e" stroke="#9a5f55" stroke-width="2"/>
  <path data-structure="endometrium" d="M138 59q16-9 31 7 16 14 15 32l-8 29q-6-27-24-42-14-12-14-26Z" fill="#f0b899" stroke="#aa6759" stroke-width="2"/>
  <path d="M145 62q28 6 32 32l-3 26q-5-20-16-34-9-10-13-24Z" fill="#623a37"/>
  <path data-structure="endocervical-canal" d="M175 123q5 10 7 21l1 30" fill="none" stroke="#763f3e" stroke-width="6" stroke-linecap="round"/>
  <ellipse data-structure="internal-os" cx="175" cy="123" rx="4.5" ry="3.2" fill="#7c5148" stroke="#573635"/>
  <ellipse data-structure="external-os" cx="183" cy="174" rx="4.5" ry="3.2" fill="#7c5148" stroke="#573635"/>`;

export function uterusPlate(view, L) {
  const cutaway = view === 'cutaway';
  const sagittal = view === 'side';
  const label = L('Skema anatomi uterus dan struktur sekitarnya', 'Schematic of the uterus and surrounding structures');
  const description = sagittal ? `<g class="lab-plate-label"><text x="105" y="174" text-anchor="middle">${L('Kandung kemih','Bladder')}</text><text x="266" y="87">${L('Rektum','Rectum')}</text><text x="62" y="45">${L('Anterior','Anterior')}</text><text x="316" y="45" text-anchor="end">${L('Posterior','Posterior')}</text></g>` : '';
  return `<svg class="anatomy-plate" viewBox="0 0 360 215" role="img" aria-label="${label}">${cutaway ? uterusCutaway : sagittal ? sagittalUterus : uterusPaths}${description}</svg>`;
}
