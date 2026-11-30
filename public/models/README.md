# Ruang Periksa anatomy atlas models

The labs use three locally bundled Meshopt-compressed GLBs. Coordinates follow the simulator convention of +X for the mother's left, +Y for superior, and +Z for anterior. Named nodes and marker transforms connect the meshes to the bilingual labels and quizzes.

| Model | Geometry |
| --- | --- |
| `maternal-pelvis.glb` | Visible Human Female cortical hip bones fused within each hemipelvis, then sculpted and simplified with the native Blender mesh tools. The atlas sacrum and coccyx retain their individual surface contours. A separate fibrocartilage surface bridges the pubic bones. Curves mark the obstetric planes. The pelvic ring includes the obturator foramina and ischial spine landmarks. |
| `fetus-term.glb` | Original contour-based fetal teaching sculpt. The head has shaped facial features and auricles. Its projected cranial sutures connect the anterior rhomboid and posterior triangular fontanelles. Curved sections with changing profiles shape the torso, flexed arms, and legs. Named pivots and separate flexed and extended leg groups let the lab demonstrate positioning. |
| `uterus-pelvis.glb` | Continuous uterine sculpt fitted to measured Visible Human Female sections, with atlas-derived tubes, ovaries, reproductive ligaments, uterine arteries, pelvic ureters, and bladder. The organ surface uses shared normals across selectable regions. A layered sagittal half-section exposes the uterine and cervical cavities with separate labelled tissue and os landmarks. The original contextual folds, rectal contour, and ovarian arterial segments supplement the atlas anatomy. |

Blender 4.3 creates the meshes and unwraps their UVs. The textured surfaces use 1024 × 1024 maps for albedo, micro-normal, roughness, and ambient shading. WebP texture maps and Meshopt-compressed geometry reduce transfer size. Vertex budgets are set before export for interactive use. The section and the fetal positioning overlay are intended for anatomy teaching.

## Geometry attribution

The scan-derived objects adapt the **HuBMAP Human Reference Atlas 3D Reference Object Library**, using the Visible Human Female data provided by the U.S. National Library of Medicine. Source geometry, version 1.2, is attributed to the HRA project and its original contributors under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adaptations combine or crop surfaces, apply updated materials, add labels, and create sectional and movement views. The fetal sculpt, texture maps, and scene-specific additions were authored for this project.

[HRA source and license](https://github.com/hubmapconsortium/ccf-3d-reference-object-library/tree/f1a3a63f110e27ff0736047d52d04dba5d3087f9) · [Visible Human Female pelvis](https://3d.nih.gov/entries/3DPX-020984) · [Visible Human Female uterus](https://3d.nih.gov/entries/3DPX-020996)

Clinical landmarks were reviewed against the [NCBI pelvic inlet overview](https://www.ncbi.nlm.nih.gov/books/NBK519068/), [Open RN labor and delivery atlas](https://www.ncbi.nlm.nih.gov/books/NBK615337/), [NCBI fontanelles overview](https://www.ncbi.nlm.nih.gov/books/NBK542197/), and [NCBI uterine anatomy and physiology](https://www.ncbi.nlm.nih.gov/books/NBK557575/).

## Rebuild

Run the following commands at the repository root with Blender 4.3 and Node.js installed. The reference assets are retrieved into a temporary folder, and the generated GLBs are written here. Add `--asset fetus-term` (or another GLB name without its extension) to rebuild only one file.

```sh
anatomy_sources=$(mktemp -d)
hra_source=https://raw.githubusercontent.com/hubmapconsortium/ccf-3d-reference-object-library/f1a3a63f110e27ff0736047d52d04dba5d3087f9/VH_Female/v1.2
for name in Pelvis Ovary_L Ovary_R Fallopian_Tube_L Fallopian_Tube_R Ligaments_Uterus_Ovaries Blood_Vasculature_Uterus Ureter_L Ureter_R Urinary_Bladder; do
  curl -fL "$hra_source/VH_F_$name.glb" -o "$anatomy_sources/VH_F_$name.glb"
done
npm install --prefix "$anatomy_sources" gltfpack@1.3.0
blender -b --factory-startup -t 3 --python-exit-code 1 --python tools/build-anatomy.py -- \
  --source-dir "$anatomy_sources" --gltfpack "$anatomy_sources/node_modules/.bin/gltfpack"
```
