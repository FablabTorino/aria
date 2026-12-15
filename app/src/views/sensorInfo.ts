import type { View } from '../router';
import { moduleById } from '../modules';
import { bar } from '../ui/readingBar';
import { ICON, el } from '../ui/dom';
import { backLink, card, page, pageTitle, secLabel, specList, topbar } from '../ui/kit';
import { watchLive } from './watch';

function ago(from: Date | null, now: Date): string {
  if (!from) return '—';
  const m = Math.max(0, Math.round((now.getTime() - from.getTime()) / 60000));
  return m === 0 ? 'just now' : `${m} min ago`;
}

export const sensorInfo: View = (root, params) => {
  const m = moduleById(params.id);
  if (!m) {
    location.replace('#/device');
    return;
  }
  const p = page('sensor-info');

  const status = el('span', 'status');
  const statusDot = el('span', 'status-dot');
  const statusText = el('span', undefined, '…');
  status.append(statusDot, statusText);

  const life = card('life');
  const lifeHead = el('div', 'home-card-head');
  const arrow = el('span', 'home-card-arrow');
  arrow.innerHTML = ICON.arrow;
  lifeHead.append(el('span', 'home-card-label', 'TIME TILL NEXT REPLACEMENT'), arrow);
  const lifeVal = el('div', 'home-value');
  lifeVal.append(el('span', 'home-num', m.yearsLeft), el('span', 'home-unit', 'years left'));
  life.append(lifeHead, lifeVal, bar(m.lifeLeft, m.color));

  const recal = card('recal');
  const recalIcon = el('span', 'recal-icon');
  recalIcon.innerHTML = ICON.recal;
  recal.append(recalIcon, el('span', 'recal-label', 'RECALIBRATION'), el('span', 'recal-val', m.usage.recalibration));

  const lastReading = el('span', 'spec-val', '—');

  p.append(
    topbar(backLink('#/device'), null),
    pageTitle('Sensor info', `${m.model} · ${m.maker}`),
    secLabel('GENERAL'),
    specList([...m.general, ['STATUS', status]]),
    secLabel('MEASUREMENT'),
    specList(m.measurement),
    secLabel('POWER'),
    specList(m.power),
    secLabel('OPERATING CONDITIONS'),
    specList(m.conditions),
    secLabel('USAGE'),
    life,
    recal,
    specList([
      ['RUNNING TIME', m.usage.running],
      ['LAST READING', lastReading],
      ['NEXT CLEANING', m.usage.nextCleaning],
    ]),
  );
  root.append(p);

  return watchLive((s) => {
    const r = s.readings[m.entity];
    const active = s.error === null && !r.stale;
    statusDot.classList.toggle('off', !active);
    statusText.textContent = active ? 'ACTIVE' : 'OFFLINE';
    lastReading.textContent = ago(r.reportedAt, s.checkedAt);
  });
};
