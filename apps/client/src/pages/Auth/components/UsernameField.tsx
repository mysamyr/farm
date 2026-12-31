import { type ReactElement, type SubmitEvent, useState } from 'react';

import { useLanguage } from '@game/client-core/hooks';
import { VALIDATION } from '@game/shared/constants';
import { Alert, Button, Input } from '@mysamyr/ui';

import { useUsernameForm } from '../../../hooks/index.js';

import styles from './UsernameField.module.css';

/** Username form shown inside the auth package's profile. */
export function UsernameField(): ReactElement {
  const { translation } = useLanguage();
  const { draft, setDraft, error, saving, isValid, isChanged, save } =
    useUsernameForm();
  const [saved, setSaved] = useState(false);
  const t = translation.changeName;

  async function onSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!isChanged) return;
    setSaved(await save());
  }

  return (
    <form className={styles.form} onSubmit={event => void onSubmit(event)}>
      {saved && <Alert variant="success" message={t.saved} />}
      <Input
        label={t.title}
        value={draft}
        placeholder={t.placeholder}
        autoComplete="nickname"
        maxLength={VALIDATION.USER_NAME.MAX_LENGTH}
        disabled={saving}
        error={error ?? undefined}
        onChange={event => {
          setDraft(event.target.value);
          setSaved(false);
        }}
      />
      <Button
        type="submit"
        size="sm"
        className={styles.save}
        loading={saving}
        disabled={!isValid || !isChanged}
      >
        {t.save}
      </Button>
    </form>
  );
}
