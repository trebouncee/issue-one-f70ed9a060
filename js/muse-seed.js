import { MUSE_RUNS, MUSE_PULLS } from './muse-data.js';

const NOW = () => new Date().toISOString();

// Local real-cover assets. Anything not mapped falls back to the designed typographic cover.
const COVER_MAP = {
  'black-science.jpg': 'assets/covers/black-science-1.jpg',
  'deadly-class-comic.jpg': 'assets/covers/deadly-class-1.jpg',
  'hickman-f4.jpg': 'assets/covers/fantastic-four-hickman.jpg',
  'secret-warriors.jpg': 'assets/covers/secret-warriors-11.jpg',
  'second-coming.jpg': 'assets/covers/second-coming-1.jpg',
  'black-panther-2009.jpg': 'assets/covers/black-panther-7.jpg',
  'doomwar.jpg': 'assets/covers/doomwar-1.jpg',
  'bitter-root.jpg': 'assets/covers/bitter-root-1.jpg',
  'avx.jpg': 'assets/covers/avengers-vs-x-men-1.webp',
  'static-greene.jpg': 'assets/covers/opt/static-greene.jpg',
  'vixen.jpg': 'assets/covers/opt/vixen.jpg',
  'batman-robin-year-one.jpg': 'assets/covers/batman-robin-year-one.jpg',
  'fear-agent.jpg': 'assets/covers/fear-agent.jpg',
  'fear-agent-compendium.jpg': 'assets/covers/fear-agent.jpg',
  'immortal-hulk.jpg': 'assets/covers/immortal-hulk.jpg',
  'fraction-f4.jpg': 'assets/covers/opt/fraction-f4.jpg',
  'low.jpg': 'assets/covers/opt/low.jpg',
  'morrison-batman.jpg': 'assets/covers/opt/morrison-batman.jpg',
  'absolute-wonder-woman.jpg': 'assets/covers/opt/absolute-wonder-woman.jpg',
  '3w3m-foundations.jpg': 'assets/covers/opt/3w3m-foundations.jpg',
  'storm-worlds-apart.jpg': 'assets/covers/storm-worlds-apart.jpg',
  'xmen-leadup.jpg': 'assets/covers/xmen-leadup.jpg',
  'batman-year-one.jpg': 'assets/covers/batman-year-one.jpg',
  'black-panther-man-without-fear.jpg': 'assets/covers/black-panther-man-without-fear.jpg',
  'amazon-01.jpg': 'assets/covers/opt/amazon-01.jpg',
  'amazon-02.jpg': 'assets/covers/amazon-02.jpg',
  'amazon-03.jpg': 'assets/covers/opt/amazon-03.jpg',
  'amazon-04.jpg': 'assets/covers/opt/amazon-04.jpg',
  'amazon-05.jpg': 'assets/covers/opt/amazon-05.jpg',
  'amazon-06.jpg': 'assets/covers/opt/amazon-06.jpg',
  'amazon-07.jpg': 'assets/covers/opt/amazon-07.jpg',
  'amazon-08.jpg': 'assets/covers/amazon-08.webp',
  'amazon-09.jpg': 'assets/covers/amazon-09.jpg',
  'amazon-10.jpg': 'assets/covers/amazon-10.jpg',
  'amazon-11.jpg': 'assets/covers/amazon-11.jpg',
  'amazon-12.jpg': 'assets/covers/opt/amazon-12.jpg',
  'amazon-13.jpg': 'assets/covers/opt/amazon-13.jpg',
  'amazon-14.jpg': 'assets/covers/opt/amazon-14.jpg',
  'amazon-15.jpg': 'assets/covers/amazon-15.jpg',
  'amazon-16.jpg': 'assets/covers/opt/amazon-16.jpg',
  'amazon-17.jpg': 'assets/covers/opt/amazon-17.jpg',
  'amazon-18.jpg': 'assets/covers/amazon-18.jpg',
  'amazon-19.jpg': 'assets/covers/amazon-19.jpg',
  'amazon-20.jpg': 'assets/covers/amazon-20.jpg',
  'amazon-21.jpg': 'assets/covers/amazon-21.jpg',
  'amazon-22.jpg': 'assets/covers/amazon-22.jpg',
  'amazon-23.jpg': 'assets/covers/amazon-23.jpg'
};

const LINK_GROUPS = {
  'indie-deadly-class': 'deadly-class',
  'phys-deadly-class-v1-2': 'deadly-class',
  'indie-fear-agent': 'fear-agent',
  'phys-fear-agent-compendium': 'fear-agent'
};

function laneKey(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('now')) return 'now';
  if (s.includes('up next') || s === 'next') return 'next';
  if (s.includes('side')) return 'side';
  if (s.includes('finished') || s.includes('done')) return 'finished';
  return 'next';
}

function buildIssues(runId, entries) {
  const out = [];
  let topIndex = 0;
  for (const entry of entries || []) {
    const [title, number, read, children] = entry;
    const isGroup = Array.isArray(children);
    const topId = `${runId}-t${topIndex}`;
    out.push({
      id: topId,
      number: String(number ?? ''),
      label: null,
      title: String(title || ''),
      parentId: '',
      isGroup,
      done: Boolean(read),
      doneAt: null,
      doneUpdatedAt: 0,
      rating: null,
      note: '',
      legacy: Boolean(read),
      updatedAt: 0
    });
    if (isGroup) {
      children.forEach((child, ci) => {
        const [ctitle, cnumber, cread] = child;
        out.push({
          id: `${topId}-c${ci}`,
          number: String(cnumber ?? ''),
          label: null,
          title: String(ctitle || ''),
          parentId: topId,
          isGroup: false,
          done: Boolean(cread),
          doneAt: null,
          doneUpdatedAt: 0,
          rating: null,
          note: '',
          legacy: Boolean(cread),
          updatedAt: 0
        });
      });
    }
    topIndex += 1;
  }
  return out;
}

function buildRun(raw, stamp) {
  const issues = buildIssues(raw.id, raw.issues);
  const lane = laneKey(raw.lane);
  const rating = Number(raw.rating) > 0 ? Number(raw.rating) : null;
  const coverKey = raw.coverKey || '';
  const cover = COVER_MAP[coverKey] || '';
  const altCover = raw.id === 'marvel-second-coming' ? 'assets/covers/second-coming-1.jpg' : null;
  return {
    id: raw.id,
    title: raw.title,
    creator: raw.creators || '',
    category: raw.category,
    tab: raw.tab || raw.category,
    format: raw.format || 'Digital',
    lane,
    mainLine: Boolean(raw.mainNext),
    sequenceId: ['marvel-second-coming', 'marvel-xmen-leadup', 'marvel-avx'].includes(raw.id) ? 'x-men-bridge' : null,
    sequenceOrder: 0,
    cover: raw.id === 'marvel-second-coming' ? 'assets/covers/second-coming-prepare-1.jpg' : cover,
    altCover,
    coverKey,
    totalIssues: typeof raw.legacyTotal === 'number' ? raw.legacyTotal : null,
    legacyTotal: typeof raw.legacyTotal === 'number' ? raw.legacyTotal : null,
    legacyRead: typeof raw.legacyRead === 'number' ? raw.legacyRead : null,
    nextIssueLabel: raw.nextLabel || '',
    progressMode: 'issues',
    issues,
    rating,
    note: raw.notes || '',
    reviewNote: raw.review || '',
    archived: Boolean(raw.archived),
    neverResurrect: raw.id === 'indie-black-science',
    autoFinishedFrom: null,
    barcode: null,
    tags: [],
    source: raw.source || '',
    publisher: raw.publisher || '',
    ownershipLabel: raw.ownership || '',
    linkGroup: LINK_GROUPS[raw.id] || null,
    queueOrder: Number(raw.queueOrder) || 0,
    fieldUpdatedAt: {
      lane: 0,
      rating: rating ? stamp : 0,
      note: raw.notes ? stamp : 0,
      review: raw.review ? stamp : 0,
      archived: raw.archived ? stamp : 0
    },
    createdAt: new Date(stamp).toISOString(),
    updatedAt: new Date(stamp).toISOString()
  };
}

function buildPull(raw, stamp) {
  const cover = COVER_MAP[raw.coverKey] || '';
  const priced = typeof raw.price === 'number' && raw.price >= 0;
  return {
    id: raw.id,
    title: raw.title,
    issueLabel: '',
    variant: '',
    details: raw.details || '',
    status: ['preordered', 'watch', 'pull'].includes(raw.status) ? raw.status : 'pull',
    sourceStatus: raw.statusLabel || '',
    releaseDate: raw.release || null,
    focDate: raw.focDate || null,
    reminderDate: raw.focDate || null,
    cover,
    coverKey: raw.coverKey || '',
    store: 'Beyond Comics Gaithersburg',
    priceBasis: priced ? 'cover' : null,
    price: priced ? raw.price : null,
    pickupEstimate: null,
    quantity: Math.max(1, Number(raw.quantity) || 1),
    checkEveryDays: raw.checkEveryDays || null,
    variantWatch: Boolean(raw.variantWatch),
    remindFoc: Boolean(raw.focDate),
    note: raw.note || '',
    archived: false,
    barcode: null,
    createdAt: new Date(stamp).toISOString(),
    updatedAt: new Date(stamp).toISOString()
  };
}

export function buildMuseState() {
  const stamp = Date.now();
  const iso = new Date(stamp).toISOString();
  const runs = MUSE_RUNS.map((r) => buildRun(r, stamp));
  const pullItems = MUSE_PULLS.map((p) => buildPull(p, stamp));
  const entryCount = runs.reduce((n, r) => n + r.issues.length, 0);
  const physicalRuns = runs.filter((r) => r.tab === 'Physical TBR');
  const threeW = runs.find((r) => r.id === 'indie-3w3m');
  const threeWCount = threeW ? threeW.issues.length : 27;

  return {
    schemaVersion: 2,
    app: 'Reading Orders',
    runs,
    sequences: [
      {
        id: 'x-men-bridge',
        title: 'X-Men: Second Coming → Canonical Lead-Up → AvX',
        note: 'Canonical order Jan 1, 2027 — Phases 1–9 in the lead-up run (Phase 3 Storm + Phase 6 T\'Challa side/parallel), Phase 10 AvX. Side lanes never block this line.',
        items: [
          { id: 'seq-second-coming', kind: 'run', runId: 'marvel-second-coming', label: 'X-Men: Second Coming' },
          { id: 'seq-xmen-leadup', kind: 'run', runId: 'marvel-xmen-leadup', label: 'X-Men Lead-Up → AvX (Phases 1–9)' },
          { id: 'seq-avx', kind: 'run', runId: 'marvel-avx', label: 'Avengers vs. X-Men (Phase 10)' }
        ]
      }
    ],
    pullItems,
    physicalTbr: {
      legacyCount: 0,
      legacyLabel: 'Physical TBR from Muse export',
      items: []
    },
    settings: {
      readerName: 'Payday',
      store: {
        name: 'Beyond Comics',
        city: 'Gaithersburg',
        discountPct: 10,
        subscriber: true
      },
      trial: {
        service: '3W3M',
        entries: 27,
        cancelBy: '2027-03-18',
        active: true,
        note: 'Mythic trial active to Mar 25, 2027 — cancel by Mar 18. 25 Comics Hub files = 21 stories (b&w dupes merged) + Mythic library sections.'
      }
    },
    catalogBaseline: {
      runs: runs.length,
      issueRows: entryCount,
      pullItems: pullItems.length,
      physicalTbr: physicalRuns.length,
      threeW3mEntries: threeWCount,
      source: 'Muse Space export (2026-12-28)'
    },
    sync: {
      deviceId: null,
      lastMergedAt: null
    },
    extra: {
      museExport: {
        exported: '2026-12-28',
        space: 'reading-orders',
        physicalRuns: physicalRuns.length,
        archivedRuns: runs.filter((r) => r.archived).length
      }
    },
    meta: {
      createdAt: iso,
      updatedAt: iso
    }
  };
}
