import { caseInfo, dialogue, groups, references } from './cranial.js';
import { groupEnglish, cranialEnglish } from './cranial-en.js';
import { extraCases } from './extra-cases.js';
import { cranialAdditions, cranialSources, neuroCases } from './neuro-cases.js';
import { obgynCases } from './obgyn-cases.js';

const english = [
  ['Why are you here today?', 'I was asked to come for a routine check. I don’t have any particular complaints.'],
  ['Any change in your vision?', 'I don’t normally wear glasses. My vision is the same as usual, and I don’t see double.'],
  ['Any changes in hearing or balance?', 'My hearing is as usual. I haven’t felt any spinning or loss of balance.'],
  ['Has your sense of smell or taste changed?', 'Food still smells and tastes the same.'],
  ['Any facial pain or numbness?', 'I haven’t had any facial pain or numbness.'],
  ['Have you had trouble swallowing?', 'No, eating, drinking and speaking are the same as usual.'],
  ['Do you take any medicine?', 'I don’t take regular medicine. I don’t know of any drug allergies.'],
];
const intents = ['chief_complaint','vision','hearing','smell','pain','swallow','medication'];
const cranial = {
  ...caseInfo, id:'cranial', kind:'exam', track:'neuro', roomEn:'Neurology clinic',
  simulation:{hearing:'normal', rapd:null}, title:'Saraf kranialis', titleEn:'Cranial nerves', room:'Poli Saraf',
  name:'Rani Prasetya', age:38,
  complaint:'Pemeriksaan saraf rutin, tanpa keluhan khusus.',
  complaintEn:'Routine cranial nerve examination, with no specific complaint.',
  openingEn:'Good morning, Doctor. I was asked to come for an examination. Should I sit here?',
  briefEn:'Perform a cranial nerve examination. Include preparation, examination and closure.',
  groups: groups.map(group => ({
    ...group, titleEn:groupEnglish[group.id],
    actions: [...group.actions.map(row => ({...row,...cranialEnglish[row.id]})), ...(cranialAdditions[group.id] || [])],
  })),
  references: [...references, ...cranialSources],
  topics:{
    ...Object.fromEntries(dialogue.map((line, i) => [intents[i], {id:[line.response], en:[english[i][1]], keywords:line.keywords}])),
    identity:{id:['Nama saya Rani Prasetya, umur 38 tahun.'],en:['My name is Rani Prasetya. I’m 38.']},
    consent:{id:['Setelah dijelaskan, saya bersedia diperiksa, Dok.'],en:['Yes, now that you’ve explained it, I’m happy to proceed.']},
  },
  suggestions:[
    {intent:'identity',id:'Boleh sebutkan nama dan usia Ibu?',en:'Could you tell me your name and age?'},
    ...dialogue.map((line, i) => ({intent:intents[i],id:line.label,en:english[i][0],coach:i > 0})),
    {intent:'consent',id:'Bolehkah saya memeriksa Ibu?',en:'May I examine you?'},
  ],
};

export const cases = [
  {...extraCases[0], track:'neuro', roomEn:'Neurology clinic'}, cranial,
  ...extraCases.slice(1).map(entry => ({...entry, track:'procedures', roomEn:'Clinical skills lab'})),
  ...neuroCases, ...obgynCases,
];
export const caseById = new Map(cases.map(entry => [entry.id,entry]));
