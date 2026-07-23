// PhotoNotes — note types, layouts, page formats, font pairings and design templates.

export const NOTE_TYPES = [
  { id: 'reflection', label: 'Personal Reflection', placeholder: 'What does this photograph hold for you?' },
  { id: 'thought', label: 'Thought', placeholder: 'What crossed your mind in this moment?' },
  { id: 'opinion', label: 'Opinion', placeholder: 'What do you believe about what you saw?' },
  { id: 'quote', label: 'Quote', placeholder: 'Write the words exactly as they were spoken…', speaker: true },
  { id: 'interview', label: 'Interview Snippet', placeholder: 'What did they tell you?', speaker: true },
  { id: 'conversation', label: 'Conversation', placeholder: 'What was said, back and forth?', speaker: true },
  { id: 'memory', label: 'Memory', placeholder: 'What does this image bring back?' },
  { id: 'observation', label: 'Observation', placeholder: 'What did you notice that the camera may have missed?' },
  { id: 'question', label: 'Question', placeholder: 'What does this photograph not answer?' },
  { id: 'fieldnote', label: 'Field Note', placeholder: 'Place, time, conditions, context…' },
  { id: 'behind', label: 'Behind the Photograph', placeholder: 'What was happening around the making of this image?' },
  { id: 'felt', label: 'What I Felt', placeholder: 'Name the feelings, big or small…' },
  { id: 'saw', label: 'What I Saw', placeholder: 'Describe the scene in your own words…' },
  { id: 'heard', label: 'What I Heard', placeholder: 'Sounds, voices, silence…' },
  { id: 'next', label: 'What Happened Next', placeholder: 'After the shutter closed…' },
  { id: 'before', label: 'What Happened Before', placeholder: 'Before you raised the camera…' },
  { id: 'free', label: 'Free Writing', placeholder: 'Write anything. There is no wrong way to remember.' },
  { id: 'custom', label: 'Custom Type', placeholder: 'Your words, your category…' },
];

export const noteType = (id) => NOTE_TYPES.find((t) => t.id === id) || NOTE_TYPES[16];

// ---------------- Layouts ----------------
// frame / text describe the layout proportions used by both the live DOM
// editor and the canvas export renderer. kind: 'row' | 'column' | 'overlay'.
export const LAYOUTS = [
  { id: 'image-left', label: 'Image left, text right', kind: 'row', imageFrac: 0.55 },
  { id: 'image-right', label: 'Text left, image right', kind: 'row', imageFrac: 0.55, reverse: true },
  { id: 'image-top', label: 'Image above, text below', kind: 'column', imageFrac: 0.58 },
  { id: 'image-bottom', label: 'Text above, image below', kind: 'column', imageFrac: 0.58, reverse: true },
  { id: 'overlay', label: 'Full-bleed overlay', kind: 'overlay', card: false },
  { id: 'float-card', label: 'Floating text card', kind: 'overlay', card: true },
  { id: 'equal-columns', label: 'Equal columns', kind: 'row', imageFrac: 0.5 },
  { id: 'large-image', label: 'Large image, narrow text', kind: 'row', imageFrac: 0.68 },
  { id: 'small-image', label: 'Small image, dominant text', kind: 'row', imageFrac: 0.34 },
  { id: 'magazine', label: 'Magazine spread', kind: 'row', imageFrac: 0.5, magazine: true },
  { id: 'diary', label: 'Photo diary', kind: 'column', imageFrac: 0.52, polaroid: true },
  { id: 'gallery', label: 'Minimal gallery', kind: 'column', imageFrac: 0.66, minimal: true },
];

export const layoutById = (id) => LAYOUTS.find((l) => l.id === id) || LAYOUTS[0];

// ---------------- Page formats ----------------
export const PAGE_FORMATS = [
  { id: 'landscape', label: 'Landscape 3:2', w: 3000, h: 2000 },
  { id: 'portrait', label: 'Portrait 2:3', w: 2000, h: 3000 },
  { id: 'square', label: 'Square 1:1', w: 2400, h: 2400 },
  { id: 'a4-portrait', label: 'A4 portrait', w: 2480, h: 3508 },
  { id: 'a4-landscape', label: 'A4 landscape', w: 3508, h: 2480 },
  { id: 'a5-portrait', label: 'A5 portrait', w: 1748, h: 2480 },
  { id: 'social-45', label: 'Social 4:5', w: 2160, h: 2700 },
  { id: 'social-11', label: 'Social 1:1', w: 2160, h: 2160 },
  { id: 'story-916', label: 'Story 9:16', w: 1620, h: 2880 },
  { id: 'wide-169', label: 'Presentation 16:9', w: 3200, h: 1800 },
];

export const pageFormatById = (id) => PAGE_FORMATS.find((f) => f.id === id) || PAGE_FORMATS[0];

// ---------------- Font pairings ----------------
// Local-first: each stack tries locally installed Google fonts first,
// then falls back to bundled system fonts. Nothing is fetched.
export const FONT_PAIRS = [
  { id: 'lato-merriweather', label: 'Lato + Merriweather (documentary)',
    heading: '"Lato","Segoe UI",system-ui,sans-serif', body: '"Merriweather",Georgia,serif' },
  { id: 'lora-sourcesans', label: 'Lora + Source Sans (personal reflection)',
    heading: '"Source Sans Pro","Source Sans 3","Segoe UI",sans-serif', body: '"Lora",Georgia,serif' },
  { id: 'montserrat-cabin', label: 'Montserrat + Cabin (youth storytelling)',
    heading: '"Montserrat","Trebuchet MS",sans-serif', body: '"Cabin",Verdana,sans-serif' },
  { id: 'raleway-open', label: 'Raleway + Open Sans (editorial)',
    heading: '"Raleway","Century Gothic",sans-serif', body: '"Open Sans","Segoe UI",sans-serif' },
  { id: 'ubuntu-kreon', label: 'Ubuntu + Kreon (exhibition)',
    heading: '"Ubuntu","Segoe UI",sans-serif', body: '"Kreon","Rockwell",Georgia,serif' },
  { id: 'serif-classic', label: 'Classic serif (essay)',
    heading: 'Georgia,serif', body: 'Georgia,"Times New Roman",serif' },
  { id: 'mono-typewriter', label: 'Typewriter (field notes)',
    heading: '"Courier New",monospace', body: '"Courier New",monospace' },
];

export const fontPairById = (id) => FONT_PAIRS.find((f) => f.id === id) || FONT_PAIRS[0];

// ---------------- Design templates ----------------
// A template styles a page without touching its writing or photograph.
export const TEMPLATES = [
  { id: 'blank', label: 'Blank', bg: '#f6f1e7', text: '#1d1e2c', accent: '#c26d4c',
    font: 'lato-merriweather', layout: null, padding: 4, swatch: ['#f6f1e7', '#1d1e2c'] },
  { id: 'reflection-journal', label: 'Reflection Journal', bg: '#f4ede2', text: '#3a3226', accent: '#8a6d4f',
    font: 'lora-sourcesans', layout: 'image-left', padding: 6, swatch: ['#f4ede2', '#8a6d4f'] },
  { id: 'documentary', label: 'Documentary Notes', bg: '#181818', text: '#efece6', accent: '#d0a24f',
    font: 'lato-merriweather', layout: 'large-image', padding: 3, swatch: ['#181818', '#d0a24f'] },
  { id: 'photo-diary', label: 'Photo Diary', bg: '#fdf9f0', text: '#41403c', accent: '#c26d4c',
    font: 'mono-typewriter', layout: 'diary', padding: 7, swatch: ['#fdf9f0', '#c26d4c'] },
  { id: 'interview', label: 'Interview', bg: '#f2f4f8', text: '#1c2333', accent: '#37599e',
    font: 'raleway-open', layout: 'small-image', padding: 6, swatch: ['#f2f4f8', '#37599e'] },
  { id: 'quote', label: 'Quote', bg: '#20242e', text: '#f4f2ec', accent: '#dc9f5a',
    font: 'serif-classic', layout: 'float-card', padding: 5, swatch: ['#20242e', '#dc9f5a'] },
  { id: 'personal-essay', label: 'Personal Essay', bg: '#fbf8f3', text: '#2c2a33', accent: '#7c5d8e',
    font: 'lora-sourcesans', layout: 'small-image', padding: 8, swatch: ['#fbf8f3', '#7c5d8e'] },
  { id: 'field-notes', label: 'Field Notes', bg: '#eee9db', text: '#33372b', accent: '#5f7a4e',
    font: 'mono-typewriter', layout: 'image-top', padding: 5, swatch: ['#eee9db', '#5f7a4e'] },
  { id: 'memory', label: 'Memory', bg: '#efe6e4', text: '#4a3b3c', accent: '#a56767',
    font: 'lora-sourcesans', layout: 'image-right', padding: 7, swatch: ['#efe6e4', '#a56767'] },
  { id: 'youth-story', label: 'Youth Story', bg: '#fff7e8', text: '#28324e', accent: '#e2683c',
    font: 'montserrat-cabin', layout: 'image-top', padding: 5, swatch: ['#fff7e8', '#e2683c'] },
  { id: 'community', label: 'Community Story', bg: '#f1f6f2', text: '#243830', accent: '#2c7a4b',
    font: 'montserrat-cabin', layout: 'equal-columns', padding: 5, swatch: ['#f1f6f2', '#2c7a4b'] },
  { id: 'minimal', label: 'Minimal', bg: '#ffffff', text: '#222222', accent: '#888888',
    font: 'raleway-open', layout: 'gallery', padding: 8, swatch: ['#ffffff', '#888888'] },
  { id: 'editorial', label: 'Editorial', bg: '#f7f5f1', text: '#191919', accent: '#b03a2e',
    font: 'raleway-open', layout: 'magazine', padding: 4, swatch: ['#f7f5f1', '#b03a2e'] },
  { id: 'magazine', label: 'Magazine', bg: '#111318', text: '#f2f2f0', accent: '#e4c05c',
    font: 'montserrat-cabin', layout: 'magazine', padding: 0, swatch: ['#111318', '#e4c05c'] },
  { id: 'exhibition', label: 'Exhibition', bg: '#efefef', text: '#111111', accent: '#444444',
    font: 'ubuntu-kreon', layout: 'gallery', padding: 9, swatch: ['#efefef', '#444444'] },
  { id: 'scrapbook', label: 'Scrapbook', bg: '#f7ead6', text: '#54402e', accent: '#c26d4c',
    font: 'montserrat-cabin', layout: 'diary', padding: 6, swatch: ['#f7ead6', '#c26d4c'] },
  { id: 'liquid-glass', label: 'Liquid Glass', bg: '#dfe3f2', text: '#22233a', accent: '#4a4e9e',
    font: 'raleway-open', layout: 'float-card', padding: 4, swatch: ['#dfe3f2', '#4a4e9e'] },
  { id: 'black-white', label: 'Black and White', bg: '#000000', text: '#ffffff', accent: '#bbbbbb',
    font: 'lato-merriweather', layout: 'overlay', padding: 4, swatch: ['#000000', '#ffffff'] },
  { id: 'bold-type', label: 'Bold Typography', bg: '#f5e642', text: '#141414', accent: '#141414',
    font: 'montserrat-cabin', layout: 'small-image', padding: 5, bold: true, swatch: ['#f5e642', '#141414'] },
  { id: 'soft-editorial', label: 'Soft Editorial', bg: '#f6eff0', text: '#463c44', accent: '#b0808e',
    font: 'lora-sourcesans', layout: 'image-left', padding: 7, swatch: ['#f6eff0', '#b0808e'] },
  { id: 'contact-sheet', label: 'Contact Sheet Notes', bg: '#1c1c1c', text: '#e8e4da', accent: '#c94141',
    font: 'mono-typewriter', layout: 'image-left', padding: 3, swatch: ['#1c1c1c', '#c94141'] },
  { id: 'polaroid', label: 'Polaroid Journal', bg: '#fbfaf7', text: '#3c3a37', accent: '#6c7a89',
    font: 'mono-typewriter', layout: 'diary', padding: 8, swatch: ['#fbfaf7', '#6c7a89'] },
  { id: 'notebook', label: 'Notebook', bg: '#f9f6ec', text: '#2f3a56', accent: '#2f3a56',
    font: 'serif-classic', layout: 'image-top', padding: 6, ruled: true, swatch: ['#f9f6ec', '#2f3a56'] },
  { id: 'archive-card', label: 'Archive Card', bg: '#efe9dc', text: '#403a30', accent: '#7d6f58',
    font: 'mono-typewriter', layout: 'image-top', padding: 6, swatch: ['#efe9dc', '#7d6f58'] },
  { id: 'film-strip', label: 'Film Strip', bg: '#0d0d0d', text: '#f0ede6', accent: '#f0a63c',
    font: 'lato-merriweather', layout: 'image-top', padding: 3, swatch: ['#0d0d0d', '#f0a63c'] },
  { id: 'full-bleed', label: 'Full-Bleed Reflection', bg: '#101018', text: '#ffffff', accent: '#ffffff',
    font: 'lora-sourcesans', layout: 'overlay', padding: 0, swatch: ['#101018', '#8f94e8'] },
];

export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
