import { HelpModal } from '@game/client-core/components';

import { useShikakuHelpTranslation } from '../hooks/useShikakuTranslation.js';

export default function ShikakuHelpModal() {
  const t = useShikakuHelpTranslation();
  return (
    <HelpModal title={t.title}>
      <p>{t.goal}</p>

      <h2>{t.cluesHeader}</h2>
      {t.clueParagraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}

      <h2>{t.rectanglesHeader}</h2>
      {t.rectangleParagraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}

      <h2>{t.customHeader}</h2>
      {t.customParagraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}

      <h2>{t.rulesHeader}</h2>
      <ol>
        {t.rules.map(rule => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
    </HelpModal>
  );
}
