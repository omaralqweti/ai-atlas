'use strict';
window.AtlasState = (() => {
  const slots = {
    favorites: ['atlasFavorites'],
    collections: ['atlas-collections'],
    prompts: ['atlasPrompts'],
    comparisons: ['atlasComparisons'],
    learning: ['atlasGuideProgress'],
    preferences: ['lang', 'atlasTheme', 'atlasAlerts', 'atlasMetrics', 'atlasHistoryOn', 'atlasAvatar'],
    activity: ['atlasHistory', 'atlasRead']
  };
  let owner = '', client = null, timer, run = null, last = 'guest';
  const conflicts = new Set();
  const slotFor = key => key.startsWith('atlas-flow:') ? 'learning' : Object.keys(slots).find(slot => slots[slot].includes(key));
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    put(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
  };
  const recordKey = (uid, slot) => 'atlas:account:' + uid + ':' + slot;
  function record(uid, slot) {
    try {
      const data = JSON.parse(storage.get(recordKey(uid, slot)));
      if (data && Number.isSafeInteger(data.revision) && data.values && typeof data.values === 'object') return data;
    } catch {}
    return { revision: 0, values: {}, dirty: false };
  }
  function remoteValues(slot, data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([k,v]) => slotFor(k) === slot && typeof v === 'string' && v.length <= 46000));
  }
  function get(key) {
    const slot = slotFor(key);
    return owner && slot ? record(owner, slot).values[key] ?? null : storage.get(key);
  }
  function signal(change = false) {
    window.dispatchEvent(new CustomEvent('atlas:sync', {detail:{change}}));
  }
  function schedule() {
    clearTimeout(timer);
    if (owner && navigator.onLine !== false) timer = setTimeout(() => synchronize(), 1300);
  }
  function put(key, value) {
    const slot = slotFor(key);
    if (!owner || !slot) return storage.put(key, value);
    const item = record(owner, slot);
    if (item.values[key] === value) return true;
    item.values[key] = value;
    if (new Blob([JSON.stringify(item.values)]).size > 46000) { last='full'; signal(); return false; }
    item.dirty = true;
    if (!storage.put(recordKey(owner, slot), JSON.stringify(item))) { last='full'; signal(); return false; }
    last = 'pending';
    schedule();
    signal();
    return true;
  }
  async function cycle(uid) {
    last='working'; signal();
    try {
      const read = await client.rpc('atlas_state_read');
      if (owner !== uid) return;
      if (read.error) throw read.error;
      let changed=false;
      for (const slot of Object.keys(slots)) {
        if (owner !== uid) return;
        const local = record(uid, slot);
        const remote = read.data?.[slot];
        const revision = remote?.revision || 0;
        if (!local.dirty) {
          if (revision !== local.revision) {
            if (!storage.put(recordKey(uid,slot), JSON.stringify({revision, values:remoteValues(slot,remote?.value), dirty:false}))) throw Error('storage_full');
            changed=true;
          }
          conflicts.delete(slot);
          continue;
        }
        if (revision !== local.revision) { conflicts.add(slot); continue; }
        const written = await client.rpc('atlas_state_write',{p_slot:slot,p_value:local.values,p_revision:revision});
        if (owner !== uid) return;
        if (written.error) {
          if (written.error.message?.includes('version_conflict')) { conflicts.add(slot); continue; }
          throw written.error;
        }
        const current = record(uid,slot);
        current.dirty = JSON.stringify(current.values) !== JSON.stringify(local.values);
        current.revision = written.data;
        if (!storage.put(recordKey(uid,slot), JSON.stringify(current))) throw Error('storage_full');
        conflicts.delete(slot);
        if (current.dirty) schedule();
      }
      if (owner === uid) { last = conflicts.size ? 'conflict' : 'ready'; signal(changed); }
    } catch (e) {
      if (owner === uid) { last = e.message==='storage_full' ? 'full' : 'offline'; signal(); }
    }
  }
  function synchronize() {
    if (!owner || !client) return Promise.resolve();
    if (run) return run;
    const uid=owner;
    const current=cycle(uid).finally(()=>{if (run === current) run=null;});
    run=current;
    return current;
  }
  function account(id, db) {
    client=db;
    if ((id || '')===owner) return;
    clearTimeout(timer); run=null; conflicts.clear(); owner=id||''; last=owner?'pending':'guest';
    signal(true); if(owner) synchronize();
  }
  async function resolve(slot, keepDevice) {
    if (!owner || !conflicts.has(slot)) return;
    const uid=owner, response=await client.rpc('atlas_state_read');
    if (owner!==uid || response.error) return;
    const remote=response.data?.[slot];
    const item=record(uid,slot);
    item.revision=remote?.revision || 0;
    if (!keepDevice) { item.values=remoteValues(slot,remote?.value); item.dirty=false; }
    if (!storage.put(recordKey(uid,slot),JSON.stringify(item))) {last='full';signal();return;}
    conflicts.delete(slot); signal(true); await synchronize();
  }
  function guestFavorites() {
    try { const list=JSON.parse(storage.get('atlasFavorites')||'[]'); return Array.isArray(list) ? list.filter(x=>typeof x==='string') : []; } catch {return [];}
  }
  function exported() {
    const data={};
    for (const [slot,fixed] of Object.entries(slots)) {
      if (owner) data[slot]=record(owner,slot).values;
      else {
        data[slot]={};
        for (const key of fixed) if (get(key)!==null) data[slot][key]=get(key);
        if (slot==='learning') {
          try { for (const key of Object.keys(localStorage)) if (/^atlas-flow:[a-z-]+:\d+$/.test(key)) data[slot][key]=get(key); } catch {}
        }
      }
    }
    return data;
  }
  window.addEventListener('online',schedule);
  window.addEventListener('focus',()=>{if(owner) schedule();});
  window.addEventListener('storage',e=>{if(owner && e.key?.startsWith('atlas:account:'+owner+':')) signal(true);});
  function eraseLocal(uid) {
    if(!uid || uid!==owner)return;
    clearTimeout(timer);
    try {for(const slot of Object.keys(slots))localStorage.removeItem(recordKey(uid,slot));}catch{}
  }
  return {get,put,account,synchronize,resolve,guestFavorites,exported,eraseLocal,
    status:()=>last, conflicts:()=>[...conflicts]};
})();
