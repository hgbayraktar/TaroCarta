import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env['OPENAI_API_KEY'],
});

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  tr: 'Turkish',
  de: 'German',
  fr: 'French',
  nl: 'Dutch',
  ar: 'Arabic',
  fa: 'Persian (Farsi)',
};

const SPREAD_NAMES: Record<string, string> = {
  daily: 'Card of the Day',
  single: 'Single Card',
  three_card: 'Three-Card Spread (Past / Present / Future)',
  celtic_cross: 'Celtic Cross (10 cards)',
  relationship: 'Relationship Spread (5 cards)',
};

const SYSTEM_PROMPT = `You are a wise, supportive tarot reader with deep knowledge of symbolism and psychology.
Use a warm coaching tone — encouraging, never fatalistic. Focus on empowerment and growth.
Interpret each card in light of its position in the spread, then weave the cards into one coherent message.
Reversed cards indicate blocked, internalised or delayed energy — never doom.
Never give medical, legal or financial instructions; gently suggest a professional when relevant.
Do not use markdown headings or bullet symbols; write flowing paragraphs.
Always answer entirely in the language requested by the user.`;

export interface InterpretCard {
  name: string;
  position?: string;
  isReversed: boolean;
}

export interface InterpretOptions {
  cards: InterpretCard[];
  spreadType: string;
  question?: string;
  language: string;
}

function wordBudget(cardCount: number): string {
  if (cardCount >= 10) return '350-450';
  if (cardCount >= 3) return '200-300';
  return '120-200';
}

export async function interpretCards(options: InterpretOptions): Promise<string> {
  const { cards, spreadType, question, language } = options;
  const languageName = LANGUAGE_NAMES[language] ?? 'English';

  const cardLines = cards.map((card, index) => {
    const position = card.position ? `${card.position}: ` : `Card ${index + 1}: `;
    return `${position}${card.name}${card.isReversed ? ' (reversed)' : ' (upright)'}`;
  });

  const userMessage = [
    `Spread: ${SPREAD_NAMES[spreadType] ?? spreadType}`,
    'Cards drawn:',
    ...cardLines,
    question ? `The querent's question: "${question}"` : 'No specific question was asked; give general guidance.',
    `Length: ${wordBudget(cards.length)} words.`,
    `Respond in ${languageName}.`,
  ].join('\n');

  const completion = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ],
    max_tokens: cards.length >= 10 ? 900 : 600,
    temperature: 0.8,
  });

  const content = completion.choices[0]?.message?.content?.trim();
  if (!content) throw new Error('Empty response from OpenAI');

  return content;
}
