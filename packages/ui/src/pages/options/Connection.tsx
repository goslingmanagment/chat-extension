// «Диагностика» of wave E2: «Проверить связь» with its verdict and its one advice, ChatGoose Doctor, and the two
// consents as switches — Firefox's own technical one and, over it, the named reports of the connection with an example
// of what they hold and the card that asks about them once. The words and the state are the view model's.

import { type JSX } from 'preact';

import { type ConnectionCheckVM, type ConsentsVM, type Msg } from '@cg/contracts/vm';

import { Button, Checkbox, Dot, useI18n } from '../../kit';
import { Opt, useAct } from '../shared';

export function ConnectionCheck({ connection }: { readonly connection: ConnectionCheckVM }): JSX.Element {
  const i18n = useI18n();
  const act = useAct();
  const { check, running, result, send, doctor } = connection;
  return (
    <>
      <Opt label={i18n.t('settings.diagnostics.connection')} hint={i18n.t('settings.diagnostics.connection.hint')} anchor="connection">
        <span class="pg-line">
          <Button label={i18n.text(check.label)} variant="line" busy={running} onClick={() => void act(check.action)} />
          {running ? <span class="pg-muted">{i18n.t('settings.diagnostics.connection.running')}</span> : null}
        </span>
        <div role="status" data-pg-connection={running ? 'running' : (result?.tone ?? 'none')}>
          {result === null ? null : (
            <>
              <div class="pg-line" style={{ marginTop: '8px' }}>
                {result.tone === 'ok' ? null : <Dot kind={result.tone === 'bad' ? 'danger' : 'ring'} />}
                <span class="pg-value">{i18n.text(result.title)}</span>
              </div>
              {result.advice === null ? null : <div>{i18n.text(result.advice)}</div>}
              {result.lines.map((line) => (
                <div key={line.key} class="pg-muted">
                  {i18n.text(line)}
                </div>
              ))}
            </>
          )}
          {send === null ? null : send.sent === null ? (
            <div class="pg-line" style={{ marginTop: '8px' }}>
              <Button label={i18n.text(send.button.label)} variant="line" busy={send.busy} onClick={() => void act(send.button.action)} />
            </div>
          ) : (
            <div style={{ marginTop: '8px' }}>{i18n.text(send.sent)}</div>
          )}
        </div>
      </Opt>
      <Opt label={i18n.t('settings.diagnostics.doctor')} hint={i18n.t('settings.diagnostics.doctor.hint')} anchor="doctor">
        <Button label={i18n.text(doctor.label)} variant="line" onClick={() => void act(doctor.action)} />
      </Opt>
    </>
  );
}

/** «Что будет в отчёте»: closed until asked for, one line a field. */
export function ReportExample({ example }: { readonly example: readonly Msg[] }): JSX.Element {
  const i18n = useI18n();
  return (
    <details class="pg-example">
      <summary>{i18n.t('settings.diagnostics.reports.example')}</summary>
      <ul>
        {example.map((line) => (
          <li key={line.key}>{i18n.text(line)}</li>
        ))}
      </ul>
    </details>
  );
}

/**
 * The one question about the named reports: both answers are final until the switch is moved. In the popup it is a card
 * with its own words; in «Диагностика» the row's name and hint say them already.
 */
export function ReportsAsk({ example, card = false }: { readonly example: readonly Msg[]; readonly card?: boolean }): JSX.Element {
  const i18n = useI18n();
  const act = useAct();
  const answer = (on: boolean) => () => void act({ type: 'SetConsent', consent: 'connectivity', on });
  return (
    <section class={card ? 'pg-ask pg-ask--popup' : 'pg-ask'} data-pg-ask="connectivity" aria-label={i18n.t('settings.diagnostics.reports.askTitle')}>
      {card ? (
        <>
          <b>{i18n.t('settings.diagnostics.reports.askTitle')}</b>
          <p>{i18n.t('settings.diagnostics.reports.askBody')}</p>
        </>
      ) : null}
      <ReportExample example={example} />
      <span class="pg-line">
        <Button label={i18n.t('settings.diagnostics.reports.askYes')} variant="line" size="sm" onClick={answer(true)} />
        <Button label={i18n.t('settings.diagnostics.reports.askNo')} variant="quiet" size="sm" onClick={answer(false)} />
      </span>
    </section>
  );
}

export function Consents({ consents }: { readonly consents: ConsentsVM }): JSX.Element {
  const i18n = useI18n();
  const act = useAct();
  const { technical, connectivity } = consents;
  return (
    <>
      <Opt label={i18n.t('settings.status.row.consent')} hint={i18n.t('settings.status.consentNote')} anchor="consent">
        {technical === null ? (
          <span class="pg-muted">{i18n.t('common.unknown')}</span>
        ) : (
          <Checkbox
            label={i18n.t('settings.status.row.consent')}
            stateWord={i18n.t(technical.on ? 'settings.status.consentOn' : 'settings.status.consentOff')}
            checked={technical.on}
            size={14}
            reason={technical.reason === null ? null : i18n.text(technical.reason)}
            onChange={(on) => void act({ type: 'SetConsent', consent: 'technical', on })}
          />
        )}
      </Opt>
      {connectivity === null ? null : (
        <Opt
          label={i18n.t('settings.diagnostics.reports')}
          hint={i18n.t('settings.diagnostics.reports.hint')}
          anchor="reports"
          under={
            connectivity.ask ? null : (
              <>
                {connectivity.on && connectivity.queued > 0 ? <div class="pg-sub">{i18n.t('settings.diagnostics.reports.queued', { count: connectivity.queued })}</div> : null}
                <ReportExample example={connectivity.example} />
              </>
            )
          }
        >
          {connectivity.ask ? (
            <ReportsAsk example={connectivity.example} />
          ) : (
            <Checkbox
              label={i18n.t('settings.diagnostics.reports')}
              stateWord={i18n.t(connectivity.on ? 'settings.diagnostics.reports.on' : 'settings.diagnostics.reports.off')}
              checked={connectivity.on}
              size={14}
              reason={connectivity.reason === null ? null : i18n.text(connectivity.reason)}
              onChange={(on) => void act({ type: 'SetConsent', consent: 'connectivity', on })}
            />
          )}
        </Opt>
      )}
    </>
  );
}
