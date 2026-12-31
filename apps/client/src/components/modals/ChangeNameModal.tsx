import { type SubmitEvent, type ReactElement } from 'react';

import { Button } from '@game/client-core/components';
import { ButtonVariant } from '@game/client-core/constants';
import { useLanguage, useModal } from '@game/client-core/hooks';
import { VALIDATION } from '@game/shared/constants';

import { useUsernameForm } from '../../hooks/index.js';

import styles from './ChangeNameModal.module.css';

function ChangeNameModal(): ReactElement {
  const { closeModal } = useModal();
  const { translation } = useLanguage();
  const { draft, setDraft, error, saving, isValid, save } = useUsernameForm();
  const t = translation.changeName;

  async function onSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (await save()) closeModal();
  }

  return (
    <form className={styles.container} onSubmit={event => void onSubmit(event)}>
      <h3 className={styles.title}>{t.title}</h3>
      <p className={styles.description}>{t.description}</p>
      <label className={styles.label} htmlFor="change-name-input">
        {t.placeholder}
      </label>
      <input
        id="change-name-input"
        className={`${styles.input}${error ? ` ${styles.inputError}` : ''}`}
        type="text"
        value={draft}
        placeholder={t.placeholder}
        autoFocus
        autoComplete="nickname"
        maxLength={VALIDATION.USER_NAME.MAX_LENGTH}
        onChange={event => setDraft(event.target.value)}
      />
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button
          type="button"
          variant={ButtonVariant.SECONDARY}
          onClick={() => closeModal()}
        >
          {translation.cancel}
        </Button>
        <Button type="submit" disabled={saving || !isValid}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}

export default ChangeNameModal;
