import type { View } from '../router';
import { ICON, el } from '../ui/dom';
import { bar } from '../ui/readingBar';
import { backLink, button, card, chips, page, profileLink, scale, secLabel, topbar } from '../ui/kit';

function cardHead(label: string, href?: string): HTMLElement {
  const h = el('div', 'home-card-head');
  h.append(el('span', 'card-label', label));
  const a = el(href ? 'a' : 'span', 'home-card-arrow');
  if (a instanceof HTMLAnchorElement) a.href = href!;
  a.innerHTML = ICON.arrow;
  h.append(a);
  return h;
}

const ART_DOTS = '<svg viewBox="0 0 200 90" aria-hidden="true"><g fill="#fff" stroke="#000" stroke-width="1.2"><circle cx="38" cy="22" r="9"/><circle cx="26" cy="16" r="3"/><circle cx="58" cy="48" r="6"/><circle cx="72" cy="52" r="3"/><circle cx="120" cy="64" r="9"/><circle cx="148" cy="30" r="3"/><circle cx="178" cy="56" r="7"/></g></svg>';

function article(tag: string, title: string, read: string, color: string): HTMLElement {
  const a = el('a', 'card article');
  a.href = '#';
  a.addEventListener('click', (e) => e.preventDefault());
  const art = el('div', 'article-art');
  art.style.background = color;
  art.innerHTML = ART_DOTS;
  const body = el('div', 'article-body');
  body.append(el('span', 'chip small', tag), el('p', 'article-title', title), el('p', 'article-read', read));
  a.append(art, body);
  return a;
}

export const discover: View = (root) => {
  const p = page('discover');

  const awareness = card();
  awareness.append(cardHead('AWARENESS LEVEL'), bar(0.8, '#000'), el('p', 'card-note', 'Level 8 of 10 · answer 2 more surveys to level up'));

  const fact = card();
  const more = button('READ MORE', 'outline');
  more.classList.add('small', 'right');
  fact.append(
    cardHead('FACT OF THE DAY'),
    el('p', 'fact', 'FDM printers release ultrafine particles while printing — usually more with ABS than with PLA.'),
    more,
  );

  const articles = el('div', 'articles');
  articles.append(
    article('PRINTING', 'What your 3D printer puts into the air', '6 min read', 'var(--lavender)'),
    article('BASICS', 'PM2.5, PM10, TVOC: what the numbers mean', '4 min read', 'var(--lime)'),
    article('HOME', 'When to open the window, and for how long', '3 min read', 'var(--pink)'),
  );

  const survey = el('div', 'card survey-hero');
  const where = el('p', 'survey-where');
  where.innerHTML = ICON.pin;
  where.append(' Biblioteca civica · no Airò within 500 m');
  const start = el('div', 'survey-start');
  start.append(button('START SURVEY', 'outline', undefined, '#/survey'), el('span', undefined, '4 questions'));
  survey.append(cardHead('AIR QUALITY · 1 MIN', '#/survey'), el('p', 'q-title', 'How’s the air where you are?'), where, start);

  const health = card();
  health.append(
    cardHead('HEALTH · 30 SEC'),
    el('p', 'q-title', 'How do you feel right now?'),
    chips(['DRY EYES', 'HEADACHE', 'SORE THROAT', 'TIREDNESS', 'NOTHING'], [0], true),
    el('p', 'card-note', 'Pick all that apply · linked to the air you’re in'),
  );

  const smell = card();
  smell.append(cardHead('AFTER PRINTING · 20 SEC'), el('p', 'q-title', 'Can you smell the print?'), scale(2, '1 = no smell', '5 = very strong'));

  const report = card('report');
  for (const [label, pct, color] of [
    ['DRY EYES', 62, 'var(--lavender)'],
    ['UNUSUAL SMELL', 48, 'var(--pink)'],
    ['HEADACHE', 31, 'var(--blue)'],
    ['TIREDNESS', 27, 'var(--lime)'],
  ] as const) {
    const r = el('div', 'report-row');
    r.append(el('span', undefined, label), bar(pct / 100, color), el('span', 'report-pct', `${pct}%`));
    report.append(r);
  }
  report.append(el('p', 'card-note', 'From 214 answers in places without an Airò'));

  const surveysHead = secLabel('SURVEYS', '3 OPEN');
  p.append(
    topbar(null),
    el('h1', 'discover-title', 'Hi Laure, your awareness level is looking great today!'),
    awareness,
    fact,
    secLabel('ARTICLES TO EXPLORE', 'SEE ALL'),
    articles,
    surveysHead,
    el('p', 'sec-note', 'Help map places that don’t have an Airò yet.'),
    survey,
    health,
    smell,
    secLabel('WHAT PEOPLE REPORT THIS WEEK'),
    report,
  );
  root.append(p);
};

const Q4 = ['DRY OR ITCHY EYES', 'HEADACHE', 'SORE THROAT OR COUGH', 'UNUSUAL SMELL', 'TIREDNESS, POOR FOCUS', 'NOTHING'];

export const survey: View = (root) => {
  const p = page('survey');
  const answered = [false, false, false, false];
  const progressText = el('span', 'survey-progress-text');
  const progress = el('div', 'survey-progress');
  const send = button('SEND ANSWERS', 'lime', () => done());
  send.classList.add('wide');

  const paint = () => {
    const n = answered.filter(Boolean).length;
    progressText.textContent = `${n} OF 4 ANSWERED`;
    progress.replaceChildren(bar(n / 4, 'var(--lavender)'));
    (send as HTMLButtonElement).disabled = n === 0;
  };
  const mark = (i: number, v: boolean) => {
    answered[i] = v;
    paint();
  };

  const q = (n: number, title: string, body: HTMLElement) => {
    const c = card('question');
    c.append(el('p', 'card-label', `QUESTION ${n}`), el('p', 'q-title', title), body);
    return c;
  };

  const checks = el('div', 'checks');
  const picked = new Set<number>();
  const boxes = Q4.map((label, i) => {
    const b = el('button', 'check');
    b.type = 'button';
    const tick = el('span', 'check-box');
    tick.innerHTML = ICON.check;
    b.append(tick, el('span', undefined, label));
    b.addEventListener('click', () => {
      const nothing = Q4.length - 1;
      if (picked.has(i)) picked.delete(i);
      else {
        picked.add(i);
        if (i === nothing) [...picked].filter((x) => x !== nothing).forEach((x) => picked.delete(x));
        else picked.delete(nothing);
      }
      boxes.forEach((x, j) => x.classList.toggle('on', picked.has(j)));
      mark(3, picked.size > 0);
    });
    return b;
  });
  checks.append(...boxes);

  const where = el('p', 'survey-where');
  where.innerHTML = ICON.pin;
  where.append(' Biblioteca civica, Via della Cittadella 5');

  const middle = el('div', 'survey-mid');
  middle.append(progressText);
  const head = topbar(backLink('#/discover'), profileLink(), middle);

  const body = el('div', 'survey-body');
  body.append(
    el('h1', 'discover-title', 'Just a quick survey, with a big impact.'),
    where,
    q(1, 'What kind of place are you in?', chips(['LIBRARY', 'OFFICE', 'CLASSROOM', 'CAFE', 'GYM', 'SHOP', 'TRANSPORT', 'LAB / MAKERSPACE'], [], false, (a) => mark(0, a.length > 0))),
    q(2, 'What are you doing?', chips(['WORKING', 'READING', 'STUDYING', '3D PRINTING', 'SPORT', 'MEDITATION'], [], false, (a) => mark(1, a.length > 0))),
    q(3, 'How does the air feel?', scale(null, '1 = fresh', '5 = stuffy, heavy', () => mark(2, true))),
    q(4, 'Do you notice any of these?', checks),
    el('p', 'card-note', 'Your answers are anonymous. They appear on the map as a perceived reading, not a measurement.'),
    send,
  );

  const done = () => {
    const thanks = el('div', 'survey-done');
    thanks.append(
      el('h1', 'discover-title', 'Thank you!'),
      el('p', 'page-sub', 'Your answers are on the map now. One step closer to level 9.'),
      button('BACK TO DISCOVER', 'lime', undefined, '#/discover'),
    );
    body.replaceWith(thanks);
    progress.replaceChildren(bar(1, 'var(--lavender)'));
    progressText.textContent = 'SENT';
  };

  paint();
  p.append(head, progress, body);
  root.append(p);
};
