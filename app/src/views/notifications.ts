import type { View } from '../router';
import { el } from '../ui/dom';
import { backLink, card, page, pageTitle, secLabel, segmented, toggleRow, topbar } from '../ui/kit';

const SENSITIVITY = [
  'Low: you get an alert only at high pollution levels.',
  'Medium: you get an alert at moderate pollution levels.',
  'High: you get an alert as soon as the air gets worse.',
];

function phone(kind: 'lock' | 'centre' | 'banner'): HTMLElement {
  const ph = el('div', `phone ${kind}`);
  const bars = kind === 'centre' ? 3 : 1;
  for (let i = 0; i < bars; i++) ph.append(el('span'));
  return ph;
}

export const notifications: View = (root) => {
  const p = page('notifications');

  const styles = card('alert-styles');
  const row = el('div', 'alert-kinds');
  for (const [k, label] of [['lock', 'LOCK SCREEN'], ['centre', 'CENTRE'], ['banner', 'BANNERS']] as const) {
    const b = el('button', 'alert-kind on');
    b.type = 'button';
    b.append(phone(k), el('span', undefined, label), el('span', 'tick'));
    b.addEventListener('click', () => b.classList.toggle('on'));
    row.append(b);
  }
  styles.append(row, el('p', 'card-label', 'BANNER STYLE'), segmented(['TEMPORARY', 'PERSISTENT'], 1));

  const sens = card();
  const sensNote = el('p', 'card-note', SENSITIVITY[1]);
  sens.append(segmented(['LOW', 'MEDIUM', 'HIGH'], 1, (i) => (sensNote.textContent = SENSITIVITY[i])), sensNote);

  const previews = card();
  previews.append(
    el('p', 'card-label', 'SHOW PREVIEWS'),
    segmented(['ALWAYS', 'UNLOCKED', 'NEVER'], 0),
    el('p', 'card-label', 'GROUPING'),
    segmented(['AUTOMATIC', 'BY SENSOR', 'OFF'], 0),
  );

  const group = (...rows: HTMLElement[]) => {
    const c = card('list');
    c.append(...rows);
    return c;
  };

  p.append(
    topbar(backLink('#/profile'), null),
    pageTitle('Notifications'),
    group(toggleRow('ALLOW NOTIFICATIONS', 'Receive alerts from Airò on this phone.', true)),
    secLabel('ALERTS'),
    styles,
    secLabel('NOTIFY ME ABOUT'),
    group(
      toggleRow('AIR QUALITY ALERTS', 'When PM2.5, VOC or CO₂ go over your threshold.', true),
      toggleRow('VENTILATE REMINDER', 'After a print, until the air is clean again.', true),
      toggleRow('SENSOR END OF LIFE', 'When a sensor needs to be replaced.', true),
      toggleRow('DAILY SUMMARY', "A recap of today's air at 20:00.", false),
    ),
    secLabel('ALERT SENSITIVITY'),
    sens,
    secLabel('SOUND & BADGES'),
    group(toggleRow('SOUNDS', 'Classic', true), toggleRow('VIBRATION', undefined, true), toggleRow('BADGES', undefined, true)),
    secLabel('QUIET HOURS'),
    group(
      toggleRow('QUIET HOURS', '22:00 – 07:00', true),
      toggleRow('CRITICAL ALERTS', 'High pollution alerts always come through, even in quiet hours.', true),
    ),
    secLabel('PREVIEWS'),
    previews,
  );
  root.append(p);
};
