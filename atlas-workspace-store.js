export function createWorkspaceStore(projectKey, normalize, maxProjects) {
  const migrationKey = projectKey + ':indexed';
  let connection;
  const clean = value => {
    const projects = [];
    if (!Array.isArray(value)) return projects;
    const seen = new Set();
    for (const row of value) {
      if (!row || typeof row.id !== 'string' || !row.id || seen.has(row.id)) continue;
      const plan = normalize(row.plan);
      if (!plan) continue;
      seen.add(row.id);
      projects.push({ id: row.id, plan, revision: typeof row.revision === 'string' ? row.revision : '' });
      if (projects.length >= maxProjects) break;
    }
    return projects;
  };

  function legacy() {
    const saved = localStorage.getItem(projectKey);
    if (!saved) return [];
    try { return clean(JSON.parse(saved)); } catch { return []; }
  }

  function open() {
    connection ??= new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) throw new DOMException('IndexedDB unavailable', 'NotSupportedError');
      const request = indexedDB.open('atlas-workspace', 1);
      let blocked = false;
      request.onupgradeneeded = () => request.result.createObjectStore('projects');
      request.onblocked = () => {
        blocked = true;
        reject(new Error('Workspace database is blocked'));
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) { db.close(); return; }
        db.onversionchange = () => { db.close(); connection = undefined; };
        resolve(db);
      };
    }).catch(error => { connection = undefined; throw error; });
    return connection;
  }

  async function use(change) {
    let db;
    try { db = await open(); }
    catch (error) {
      if (!['NotSupportedError', 'SecurityError'].includes(error.name) || localStorage.getItem(migrationKey)) throw error;
      const rows = legacy();
      const result = change ? change(rows) : rows;
      if (change) localStorage.setItem(projectKey, JSON.stringify(result));
      return result;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readwrite');
      const records = tx.objectStore('projects');
      const request = records.get('workflows');
      let value, failure;
      tx.oncomplete = () => {
        try { localStorage.setItem(migrationKey, '1'); } catch { /* Some browsers deny Web Storage. */ }
        resolve(value);
      };
      tx.onabort = () => reject(failure || tx.error || new Error('Workspace transaction aborted'));
      request.onsuccess = () => {
        try {
          // Imports old records only if the IndexedDB snapshot does not exist.
          const previous = request.result;
          const rows = previous === undefined
            ? (localStorage.getItem(migrationKey) ? [] : legacy())
            : clean(previous);
          value = change ? change(rows) : rows;
          if (previous === undefined || change) records.put(value, 'workflows');
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  }

  function find(rows, id, expected) {
    const position = rows.findIndex(row => row.id === id);
    if (expected === null ? position !== -1 : position === -1 || rows[position].revision !== expected) {
      const error = new Error('Workflow changed');
      error.code = 'conflict';
      throw error;
    }
    return position;
  }

  return {
    load: () => use(),
    save(id, plan, revision) {
      return use(rows => {
        const position = find(rows, id, revision);
        const record = { id, plan, revision: crypto.randomUUID() };
        if (position >= 0) rows[position] = record;
        else if (rows.length < maxProjects) rows.unshift(record);
        else {
          const error = new Error('Workspace project limit');
          error.code = 'limit';
          throw error;
        }
        return rows;
      });
    },
    async remove(id, revision) {
      const value = await use(rows => {
        rows.splice(find(rows, id, revision), 1);
        return rows;
      });
      try {
        if (localStorage.getItem(migrationKey)) {
          const saved = JSON.parse(localStorage.getItem(projectKey) || '[]');
          if (Array.isArray(saved)) localStorage.setItem(projectKey, JSON.stringify(saved.filter(row => row?.id !== id)));
        }
      } catch { /* The IndexedDB deletion has already committed. */ }
      return value;
    }
  };
}
