# Content template for `structures.json`

Copy this object into `src/data/structures.json` and fill it in. All prose must
be **written in your own words** — cite textbooks only as references, never
quote them.

```jsonc
{
  "id": "unique-kebab-case-id",            // used as filename for real meshes (<id>.glb)
  "name": "Human-readable name",
  "synonyms": ["alias", "eponym"],
  "latin": "Nomina anatomica term",
  "category": "one of: lobes | gyri | brodmann | deep | brainstem-cerebellum | ventricles | tracts | vessels | cranial-nerves",
  "color": "#hex",                          // mesh + UI accent colour
  "tagline": "One line shown in the tree/tooltip.",

  "function": {
    "summary": "2–3 sentences a medical student can grasp immediately.",
    "detailed": "One solid paragraph: subdivisions, specialisations, notable physiology."
  },

  "location": {
    "description": "Where it is, using surface landmarks and boundaries.",
    "neighbours": ["adjacent structures (strings; use other structure ids where they exist)"]
  },

  "connections": {
    "inputs":  ["main afferents / sources"],
    "outputs": ["main efferents / targets"],
    "pathways": ["named tracts and loops it participates in"]
  },

  "bloodSupply": "Arteries/territories (and venous drainage when relevant).",
  "innervation": "Optional — mostly for muscles, organs, cranial nerves.",

  "clinical": [
    { "title": "Named syndrome or lesion effect",
      "description": "What the patient looks like and why, in your own words." }
  ],

  "surgicalNotes": "Landmarks, safe-entry zones, arteries/veins at risk, mapping. Education only.",

  "related": ["other-structure-id", "or free-text labels for future structures"],

  "references": [
    "Kandel et al., Principles of Neural Science, 6th ed. (relevant chapter)",
    "Snell, Clinical Neuroanatomy, 8th ed.",
    "Duus, Topical Diagnosis in Neurology",
    "Rhoton, Cranial Anatomy and Surgical Approaches",
    "Purves et al., Neuroscience, 6th ed."
  ],

  "keywords": ["symptoms", "eponyms", "imaging findings"],   // feeds phase-3 search

  "placeholder": {
    "parts": [
      {
        "shape": "sphere | box | capsule | cylinder",
        "position": [x, y, z],                // +X right, +Y superior, +Z anterior
        "size": [a, b, c],                    // sphere: radii [x,y,z] · box: full size · capsule: [radius, length] · cylinder: [radiusTop, radiusBottom, length]
        "rotation": [degX, degY, degZ]        // optional, degrees
      }
    ]
  }
}
```

## Guidelines

- **Original wording.** Write as if explaining to a colleague; no copied sentences.
- **Clinical first, jargon second.** Each clinical note should say what you'd see
  at the bedside and why that localises to the structure.
- **Related chips** are clickable only if the id exists; otherwise the UI marks
  them "coming later" — so linking forward to planned structures is fine.
- **Placeholder geometry** should roughly match real brain position/scale so the
  scene stays coherent as real meshes arrive. Two parts (e.g. left+right) are
  encouraged for paired structures.
- Target length per entry: tagline ≤ 15 words, summary 2–3 sentences, detailed
  one paragraph, 2–4 clinical notes, 1 short surgical paragraph.
