# Art and interaction

Espresso frames the Ruang Periksa teaching hospital. Slate identifies selected controls, brass highlights the primary action, and linen carries the patient dialogue and clinical notes. The room and patient remain visible as the exam tray opens.

| Asset family | Use | Origin and preparation |
| --- | --- | --- |
| `public/art/nurses-station.webp` | Full-screen Nurses' Desk with seven playable objects | Original GPT Image environment, revised with GPT Image in v4.1 and exported as WebP. |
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

## Version 4.1 desk and study cards

The 1672 × 941 desk painting keeps the original teal wall, sunlit corridor, frosted door and brass lamp. GPT Image redrew the desk arrangement with a porcelain pelvis, tied flash cards, manila file, green logbook, brass bell and folded note. Each clickable silhouette clips the same WebP against the full scene. The folder and logbook reveal paper before opening their respective views. The mobile desk index gives all seven objects dedicated touch targets.

| GPT Image covers in `public/art/` | Content |
| --- | --- |
| `thumb-{cranial-pupils,motor-sensory,hearing-balance,labour,obgyn-safety}.webp` | Five flash-drill covers showing an ophthalmic close-up, tendon hammer, tuning fork and ear cast, fetal teaching model, and antenatal equipment. |
| `thumb-circuit-{neuro,obgyn,mixed}.webp` | Three circuit covers showing a neurology bay, antenatal room and teaching-hospital reception. |
| `thumb-lab-{labour,uterus}.webp` | Two illustrated atlas covers for the fetal position and uterine anatomy labs. |

## Version 4.2 procedure workbench

Kak Bidan is an original fictional midwife for Ruang Periksa. Her teal embroidered scrub jacket and expressions were painted with GPT Image using the existing Ruang Periksa portraits to reference the watercolor palette and paper grain. The poses share a transparent 400 × 400 canvas.

| GPT Image assets in `public/art/` | Use |
| --- | --- |
| `mentor-{guide,cheer,caution,celebrate}.webp` | A pointing guide, encouraging smile, open-hand pause cue, and celebration for the procedure scorecard. |
| `proc-stage-{arm,iud,apn}.webp` | Three 1120 × 700 watercolor tabletops showing an upper-arm training model, a sagittal uterus trainer, and a newborn manikin on a drying mat beside an idle scale and cord clamp. |
| `proc-tool-{marker,antiseptic-swab,syringe,implant-applicator,adhesive-strip,sterile-gauze,kit,instructions}.webp` | Transparent props for the implant workbench and shared preparation tray. |
| `proc-tool-{speculum,tenaculum,uterine-sound,iud-inserter,scissors}.webp` | Transparent gynaecology instruments. The sound and inserter have upright tips, while the scissors face left to line up with the thread guide. |
| `proc-tool-{warm-towel,suction-bulb,cord-clamp,baby-blanket,maternal-kit,newborn-kit}.webp` | Transparent props for equipment sorting and newborn care. |

The sprites use a common 320 × 320 canvas. The stage images fill a 960 × 600 SVG coordinate space. The application draws measurement labels, targets and instrument guides over the painted trainers. Reference materials for those landmarks and activities include [Nexplanon prescribing information](https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=487f8a62-e142-457c-97cc-2e398fde7594&type=display), [Paragard prescribing information](https://dailymed.nlm.nih.gov/dailymed/downloadpdffile.cfm?setId=3c420b53-c95e-46af-aebd-73741be58391), and [WHO Essential Newborn Care](https://www.who.int/teams/maternal-newborn-child-adolescent-health-and-ageing/newborn-health/essential-newborn-care).

## Version 4.3 hands-on workbench

The Espresso & Linen palette updates the procedure controls and shifts the large painted wall behind the Nurses' Desk title toward warm espresso. A separate grade mutes the cool drapes in the procedure boards. The original painted desk objects and clinical alignment guides use the same coordinates.

| GPT Image assets in `public/art/` | Use |
| --- | --- |
| `proc-tool-hand-palpate.webp` | Transparent two-finger examination glove on a 320 × 320 canvas for palpation gestures. |
| `proc-tool-maternal-trainer.webp`, `proc-tool-newborn-wrap.webp` | Transparent draped maternal trainer and newborn teaching mannequin on 400 × 400 canvases for the warmth and transfer activities. |
| `proc-tool-skin-contact.webp` | Prone newborn teaching mannequin with its head turned and a blanket over its back for the final placement state. |

The placement pose follows the illustrated positioning in the [WHO Early Essential Newborn Care pocket guide](https://iris.who.int/bitstream/handle/10665/361145/9789290619659-eng.pdf?sequence=1).
