import {
  computeStats, computePullSummary, nextMainRun, sideLaneRuns, upNextRuns, nextPlannedSequenceItem,
  getNextIssue, issueLabel, runProgress, formatDate, formatRelativeDay, daysUntil, itemPickup,
  getRun, archivedRuns, LANES, physicalRuns, shelfStatusOfRun, combinedGroupProgress
} from './data.js?v=22';

function norm(text) {
  return String(text || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9#]+/g, ' ').trim();
}

function hasAny(q, words) {
  return words.some((w) => q.includes(w));
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

const STOP = new Set(['the', 'and', 'for', 'with', 'what', 'whats', 'about', 'show', 'tell', 'next', 'issue', 'comic', 'comics', 'reading', 'read', 'list', 'pull', 'from', 'that', 'this', 'have', 'does', 'how', 'many', 'are', 'you', 'can', 'please', 'status', 'progress', 'is', 'my', 'on', 'in', 'to', 'of', 'a', 'an', 'me', 'i', 'do']);

function tokens(text) {
  return norm(text).split(' ').filter((t) => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t));
}

function findRuns(state, query) {
  const q = norm(query);
  const direct = state.runs.filter((r) => {
    const title = norm(r.title);
    return title && (q.includes(title) || title.includes(q));
  });
  if (direct.length) return direct;
  const toks = tokens(query);
  if (!toks.length) return [];
  const scored = [];
  for (const r of state.runs) {
    const hay = norm(`${r.title} ${r.creator} ${(r.tags || []).join(' ')}`);
    let score = 0;
    for (const t of toks) if (hay.includes(t)) score += 1;
    if (score > 0) scored.push({ r, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.length ? [scored[0].r] : [];
}

function runLine(run, state) {
  const p = runProgress(run);
  const combined = run.linkGroup ? combinedGroupProgress(state, run.linkGroup) : null;
  const linked = combined && combined.members.length > 1;
  const next = linked ? null : getNextIssue(run);
  const lane = run.archived ? 'Archive' : (LANES[run.lane]?.label || run.lane);
  const bits = [`${run.title} — ${lane}`];
  if (linked) {
    bits.push(`linked editions combined ${combined.label} checked${combined.nextLabel ? `, next ${combined.nextLabel}` : combined.complete ? ', complete' : ''} (this edition ${p.label})`);
  } else if (p.complete) bits.push(p.hasIssues ? `complete (${p.done} checked)` : 'complete run');
  else if (p.unknown) bits.push('not tracked yet');
  else bits.push(`${p.label} checked${next ? `, next ${issueLabel(next)}` : ''}`);
  if (run.rating != null) bits.push(`rated ${Number(run.rating).toFixed(1)} / 5`);
  if (run.reviewNote) bits.push(`review: “${run.reviewNote}”`);
  if (run.note) bits.push(`note: “${run.note}”`);
  return bits.join(' · ');
}

function sequenceAnswer(state) {
  const seqs = state.sequences || [];
  if (!seqs.length) return 'No reading sequences are loaded.';
  const lines = [];
  for (const seq of seqs) {
    lines.push(`${seq.title}:`);
    let n = 1;
    for (const item of seq.items || []) {
      if (item.kind === 'run') {
        const run = getRun(state, item.runId);
        if (!run) { lines.push(`${n}. ${item.label || 'Run'} — missing from runs`); n += 1; continue; }
        const p = runProgress(run);
        const next = getNextIssue(run);
        const status = p.complete || run.lane === 'finished' ? 'finished' : (next ? `next ${issueLabel(next)}` : 'active');
        lines.push(`${n}. ${run.title} — ${status}`);
      } else if (item.kind === 'planned') {
        lines.push(`${n}. ${item.title} — planned${item.note ? ` (${item.note})` : ''}`);
      }
      n += 1;
    }
  }
  const side = sideLaneRuns(state);
  if (side.length) {
    lines.push('');
    lines.push('Side lanes (never block the main line):');
    for (const r of side.slice(0, 6)) {
      const next = getNextIssue(r);
      lines.push(`• ${r.title} — ${runProgress(r).label}${next ? `, next ${issueLabel(next)}` : ''}`);
    }
    if (side.length > 6) lines.push(`• +${side.length - 6} more side-lane runs in Runs.`);
  }
  return lines.join('\n');
}

function pullAnswer(state) {
  const summary = computePullSummary(state);
  if (!summary.active.length) return 'Your pull list is empty right now.';
  const lines = [`Pull list — ${summary.total} active item${summary.total === 1 ? '' : 's'} at ${state.settings.store.name}${state.settings.store.city ? `, ${state.settings.store.city}` : ''} (${summary.discountPct}% subscriber discount).`];
  for (const p of summary.active) {
    const label = `${p.title}${p.issueLabel ? ` ${p.issueLabel}` : ''}`;
    const meta = [];
    meta.push(p.status === 'preordered' ? 'preordered' : p.status === 'watch' ? 'watching' : 'on pull');
    if (p.variant) meta.push(p.variant);
    if (p.details) meta.push(p.details);
    if (p.variantWatch) meta.push('variant watch flagged');
    if (p.quantity > 1) meta.push(`${p.quantity} copies`);
    if (p.releaseDate) meta.push(`releases ${formatDate(p.releaseDate)} (${formatRelativeDay(p.releaseDate)})`);
    else meta.push('no release date recorded');
    if (p.checkEveryDays) meta.push(`check every ${p.checkEveryDays} days`);
    if (p.focDate) {
      const d = daysUntil(p.focDate);
      meta.push(`FOC ${formatDate(p.focDate)}${d !== null ? ` (${d < 0 ? `${Math.abs(d)} days ago` : d === 0 ? 'today' : `in ${d} days`})` : ''}`);
    } else if (p.status !== 'preordered') {
      meta.push('FOC not recorded');
    }
    const m = itemPickup(p, summary.discountPct);
    if (m) {
      if (m.basis === 'cover') meta.push(m.quantity > 1
        ? `${m.quantity} × ${money(m.unitPrice)} = ${money(m.cover)} list → pickup ${money(m.pickup)} (saves ${money(m.savings)})`
        : `cover ${money(m.cover)} → pickup ${money(m.pickup)} (saves ${money(m.savings)})`);
      else meta.push(`estimated pickup ${money(m.pickup)} (given estimate; discount not re-applied)`);
    }
    lines.push(`• ${label} — ${meta.join(' · ')}`);
    if (p.note) lines.push(`  ${p.note}`);
  }
  if (summary.pickupKnownCount) lines.push(`Known preorder pickup total: ${money(summary.pickupTotal)}${summary.pickupKnownCount < summary.preorderCount ? ' (some preorders have no price yet)' : ''}.`);
  return lines.join('\n');
}

function shelfAnswer(state) {
  const tbr = state.physicalTbr;
  const pRuns = physicalRuns(state);
  const ownedRuns = pRuns.filter((r) => shelfStatusOfRun(r) === 'owned');
  const arrivingRuns = pRuns.filter((r) => !r.archived && shelfStatusOfRun(r) === 'arriving');
  const archivedPhysical = pRuns.filter((r) => r.archived);
  const ownedItems = tbr.items.filter((i) => i.status === 'owned');
  const arrivingItems = tbr.items.filter((i) => i.status === 'arriving');
  const preorders = state.pullItems.filter((p) => !p.archived && p.status === 'preordered');
  const ownedTotal = ownedRuns.length + (tbr.legacyCount || 0) + ownedItems.length;
  const arrivingPhysical = arrivingRuns.length + arrivingItems.length;
  const lines = [`Physical TBR: ${ownedTotal + arrivingPhysical} books — ${ownedTotal} owned, ${arrivingPhysical} arriving.`];
  if (archivedPhysical.length) lines.push(`Archived physical books kept on the shelf: ${archivedPhysical.map((r) => r.title).join(', ')}.`);
  if (arrivingPhysical) {
    const arr = [
      ...arrivingRuns.map((r) => `${r.title}${r.ownershipLabel ? ` (${r.ownershipLabel})` : ''}`),
      ...arrivingItems.map((i) => `${i.title}${i.arrivalDate ? ` (${formatDate(i.arrivalDate)})` : ''}`)
    ];
    lines.push(`Arriving: ${arr.join(', ')}.`);
  } else {
    lines.push('Nothing is marked arriving on the shelf.');
  }
  if (preorders.length) lines.push(`Preordered pull items arriving separately: ${preorders.map((p) => `${p.title}${p.releaseDate ? ` (${formatDate(p.releaseDate)})` : ''}`).join(', ')}.`);
  if (ownedRuns.length) lines.push(`Owned shelf: ${ownedRuns.slice(0, 8).map((r) => r.title).join(', ')}${ownedRuns.length > 8 ? `, +${ownedRuns.length - 8} more` : ''}.`);
  return lines.join('\n');
}

function statsAnswer(state) {
  const s = computeStats(state);
  const lines = [
    `Reading log: ${s.doneIssues} checked-off issue row${s.doneIssues === 1 ? '' : 's'} across ${s.totalRuns} runs (${s.archivedRuns} archived).`,
    `Finished runs: ${s.finishedRuns} (finished lane or fully checked).`,
    `Tracked progress on runs with rows: ${s.trackedDone} / ${s.trackedTotal}.`,
    `Streak: ${s.currentStreak} day${s.currentStreak === 1 ? '' : 's'} now; longest ${s.longestStreak}.`
  ];
  if (s.completedRunsNoRows > 0) lines.push(`${s.completedRunsNoRows} completed run${s.completedRunsNoRows === 1 ? '' : 's'} tracked as a whole run without issue rows.`);
  if (s.datedChecks === 0) lines.push(`No dated check-offs yet — ${s.legacyChecks} legacy check-offs count in totals but not streaks. Mark an issue done and the streak starts today.`);
  else lines.push(`${s.datedChecks} dated check-off${s.datedChecks === 1 ? '' : 's'} drive the streak and activity chart.`);
  if (s.ratedRuns.length) lines.push(`${s.ratedRuns.length} rated run${s.ratedRuns.length === 1 ? '' : 's'}; average ${s.avgRating.toFixed(1)} / 5.`);
  return lines.join('\n');
}

function trialAnswer(state) {
  const t = state.settings?.trial;
  if (!t) return 'No trial tracked.';
  const days = daysUntil(t.cancelBy);
  let timing = '';
  if (days !== null) {
    if (days > 0) timing = `${days} day${days === 1 ? '' : 's'} left`;
    else if (days === 0) timing = 'cancellation deadline is today';
    else timing = `cancellation deadline passed ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`;
  }
  return `${t.service} trial: ${t.entries} entries · cancel by ${formatDate(t.cancelBy, { year: true })}${timing ? ` (${timing})` : ''}. ${t.active ? 'Still marked active.' : 'Marked inactive.'}${t.note ? `\n${t.note}` : ''}`;
}

function nextAnswer(state) {
  const hero = nextMainRun(state);
  const lines = [];
  if (hero) {
    const next = getNextIssue(hero);
    const p = runProgress(hero);
    lines.push(`Next main line read: ${hero.title} — ${issueLabel(next)} (${p.label} checked).`);
  } else {
    const planned = nextPlannedSequenceItem(state);
    if (planned) lines.push(`Main line is clear. Next planned stop: ${planned.item.title}${planned.item.note ? ` — ${planned.item.note}` : ''}.`);
    else lines.push('Main line is clear right now.');
  }
  const side = sideLaneRuns(state);
  if (side.length) {
    lines.push('Side lanes:');
    for (const r of side.slice(0, 5)) lines.push(`• ${r.title} — ${runProgress(r).label}, next ${issueLabel(getNextIssue(r))}`);
    if (side.length > 5) lines.push(`• +${side.length - 5} more side-lane runs.`);
  }
  const up = upNextRuns(state);
  if (up.length) lines.push(`Up next: ${up.slice(0, 5).map((r) => r.title).join(', ')}${up.length > 5 ? `, +${up.length - 5} more` : ''}.`);
  return lines.join('\n');
}

export function answerQuestion(question, state, opts = {}) {
  const raw = String(question || '').trim();
  const q = norm(raw);
  if (!q) return 'Ask me about your next issue, pull list, progress, shelf or streak.';

  const reader = state.settings?.readerName || 'reader';
  if (/^(hi|hello|hey|yo)\b/.test(q)) return `Hi ${reader}. Ask me what's next, what's on your pull list, your streak, or how far you are in any run.`;

  if (hasAny(q, ['help', 'what can you do', 'commands', 'how do you work'])) {
    return 'I answer from the reading orders loaded on this device. Try:\n• What’s next?\n• Pull list\n• Static status / FOC\n• My streak / reading stats\n• Physical shelf\n• 3W3M trial\n• Deadly Class progress\n• Reading order / AvX\n• Archive\nI never guess at missing data.';
  }

  if (/\b(3w3m|trial|cancel|subscription)\b/.test(q)) return trialAnswer(state);

  if (/\b(archive|archived)\b/.test(q)) {
    const list = archivedRuns(state);
    if (!list.length) return 'Archive is empty. Nothing is archived right now.';
    return `Archive (${list.length}): ${list.map((r) => r.title).join(', ')}. Restore from Runs → Archive.`;
  }

  if (/\b(streak|stats|statistics|reading log|how many|count|finished|progress summary)\b/.test(q) && !/\b(deadly|secret|black|doom|fantastic|bitter|static|vixen|x-men)\b/.test(q)) {
    return statsAnswer(state);
  }

  if (/\b(shelf|physical|tbr|owned|arriving)\b/.test(q) && !/\b(static|vixen)\b/.test(q)) {
    return shelfAnswer(state);
  }

  if (/\b(sequence|reading order|order|spine|avx|avengers vs|side lane|side lanes|side)\b/.test(q) && !/\b(static|vixen)\b/.test(q)) {
    return sequenceAnswer(state);
  }

  if (/\b(pull list|pull|pulls|foc|pickup|pick up|discount|subscriber|beyond comics|variant watch|variant|watch)\b/.test(q) && !/\b(shelf|tbr)\b/.test(q)) {
    const matched = findRuns(state, raw);
    // A named run like "Deadly Class" should answer about the run before pull keywords like "variant".
    if (matched.length && !hasAny(q, ['static', 'vixen', 'pull', 'foc', 'variant', 'pickup', 'pick up', 'discount', 'watch', 'beyond comics'])) return runLine(matched[0], state);
    return pullAnswer(state);
  }

  if (/\b(static|vixen)\b/.test(q)) return pullAnswer(state);

  if (/\b(next|what should i read|up next|read next|main line|today)\b/.test(q)) {
    return nextAnswer(state);
  }

  const matchedRuns = findRuns(state, raw);
  if (matchedRuns.length) {
    return matchedRuns.slice(0, 3).map((r) => runLine(r, state)).join('\n');
  }

  const pullMatch = state.pullItems.find((p) => !p.archived && norm(`${p.title} ${p.issueLabel} ${p.variant}`).includes(q));
  if (pullMatch) return pullAnswer(state);

  const shelfMatch = state.physicalTbr.items.find((i) => norm(i.title).includes(q));
  if (shelfMatch) return shelfAnswer(state);

  const searchTok = tokens(raw);
  if (searchTok.length) {
    const allTitles = [
      ...state.runs.map((r) => r.title),
      ...state.pullItems.map((p) => `${p.title} ${p.issueLabel}`),
      ...state.physicalTbr.items.map((i) => i.title)
    ];
    const found = allTitles.find((t) => norm(t).includes(norm(raw)));
    if (found) return `I found “${found}” in your catalog. Ask for its progress or open its drawer for details.`;
  }

  return 'I can only answer from the live data loaded here, and I couldn’t match that to your runs, pull list, shelf or stats. Try “What’s next?”, “Pull list”, or a series title like “Deadly Class”.';
}

export default answerQuestion;
