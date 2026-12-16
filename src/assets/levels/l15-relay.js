// "Dead Links" level: a broken old website inside the page.
//
// HOW IT WORKS
// Every page lives in PAGES below, keyed by its path ('' is the home page).
// A link points at another page's path with `to`. A link with no `to`, or one
// pointing at a path that isn't in PAGES, opens a "busted" 404-style page.
//
// The page marked `final: true` shows the Continue button. Its answer is the
// path to that page with spaces instead of slashes, e.g. 'relay/kepler/log'
// gives the answer "relay kepler log". Put exactly that in the level's
// `answer:` line. If you rename or move the final page, update the answer too.
//
// Pages show up in the browser's address bar after a #, e.g. ...#/relay/kepler,
// so the browser's own Back button works too.

const SITE = 'galnet://relay-directory';

const PAGES = {
  '': {
    title: 'Galactic Relay Directory',
    stamp: 'Est. 2291 · Last updated: ERR',
    body: `
      <p>Welcome, traveler! This directory lists every station on the outer relay line.</p>
      <p class="notice">⚠ Our archive was damaged in the solar storm of '98. Many links no longer work.
        If you're looking for a lost signal, start where the messages travel.</p>`,
    links: [
      { label: 'Station News' },
      { label: 'Crew Roster', to: 'crew' },
      { label: 'Star Charts' },
      { label: 'Relay Network', to: 'relay' },
      { label: 'Cafeteria Menu', to: 'menu' },
      { label: 'Contact Us' },
    ],
  },

  crew: {
    title: 'Crew Roster',
    stamp: 'Personnel records',
    body: `
      <p>Commander Vale, Engineer Osei, Navigator Lin, and Biscuit (station cat).</p>
      <p>Everyone has been transferred. Biscuit refused to leave.</p>`,
    links: [
      { label: 'Commander Vale' },
      { label: 'Biscuit' },
    ],
  },

  menu: {
    title: 'Cafeteria Menu',
    stamp: 'Week 4,012',
    body: `
      <p>Monday: Freeze-dried lasagna. Tuesday: Freeze-dried lasagna.</p>
      <p>Wednesday through Sunday: See Monday.</p>`,
    links: [
      { label: 'Leave a review' },
    ],
  },

  relay: {
    title: 'Relay Network',
    stamp: 'Outer line status',
    body: `
      <p>Messages hop from relay to relay across the outer line.</p>
      <p class="notice">Status report: Kepler was the last relay to hear from the lost ship.
        All other relays have been silent for years.</p>`,
    links: [
      { label: 'Relay Alpha' },
      { label: 'Relay Beta' },
      { label: 'Relay Gamma' },
      { label: 'Relay Kepler', to: 'relay/kepler' },
      { label: 'Relay Omega' },
    ],
  },

  'relay/kepler': {
    title: 'Relay Kepler',
    stamp: 'Status: OFFLINE',
    body: `
      <p>This relay stopped working after receiving one final transmission.</p>
      <p>That transmission was written to the relay's log before power ran out.</p>`,
    links: [
      { label: 'Diagnostics' },
      { label: 'Maintenance Schedule' },
      { label: 'Message Log', to: 'relay/kepler/log' },
      { label: 'Visitor Book' },
    ],
  },

  'relay/kepler/log': {
    final: true,
    title: 'Message Log',
    stamp: 'Relay Kepler · 1 entry',
    body: `
      <p><em>Last message received:</em></p>
      <p>"To whoever finds this: we're safe, and the way forward is open.
        Follow the signal."</p>`,
    links: [],
  },
};

// Messages for busted pages. One is picked for each broken link,
// always the same one for the same link.
const BUSTED = [
  'This page drifted into deep space.',
  'Signal lost. The data here was corrupted in the storm.',
  'Nothing but static.',
  'This link points to a station that no longer exists.',
  'Error 404: page not found in this galaxy.',
];

(function () {
  const pageEl = document.getElementById('oldweb-page');
  const urlEl = document.getElementById('oldweb-url');

  function currentPath() {
    return decodeURIComponent(location.hash.replace(/^#\/?/, '')).replace(/\/+$/, '');
  }

  function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  // Same text always gives the same number, so a busted page doesn't change on refresh.
  function pick(list, text) {
    let n = 0;
    for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
    return list[n % list.length];
  }

  function glitch(text) {
    const junk = '#%&@$*!?/\\|<>~^';
    let out = '';
    for (let i = 0; i < 120; i++) out += junk[(i * 7 + text.length * 13) % junk.length];
    return out;
  }

  function render() {
    const path = currentPath();
    const page = PAGES[path];
    urlEl.textContent = SITE + '/' + path;
    pageEl.scrollTop = 0;

    if (!page) {
      pageEl.className = 'oldweb-page busted';
      pageEl.innerHTML = `
        <h2>404 // SIGNAL LOST</h2>
        <p>${pick(BUSTED, path)}</p>
        <p class="glitch">${glitch(path)}</p>
        <p><a href="#/">Return to directory</a></p>`;
      return;
    }

    pageEl.className = 'oldweb-page';
    let html = `<h2>${page.title}</h2><p class="stamp">${page.stamp || ''}</p>${page.body}`;

    if (page.links.length) {
      html += '<ul>' + page.links.map(function (link) {
        // Busted links still get a believable address under the current page.
        const to = link.to !== undefined ? link.to : (path ? path + '/' : '') + slugify(link.label);
        return `<li><a href="#/${to}">${link.label}</a></li>`;
      }).join('') + '</ul>';
    }

    if (page.final) {
      // game.js treats any element with data-answer as a clickable answer.
      html += `<button class="oldweb-continue" data-answer="${path.split('/').join(' ')}">Continue ▶</button>`;
    }

    pageEl.innerHTML = html;
  }

  document.getElementById('oldweb-back').addEventListener('click', function () { history.back(); });
  document.getElementById('oldweb-home').addEventListener('click', function () { location.hash = '#/'; });
  window.addEventListener('hashchange', render);
  render();
})();
