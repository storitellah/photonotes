// PhotoNotes — built-in writing prompt library (fully offline, no AI).

export const PROMPTS = {
  thoughts: [
    'What were you thinking when you took this photograph?',
    'What made you stop and make this image?',
    'What did you notice first?',
    'Why did this moment matter to you?',
    'What question stayed with you after taking this photograph?',
  ],
  feelings: [
    'How did this moment make you feel?',
    'Did your feelings change after looking at the photograph again?',
    'Was anything difficult, joyful, confusing, or surprising?',
    'What emotion do you hope the viewer feels?',
  ],
  observations: [
    'What was happening outside the frame?',
    'What details might another person overlook?',
    'What could you hear, smell, or feel?',
    'What changed during the time you were there?',
    'What did the photograph fail to capture?',
  ],
  memory: [
    'What does this image remind you of?',
    'What memory is connected to this place or person?',
    'What might you forget if you did not write it down?',
    'How might you remember this photograph in ten years?',
  ],
  quotes: [
    'What did the person in the photograph say?',
    'Which sentence stayed with you?',
    'What did someone say before or after the photograph?',
    'What would you ask this person now?',
    'Was there a conversation connected to this image?',
  ],
  reflection: [
    'Why did you choose this framing?',
    'Why did you photograph from this position?',
    'What would you change if you photographed the scene again?',
    'What did you learn from making this photograph?',
    'What responsibility did you feel while taking it?',
    'What relationship did you have with the person or place?',
  ],
  meaning: [
    'What does this photograph mean to you?',
    'What do you want people to understand?',
    'What assumptions might a viewer make?',
    'Is there more than one way to read this photograph?',
    'What should remain unresolved?',
  ],
};

// Map each note type to its most fitting prompt categories.
export const TYPE_PROMPTS = {
  reflection: ['reflection', 'meaning', 'thoughts'],
  thought: ['thoughts'],
  opinion: ['meaning', 'thoughts'],
  quote: ['quotes'],
  interview: ['quotes'],
  conversation: ['quotes'],
  memory: ['memory'],
  observation: ['observations'],
  question: ['thoughts', 'meaning'],
  fieldnote: ['observations', 'thoughts'],
  behind: ['reflection', 'observations'],
  felt: ['feelings'],
  saw: ['observations'],
  heard: ['observations'],
  next: ['observations', 'memory'],
  before: ['observations', 'memory'],
  free: ['thoughts', 'feelings', 'observations', 'memory', 'quotes', 'reflection', 'meaning'],
  custom: ['thoughts', 'feelings', 'observations', 'memory', 'quotes', 'reflection', 'meaning'],
};

export const ENCOURAGEMENT = [
  'Start with one honest sentence.',
  'There is no wrong way to remember.',
  'Write what the photograph cannot show.',
  'Small details can hold big stories.',
  'Your first thought is a good place to begin.',
  'You can return and add more later.',
  'What happened outside the frame?',
  'Let the photograph help you remember.',
];

export const MILESTONES = [
  { id: 'first-sentence', label: 'First sentence' },
  { id: 'words-50', label: '50 words' },
  { id: 'words-100', label: '100 words' },
  { id: 'reflection-saved', label: 'Reflection saved' },
  { id: 'quote-added', label: 'Quote added' },
  { id: 'observation-added', label: 'Observation added' },
];

export const ETHICS_REMINDERS = [
  'Confirm the words are accurate.',
  'Ask permission before publishing private information.',
  'Consider whether naming the speaker could put them at risk.',
  'Avoid including sensitive information without consent.',
  'Respect requests to remain anonymous.',
];

export function randomPrompt(typeId) {
  const cats = TYPE_PROMPTS[typeId] || TYPE_PROMPTS.free;
  const cat = cats[Math.floor(Math.random() * cats.length)];
  const list = PROMPTS[cat];
  return list[Math.floor(Math.random() * list.length)];
}

export function randomEncouragement() {
  return ENCOURAGEMENT[Math.floor(Math.random() * ENCOURAGEMENT.length)];
}

export function randomEthicsReminder() {
  return ETHICS_REMINDERS[Math.floor(Math.random() * ETHICS_REMINDERS.length)];
}
