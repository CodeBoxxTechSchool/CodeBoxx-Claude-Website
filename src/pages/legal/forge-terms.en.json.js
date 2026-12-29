// /legal/forge-terms.en.json: the CodeBoxx Forge Terms of Use as data, the same text as
// /forge-terms-of-use/. The ordering site (buildorder.codeboxx.com) compares its copy with it.
import terms from '../../data/legal/forge-terms.json';

export function GET() {
  const { source, ...doc } = terms;
  return new Response(JSON.stringify(doc), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
