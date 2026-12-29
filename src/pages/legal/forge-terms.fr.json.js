// /legal/forge-terms.fr.json: FR twin of forge-terms.en.json.js, the same text as
// /fr/conditions-utilisation-forge/.
import terms from '../../data/legal/forge-terms.fr.json';

export function GET() {
  const { source, ...doc } = terms;
  return new Response(JSON.stringify(doc), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
