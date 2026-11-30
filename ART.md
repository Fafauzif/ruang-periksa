# Art and interaction

Ruang Periksa uses a warm teaching-hospital setting. Teal marks persistent navigation. Warm brass marks the main action. Paper surfaces hold text, questions and the debrief. The room and actor remain visible as the exam tray opens.

| Asset family | Use | Origin and preparation |
| --- | --- | --- |
| `public/art/nurses-station.webp` | Illustrated Nurses' Desk with navigation and the Patient Files entry | Original GPT Image environment, exported as WebP. |
| `public/art/exam-room.webp`, `public/art/mira-*.webp` | Motor station room and reusable patient poses | Original GPT Image environment and matching transparent sprite sheet. Cells cropped and exported as WebP. |
| `public/art/skills-lab.webp`, `public/art/kit-*.webp` | Simulation lab and contextual teaching props | Original GPT Image art. Transparent props cropped from an original sheet. Rendered props indicate station context and are illustrative. |
| `public/art/{dimas,dewi,bayu,sari,nisa,lila}.webp` and `nisa-*.webp` | Six reusable portraits and the IUD pause and reassurance poses | Original GPT Image watercolor illustrations, isolated and cleaned as transparent WebP sprites. |
| `public/art/room.webp` and original cranial close-ups | Cranial nerve patient and examination scenes | Original GPT Image scenes from the preceding project build. |
| UI components, icons, text | Interaction, exam observations and grading | Live HTML/CSS and Lucide icons. Self-hosted Fraunces for headings, Plus Jakarta Sans for controls and dialogue, and IBM Plex Mono for timing and scores. |

The patient art is fictional. Examination plates illustrate manoeuvres while preserving the active patient and their recorded observations. Supplied reference screenshots informed lighting, composition and tone and are not included in the package.

## Version 4 illustrations

The new art follows the same watercolor palette as the Nurses' Station. Golden light, teal accents and warm paper tie the rooms together. The patient sprites share a waist-up frame and a fixed seat height so expressions can change without shifting their position on screen.

| Asset family in `public/art/` | Content and use |
| --- | --- |
| `room-neuro-clinic.webp`, `room-antenatal.webp`, `room-eye-ent.webp`, `room-consultation.webp` | Four GPT Image environments for neurological, antenatal, eye and balance, and history-taking stations. The 16:9 WebPs leave room for the patient and exam tray. |
| `{hendra,maya,nadia,tari,bima,clara}-{neutral,speak,cue,reassured}.webp` | Transparent GPT Image patient sprites for six fictional patients. Each set includes an attentive, speaking, exam-cue, and reassured pose. |
| `plate-fundus-{normal,papilloedema}.webp`, `plate-pupils-{normal,rapd}.webp` | GPT Image comparisons for optic-disc appearance and pupil response. The pupil simulator supplies the timing and shows light stimulation and both pupil responses. |
| `plate-gait-romberg.webp`, `plate-dix-hallpike-steps.webp` | GPT Image plates showing guarded standing and supported positioning. The station guides the sequence and observations. |
| `plate-leopold-grips.webp`, `plate-fetal-positions.webp`, `plate-breast-quadrants.webp`, `plate-uterus-anatomy.webp` | GPT Image clinical illustrations of fundal palpation, a cephalic fetal teaching model, a clothed breast palpation model and frontal uterine anatomy. The interactive controls supply orientation, ordered steps and structure labels. |
| `plate-speculum-view.webp` | Authored schematic of a cervix and external os seen between the open blades of a speculum. |
| `equipment-{tuning-fork,tendon-hammer,snellen-card,ishihara-card,ophthalmoscope,speculum,cytobrush,hvs-swab,ecs-swab,pinard,doppler,tape}.webp` | Twelve transparent GPT Image props for the workbenches. Chart and instrument markings are illustrative. |

The WebPs are local to the app. Rooms are 1440 × 810 and patient sprites are 768 × 512. Equipment fits a common 384 × 384 canvas. Clinical findings, answers and actions come from the station's case data. The 3D labs use the same paper, rose, brass and teal palette. Their labelled 2D views retain the activities when 3D rendering is unavailable.

Clinical visual references include [Stanford Medicine 25's fundoscopic exam](https://med.stanford.edu/stanfordmedicine25/the25/fundoscopic.html), the [American Academy of Ophthalmology primer on RAPD](https://eyewiki.aao.org/Relative_Afferent_Pupillary_Defect), the [AAO–HNSF BPPV guideline](https://journals.sagepub.com/doi/full/10.1177/0194599816689667), [Leopold Maneuvers in the NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK560814/), and [NHS cervical sample taker training](https://www.gov.uk/government/publications/nhs-cervical-screening-cervical-sample-taker-training/topics-7-and-8-anatomy-physiology-and-taking-cervical-samples).
