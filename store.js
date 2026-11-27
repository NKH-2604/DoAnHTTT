const KEY_RE = /^[A-Za-z0-9_]{1,64}$/;

const str = (v, n) => String(v ?? '').slice(0, n);
const int = v => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const num = (v, d) => (v !== '' && v !== null && Number.isFinite(Number(v)) ? Number(v) : d);
const date = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const time = v => (/^\d{2}:\d{2}$/.test(v) ? `${v}:00` : null);
const hhmm = v => (v ? String(v).slice(0, 5) : '');
const text = v => str(v, 65000);

const IGNORED = new Set([
  'timetableNextId', 'timetableNextTaskId', 'timetableNextCourseId',
  'timetableNextNoteId', 'timetableNextDocId',
]);

const withId = {
  timetableEvents: {
    table: 'events',
    cols: ['id', 'title', 'description', 'event_date', 'start_time', 'end_time', 'color', 'series_id', 'review_for'],
    next: 'timetableNextId',
    row: (o, ctx) => {
      const id = int(o.id), d = date(o.date), s = time(o.start), e = time(o.end);
      if (!id || !d || !s || !e) return null;
      const exam = int(o.reviewFor);
      return [id, str(o.title, 255), text(o.description), d, s, e, str(o.bg, 20) || '#C6DEF1',
        o.seriesId ? str(o.seriesId, 40) : null, exam && ctx.exams.has(exam) ? exam : null];
    },
    obj: r => {
      const o = { id: r.id, title: r.title, description: r.description || '', date: r.event_date,
        start: hhmm(r.start_time), end: hhmm(r.end_time), bg: r.color };
      if (r.series_id) o.seriesId = r.series_id;
      if (r.review_for) o.reviewFor = r.review_for;
      return o;
    },
  },
  timetableTasks: {
    table: 'tasks',
    cols: ['id', 'title', 'description', 'due_date', 'due_time', 'subject', 'priority', 'estimate_hours', 'color', 'completed', 'done_at'],
    next: 'timetableNextTaskId',
    row: o => {
      const id = int(o.id);
      if (!id) return null;
      return [id, str(o.text, 255), text(o.description), date(o.date), time(o.time), str(o.subject, 100),
        ['high', 'mid', 'low'].includes(o.priority) ? o.priority : 'mid',
        Math.min(999, Math.max(0, num(o.estimate, 0))), str(o.color, 20) || '#C6DEF1',
        o.completed ? 1 : 0, date(o.doneAt)];
    },
    obj: r => {
      const o = { id: r.id, text: r.title, date: r.due_date || '', time: hhmm(r.due_time),
        description: r.description || '', color: r.color, subject: r.subject, priority: r.priority,
        estimate: Number(r.estimate_hours), completed: !!r.completed };
      if (r.done_at) o.doneAt = r.done_at;
      return o;
    },
  },
  timetableCourses: {
    table: 'courses',
    cols: ['id', 'name', 'credits', 'score'],
    next: 'timetableNextCourseId',
    row: o => {
      const id = int(o.id);
      if (!id) return null;
      const score = num(o.score, null);
      return [id, str(o.name, 150), Math.min(255, Math.max(0, Math.round(num(o.credits, 0)))),
        score === null ? null : Math.min(99, Math.max(0, score))];
    },
    obj: r => ({ id: r.id, name: r.name, credits: r.credits, score: r.score === null ? null : Number(r.score) }),
  },
  timetableNotes: {
    table: 'notes',
    cols: ['id', 'title', 'content', 'color'],
    next: 'timetableNextNoteId',
    row: o => {
      const id = int(o.id);
      return id ? [id, str(o.title, 255), text(o.content), str(o.color, 20) || '#C6DEF1'] : null;
    },
    obj: r => ({ id: r.id, title: r.title, content: r.content || '', color: r.color }),
  },
  timetableDocs: {
    table: 'documents',
    cols: ['id', 'title', 'subject', 'link', 'description', 'file_name', 'file_data', 'color'],
    next: 'timetableNextDocId',
    chunk: 1,
    row: o => {
      const id = int(o.id);
      if (!id) return null;
      return [id, str(o.title, 255), str(o.subject, 100), str(o.link, 1000), text(o.description),
        str(o.fileName, 255), o.fileData ? String(o.fileData) : '', str(o.color, 20)];
    },
    obj: r => ({ id: r.id, title: r.title, subject: r.subject, link: r.link, description: r.description || '',
      fileData: r.file_data || '', fileName: r.file_name, color: r.color }),
  },
  timetableExams: {
    table: 'exams',
    cols: ['id', 'name', 'exam_date'],
    row: o => {
      const id = int(o.id), d = date(o.date);
      return id && d ? [id, str(o.name, 100), d] : null;
    },
    obj: r => ({ id: r.id, name: r.name, date: r.exam_date }),
  },
};

const UPSERT_ORDER = ['timetableExams', 'timetableEvents', 'timetableTasks', 'timetableCourses', 'timetableNotes', 'timetableDocs'];
const DELETE_ORDER = ['timetableEvents', 'timetableExams', 'timetableTasks', 'timetableCourses', 'timetableNotes', 'timetableDocs'];

const appendOnly = {
  studySessions: {
    table: 'study_sessions',
    cols: ['study_date', 'minutes', 'subject'],
    row: o => {
      const d = date(o.date);
      return d ? [d, Math.min(65535, Math.max(0, Math.round(num(o.minutes, 0)))), str(o.subject, 100)] : null;
    },
    obj: r => ({ date: r.study_date, minutes: r.minutes, subject: r.subject }),
  },
  timetableLogs: {
    table: 'activity_logs',
    cols: ['log_time', 'action', 'details'],
    row: o => {
      const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(String(o.time || ''));
      const t = m ? `${m[3]}-${m[2]}-${m[1]} ${m[4]}:${m[5]}:00` : new Date().toISOString().slice(0, 19).replace('T', ' ');
      return [t, str(o.action, 30), str(o.details, 500)];
    },
    obj: r => {
      const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(r.log_time);
      return { time: `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}`, action: r.action, details: r.details };
    },
  },
};

const ALL_KEYS = [...Object.keys(withId), ...Object.keys(appendOnly), 'dayColors'];

const parse = (k, v) => {
  let x;
  try { x = JSON.parse(v); } catch { throw Object.assign(new Error(`JSON lỗi: ${k}`), { status: 400 }); }
  const wantObject = k === 'dayColors';
  if (wantObject ? (typeof x !== 'object' || Array.isArray(x) || !x) : !Array.isArray(x)) {
    throw Object.assign(new Error(`Dữ liệu sai dạng: ${k}`), { status: 400 });
  }
  return x;
};

const bulkInsert = async (conn, sql, rows, chunk = 100) => {
  for (let i = 0; i < rows.length; i += chunk) await conn.query(sql, [rows.slice(i, i + chunk)]);
};

const clearKey = async (conn, uid, k) => {
  if (withId[k]) return conn.query(`DELETE FROM ${withId[k].table} WHERE user_id = ?`, [uid]);
  if (appendOnly[k]) return conn.query(`DELETE FROM ${appendOnly[k].table} WHERE user_id = ?`, [uid]);
  if (k === 'dayColors') return conn.query('DELETE FROM day_colors WHERE user_id = ?', [uid]);
  return conn.query('DELETE FROM settings WHERE user_id = ? AND name = ?', [uid, k]);
};

const applyChanges = async (conn, uid, set, remove, replace) => {
  const clear = new Set(remove);
  if (replace) {
    ALL_KEYS.forEach(k => { if (!(k in set)) clear.add(k); });
    const [names] = await conn.query('SELECT name FROM settings WHERE user_id = ?', [uid]);
    names.forEach(r => { if (!(r.name in set)) clear.add(r.name); });
  }
  for (const k of clear) if (!(k in set) && !IGNORED.has(k)) await clearKey(conn, uid, k);

  const parsed = {};
  for (const k of Object.keys(set)) if (ALL_KEYS.includes(k)) parsed[k] = parse(k, set[k]);

  const ctx = { exams: new Set() };
  if (parsed.timetableExams) {
    ctx.exams = new Set(parsed.timetableExams.map(o => int(o.id)).filter(Boolean));
  } else {
    const [r] = await conn.query('SELECT id FROM exams WHERE user_id = ?', [uid]);
    ctx.exams = new Set(r.map(x => x.id));
  }

  const keep = {};
  for (const k of UPSERT_ORDER) {
    if (!parsed[k]) continue;
    const spec = withId[k];
    const byId = new Map();
    parsed[k].forEach(o => {
      const r = o && typeof o === 'object' ? spec.row(o, ctx) : null;
      if (r) byId.set(r[0], r);
    });
    keep[k] = [...byId.keys()];
    const cols = ['user_id', ...spec.cols];
    const update = spec.cols.slice(1).map(c => `${c} = VALUES(${c})`).join(', ');
    await bulkInsert(conn,
      `INSERT INTO ${spec.table} (${cols.join(', ')}) VALUES ? ON DUPLICATE KEY UPDATE ${update}`,
      [...byId.values()].map(r => [uid, ...r]), spec.chunk || 100);
  }
  for (const k of DELETE_ORDER) {
    if (!keep[k]) continue;
    const t = withId[k].table;
    if (keep[k].length) await conn.query(`DELETE FROM ${t} WHERE user_id = ? AND id NOT IN (?)`, [uid, keep[k]]);
    else await conn.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]);
  }

  for (const k of Object.keys(appendOnly)) {
    if (!parsed[k]) continue;
    const spec = appendOnly[k];
    await conn.query(`DELETE FROM ${spec.table} WHERE user_id = ?`, [uid]);
    const rows = parsed[k].map(o => (o && typeof o === 'object' ? spec.row(o) : null)).filter(Boolean);
    await bulkInsert(conn, `INSERT INTO ${spec.table} (user_id, ${spec.cols.join(', ')}) VALUES ?`, rows.map(r => [uid, ...r]), 500);
  }

  if (parsed.dayColors) {
    await conn.query('DELETE FROM day_colors WHERE user_id = ?', [uid]);
    const rows = Object.entries(parsed.dayColors)
      .filter(([i]) => /^[0-6]$/.test(i))
      .map(([i, c]) => [uid, Number(i), str(c, 20)]);
    await bulkInsert(conn, 'INSERT INTO day_colors (user_id, day_index, color) VALUES ?', rows);
  }

  const rows = Object.keys(set)
    .filter(k => !ALL_KEYS.includes(k) && !IGNORED.has(k))
    .map(k => [uid, k, String(set[k])]);
  await bulkInsert(conn, 'INSERT INTO settings (user_id, name, value) VALUES ? ON DUPLICATE KEY UPDATE value = VALUES(value)', rows, 20);
};

const readAll = async (pool, uid) => {
  const data = {};
  for (const [k, spec] of Object.entries(withId)) {
    const [rows] = await pool.query(`SELECT * FROM ${spec.table} WHERE user_id = ? ORDER BY id`, [uid]);
    if (!rows.length) continue;
    data[k] = JSON.stringify(rows.map(spec.obj));
    if (spec.next) data[spec.next] = String(rows[rows.length - 1].id + 1);
  }
  for (const [k, spec] of Object.entries(appendOnly)) {
    const [rows] = await pool.query(`SELECT * FROM ${spec.table} WHERE user_id = ? ORDER BY id`, [uid]);
    if (rows.length) data[k] = JSON.stringify(rows.map(spec.obj));
  }
  const [colors] = await pool.query('SELECT day_index, color FROM day_colors WHERE user_id = ?', [uid]);
  if (colors.length) data.dayColors = JSON.stringify(Object.fromEntries(colors.map(r => [r.day_index, r.color])));
  const [settings] = await pool.query('SELECT name, value FROM settings WHERE user_id = ?', [uid]);
  settings.forEach(r => { data[r.name] = r.value; });
  return data;
};

module.exports = { KEY_RE, IGNORED, applyChanges, readAll };
