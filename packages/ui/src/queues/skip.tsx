// «Пропустить ▾» of a fan of «Очереди», on the window's card and on the strip over the dock: «Не подходит», «Позже», «Уже
// общаемся», «Не предлагать», each with what it does. For «Ответили» the button skips just the current answer in this pass.

import { type JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';

import { type IsoTimestamp } from '@cg/contracts/primitives';
import { QUEUE_SKIP_REASONS, type QueueSkipReason, type TargetHandle } from '@cg/contracts/vm';

import { Button, Icon, Menu, MenuAnchor, menuTriggerKeys, useDispatch, useI18n } from '../kit';

export function QueueSkip({ handle, answeredAt, skipped = false, busy = null, laterCloses = false }: { readonly handle: TargetHandle; readonly answeredAt: IsoTimestamp | null; readonly skipped?: boolean; readonly busy?: string | null; readonly laterCloses?: boolean }): JSX.Element {
  const i18n = useI18n();
  const dispatch = useDispatch();
  if (answeredAt === null) return <PortionSkip handle={handle} busy={busy} laterCloses={laterCloses} />;
  return (
    <Button
      label={i18n.t(skipped ? 'online.card.back' : 'queues.skip')}
      variant={skipped ? 'line' : 'quiet'}
      size="sm"
      tooltip={skipped ? null : i18n.t('online.card.skipTooltip')}
      reason={busy}
      onClick={() => void dispatch({ type: 'SkipOnline', targetHandle: handle, answeredAt, skip: !skipped })}
    />
  );
}

function PortionSkip({ handle, busy, laterCloses }: { readonly handle: TargetHandle; readonly busy: string | null; readonly laterCloses: boolean }): JSX.Element {
  const i18n = useI18n();
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <MenuAnchor>
      <Button
        label={i18n.t('queues.skip')}
        variant="quiet"
        size="sm"
        haspopup="menu"
        expanded={open}
        buttonRef={button}
        trailing={<Icon name="chevronDown" size={12} />}
        reason={busy}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (!open) menuTriggerKeys(event, () => setOpen(true));
        }}
      />
      <Menu
        open={open}
        kind="action"
        label={i18n.t('queues.skip')}
        items={QUEUE_SKIP_REASONS.map((reason) => reason === 'later' && laterCloses
          ? { id: reason, label: i18n.t('queues.check.laterCloses'), note: i18n.t('queues.check.laterHint') }
          : { id: reason, label: i18n.t(`queues.skip.${reason}`), note: i18n.t(`queues.skip.hint.${reason}`) })}
        align="end"
        placement="top"
        onSelect={(id) => {
          setOpen(false);
          void dispatch({ type: 'SkipQueue', targetHandle: handle, reason: id as QueueSkipReason });
        }}
        onClose={() => setOpen(false)}
        returnFocusTo={() => button.current}
      />
    </MenuAnchor>
  );
}
