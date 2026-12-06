/** REQ-019: đổi nội dung 1 việc trong checklist — giữ nguyên trạng thái đã tick, người lo, phạm vi */
export const CHECK_ITEM_MAX = 120;
export function renameCheckItem(items, id, text) {
  const v = String(text || '').trim().slice(0, CHECK_ITEM_MAX);
  if (!v) return null; // để trống → không lưu (muốn xoá thì dùng nút ✕)
  let changed = false;
  const next = (items || []).map((x) => {
    if (x.id !== id || x.text === v) return x;
    changed = true;
    return { ...x, text: v };
  });
  return changed ? next : null;
}

/**
 * REQ-033: due day of a checklist item. `due` is 'before' (before the trip) or a YYYY-MM-DD date.
 * tripDays() lists the trip's days so the picker can offer "Day 1 · 10/11", "Day 2 · 11/11"…
 */
export function tripDays(start, end, max = 60) {
  if (!start) return [];
  const out = [];
  const d = new Date(`${start}T00:00:00Z`);
  const stop = new Date(`${end || start}T00:00:00Z`);
  for (let i = 1; d <= stop && i <= max; i++) {
    out.push({ day: i, date: d.toISOString().slice(0, 10) });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Set (or clear with null / '') the due day of one item; returns the new item list */
export function setItemDue(items, id, due) {
  return (items || []).map((x) => {
    if (x.id !== id) return x;
    const { due: _old, ...rest } = x; // eslint-disable-line no-unused-vars
    return due ? { ...rest, due } : rest;
  });
}

/** 'overdue' | 'today' | '' for an item that is not done yet (a 'before' item is due on the first trip day) */
export function dueStatus(due, done, today, tripStart) {
  if (!due || done) return '';
  const date = due === 'before' ? tripStart : due;
  if (!date) return '';
  if (due === 'before') return today >= date ? 'overdue' : '';
  return date < today ? 'overdue' : date === today ? 'today' : '';
}

/** Which trip day a due date falls on (0 when outside the trip) */
export const dueDayNumber = (due, start, end) => {
  const days = tripDays(start, end);
  return days.find((x) => x.date === due)?.day || 0;
};

/**
 * Bug #108 / #104: names of the people who ticked an "everyone ticks" item, counting only current trip members
 * (a tick stays stored when someone leaves the trip). With no member list every tick counts.
 */
export function memberTicks(doneMap, memberIds = []) {
  const ids = memberIds || [];
  return Object.entries(doneMap || {})
    .filter(([uid, name]) => name && (!ids.length || ids.includes(uid)))
    .map(([, name]) => name);
}

/**
 * REQ-064…REQ-070: a Guide's text split into points (the bullet list on the Guide page). Moved here from Guide.jsx so
 * the page and the "+ Checklist" logic split the text the same way.
 */
export function guidePoints(key, text) {
  if (!text) return [];
  let parts;
  if (text.includes(' · ')) parts = text.split(' · ');
  else if (key === 'places') parts = text.split(/(?<=\)),\s+/);
  else parts = text.split(/(?<=[.;!?])\s+(?=[\p{Lu}*[(])/u);
  return parts.map((x) => x.trim().replace(/;$/, '')).filter(Boolean);
}

/** Sections whose points are things to prepare or do; the others (season, food, places …) are reading only */
export const GUIDE_CHECK_SECTIONS = ['visa', 'money', 'power', 'transport'];

/** A point as plain text: links and bold marks removed (the button's accessible name, REQ-070) */
export const guidePlainText = (point) =>
  String(point || '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** The checklist text of a point: plain text cut to the item limit (REQ-064) */
export const guideItemText = (point) => guidePlainText(point).slice(0, CHECK_ITEM_MAX);

/** Stable id of one suggestion; kept on the item as `src`, so a renamed item is still recognised (REQ-066) */
export const guideItemKey = (cc, section, index) => `guide:${cc}:${section}:${index}`;

/** true when one of the trip's checklists already has an item from this suggestion */
export const hasGuideItem = (lists, key) => (lists || []).some((l) => (l.items || []).some((x) => x.src === key));

/**
 * Where a Guide suggestion goes on a trip (REQ-064, REQ-066):
 * { duplicate: true } | { listId, items } (append to the first shared "before" list) | { listId: null, items } (create one)
 */
export function planGuideAdd(lists, { key, text, id }) {
  if (hasGuideItem(lists, key)) return { duplicate: true };
  const item = { id, text: guideItemText(text), scope: 'shared', done: false, doneBy: null, doneMap: {}, src: key };
  const target = (lists || []).find((l) => l.scope === 'shared' && (l.phase || 'before') === 'before');
  return target ? { listId: target.id, items: [...(target.items || []), item] } : { listId: null, items: [item] };
}

/**
 * Saves one Guide suggestion on a trip's checklist (REQ-064, REQ-066). Returns 'added' or 'duplicate'; any failure
 * (offline, the store refusing the write) throws before or instead of the one write, so nothing is half-saved.
 */
export async function addGuideSuggestion(api, user, tripId, { key, text, id, listTitle, online = true }) {
  if (!online) throw new Error('offline');
  const plan = planGuideAdd(await api.getChecklists(tripId, user.uid), { key, text, id });
  if (plan.duplicate) return 'duplicate';
  if (plan.listId) await api.updateChecklist(tripId, plan.listId, { items: plan.items });
  else await api.addChecklist(user, tripId, { title: listTitle, phase: 'before', scope: 'shared', items: plan.items });
  return 'added';
}
