// The id a legal document's heading carries (LegalPage.astro), so a section or a clause can be
// linked to: "7. Acceptable use" is #s-7, "7.4 If something goes wrong." is #s-7-4 and
// "Schedule A: …" is #schedule-a. It comes from the number, so it is the same in both languages.
// A heading without a number has an id only when its block gives one.
export function legalAnchor(block) {
  if (!/^h\d$/.test(block.type)) return undefined;
  if (block.id) return block.id;
  const number = block.content.match(/^(\d+)(?:\.(\d+))?[.\s]/);
  if (number) return ['s', number[1], number[2]].filter(Boolean).join('-');
  const schedule = block.content.match(/^(?:Schedule|Annexe)\s([A-Z])\b/);
  return schedule ? 'schedule-' + schedule[1].toLowerCase() : undefined;
}
