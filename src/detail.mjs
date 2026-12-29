export const details = {
  concise: { headlines: 3, stories: 4, topics: 1, voices: 2, prose: 'Use one short paragraph per item. Keep sources and major uncertainties.' },
  standard: { headlines: 4, stories: 8, topics: 3, voices: 4, prose: 'Use one or two short paragraphs per item. Explain why each development matters when evidence supports it.' },
  detailed: { headlines: 5, stories: 12, topics: 4, voices: 8, prose: 'Add verified background, concrete implications and competing evidence where available. Use short paragraphs and distinguish facts from analysis.' },
};

export function readDetail(value = 'standard') {
  if (typeof value !== 'string' || !Object.hasOwn(details, value)) throw new Error('detail must be concise|standard|detailed');
  return value;
}
