'use strict';

const atlasIntelligence = (() => {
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

  return { graph, intent, named, signal };
})();

if (typeof module !== 'undefined') module.exports = atlasIntelligence;
