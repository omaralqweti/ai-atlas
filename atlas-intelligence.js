'use strict';

const atlasIntelligence = (() => {
  function mergeCatalog(snapshot, remote, previous = snapshot) {
    if (!Array.isArray(remote) || !remote.length) return snapshot;
    const cached = new Map(previous.map(tool => [tool.id, tool]));
    const published = new Map(snapshot.filter(tool => tool.verification).map(tool => [tool.id, tool]));
    const fields = ['name', 'url', 'category', 'category_ar', 'focus', 'description_ar', 'pricing', 'created_at'];
    const urlKey = value => {
      try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.username || url.password) return '';
        return url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/$/, '');
      } catch { return ''; }
    };
    const merged = new Map();
    const urls = new Set();
    for (const row of remote) {
      const key = urlKey(row?.url);
      if (!row || typeof row.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) ||
          typeof row.name !== 'string' || !row.name.trim() || !key || merged.has(row.id)) continue;
      const release = published.get(row.id);
      const same = release && fields.slice(0, 6).every(field => release[field] === row[field]);
      const old = cached.get(row.id);
      const extras = same ? release.verification : undefined;
      const unchanged = old && old.verification === extras && fields.every(field => old[field] === row[field]);
      merged.set(row.id, unchanged ? old : { ...row, verification: extras, focus_ar: same ? release.focus_ar : undefined,
        description_en: same ? release.description_en : undefined });
      urls.add(key);
    }
    if (!merged.size) return snapshot;
    for (const tool of published.values()) {
      if (!merged.has(tool.id) && !urls.has(urlKey(tool.url))) merged.set(tool.id, tool);
    }
    return [...merged.values()];
  }

  function graph(catalog, facts) {
    const nodes = new Map();
    const categories = new Map();
    for (const tool of catalog) {
      const data = facts(tool);
      const node = { tool, ...data, tasks: new Set(data.tasks) };
      nodes.set(tool.id, node);
      if (!categories.has(tool.category)) categories.set(tool.category, []);
      categories.get(tool.category).push(node);
    }
    function related(id, freeOnly = false) {
      const source = nodes.get(id);
      if (!source) return [];
      return categories.get(source.tool.category)
        .filter(node => node !== source && (!freeOnly || node.price?.[3] === true))
        .map(node => ({
          node, tasks: [...node.tasks].filter(task => source.tasks.has(task)),
          sameFocus: source.tool.focus === node.tool.focus
        }))
        .sort((a,b) => b.tasks.length - a.tasks.length || Number(b.sameFocus) - Number(a.sameFocus) ||
          a.node.tool.name.localeCompare(b.node.tool.name));
    }
    return { nodes, categories, related };
  }

  function intent(query) {
    const text = query.trim().toLowerCase().replace(/[أإآ]/g, 'ا');
    if (/قارن|مقارنه|مقارنة|\bcompare\b|\bversus\b/.test(text)) return 'compare';
    if (/بديل|بدائل|\balternative(s)?\b/.test(text)) return 'alternatives';
    if (/برومبت|\bprompt\b/.test(text)) return 'prompt';
    if (/مفضل|\bfavou?rite(s)?\b/.test(text)) return 'favorite';
    if (/خطة|خطه|\bworkflow\b|\bplan\b/.test(text)) return 'mission';
    if (/احفظ|مشروعي|\b(save|project)\b/.test(text)) return 'project';
    return 'find';
  }

  function named(query, catalog) {
    const normalized = query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
    return catalog.filter(tool => {
      const name = tool.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      return name.length >= 3 && (' ' + normalized + ' ').includes(' ' + name + ' ');
    });
  }

  function signal(keyword, semantic) {
    return keyword + Math.max(0, ((semantic ?? 0) - .82) * 125);
  }

  return { graph, intent, named, signal, mergeCatalog };
})();

if (typeof module !== 'undefined') module.exports = atlasIntelligence;
