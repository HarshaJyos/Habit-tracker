export interface JournalPrompt {
  id: string;
  text: string;
  category: string;
}

export const JOURNAL_PROMPTS: JournalPrompt[] = [
  // Trouble starting tasks
  {
    id: 'start-1',
    text: "What's one thing I kept avoiding today, and what would make it easier tomorrow?",
    category: 'Trouble starting tasks'
  },
  {
    id: 'start-2',
    text: "When did I feel most in flow today? What was different about that moment?",
    category: 'Trouble starting tasks'
  },
  {
    id: 'start-3',
    text: "What decision am I postponing that's quietly stressing me?",
    category: 'Trouble starting tasks'
  },
  // Forgetting what I planned
  {
    id: 'forget-1',
    text: "What planned item slipped my mind today? How can I anchor it visually tomorrow?",
    category: 'Forgetting what I planned'
  },
  {
    id: 'forget-2',
    text: "Write down three things that caught my attention today instead of my plan.",
    category: 'Forgetting what I planned'
  },
  // Ideas I never act on
  {
    id: 'ideas-1',
    text: "What is a exciting idea I had today? What is the absolute smallest first step I could take on it?",
    category: 'Ideas I never act on'
  },
  {
    id: 'ideas-2',
    text: "If I could only work on one passion project this week, what would it be?",
    category: 'Ideas I never act on'
  },
  // Routines I can't maintain
  {
    id: 'routines-1',
    text: "Which part of my routine felt like wading through quicksand today? Why?",
    category: 'Routines I can’t maintain'
  },
  {
    id: 'routines-2',
    text: "What is one sensory trigger (music, lighting, drink) I can add to make my morning routine easier?",
    category: 'Routines I can’t maintain'
  },
  // Everything feels urgent
  {
    id: 'urgent-1',
    text: "What feels highly urgent right now but actually isn't critical? Let's dump the anxiety.",
    category: 'Everything feels urgent'
  },
  {
    id: 'urgent-2',
    text: "If I could only do ONE thing today and feel satisfied, what would that be?",
    category: 'Everything feels urgent'
  },
  // Low energy, high intent
  {
    id: 'energy-1',
    text: "My energy level right now is [1-10]. What is a low-energy task that still feeds my intent?",
    category: 'Low energy, high intent'
  },
  {
    id: 'energy-2',
    text: "How can I show kindness to my tired brain today?",
    category: 'Low energy, high intent'
  },
  // General/Default
  {
    id: 'gen-1',
    text: "What went unexpectedly well today, no matter how small?",
    category: 'General'
  },
  {
    id: 'gen-2',
    text: "Describe one sensory highlight of your day (a sound, taste, touch, or sight).",
    category: 'General'
  },
  {
    id: 'gen-3',
    text: "What is a thought or song that's looping in your mind right now? Get it out.",
    category: 'General'
  }
];

export function getDailyPrompts(adhdProfile: string[] = []): string[] {
  // Filter prompts by categories the user is experiencing, fallback to General
  const activeCategories = adhdProfile.length > 0 ? adhdProfile : ['General'];
  
  // Find match categories or use General
  const filtered = JOURNAL_PROMPTS.filter(p => 
    activeCategories.includes(p.category) || p.category === 'General'
  );

  // Pick three prompts deterministically based on day of month to rotate
  const day = new Date().getDate();
  const result: string[] = [];
  
  for (let i = 0; i < 3; i++) {
    const index = (day + i * 7) % filtered.length;
    const prompt = filtered[index];
    if (prompt && !result.includes(prompt.text)) {
      result.push(prompt.text);
    }
  }

  // Fallback if not enough prompts found
  while (result.length < 3) {
    const fallback = JOURNAL_PROMPTS[result.length % JOURNAL_PROMPTS.length];
    if (fallback && !result.includes(fallback.text)) {
      result.push(fallback.text);
    } else {
      break;
    }
  }

  return result.slice(0, 3);
}
