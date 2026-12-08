// Shows a sentence with "olevalmis.ee" turned into a link to the official
// preparedness guide. Opens in a new tab so the game stays where it was.

import { OLEVALMIS_URL, OLEVALMIS_DOMAIN as DOMAIN } from '../lib/olevalmis';

export default function OlevalmisText({ text }) {
  const at = text.indexOf(DOMAIN);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <a href={OLEVALMIS_URL} target="_blank" rel="noopener noreferrer">{DOMAIN}</a>
      {text.slice(at + DOMAIN.length)}
    </>
  );
}
