'use strict';

// Original Atlas graphics describe each tool's purpose.
const atlasCoverArt = (() => {
  const pieces = {
    chatgpt: ['#63e5b1', '#199d84', 'orbit'],
    claude: ['#ffc78f', '#c26849', 'pages'],
    canva: ['#87f0ff', '#9e74ff', 'collage'],
    'microsoft-copilot': ['#abd8ff', '#ad7cff', 'ribbon'],
    'le-chat': ['#ffc178', '#eb6855', 'bubble'],
    poe: ['#f4c6ff', '#9558da', 'prism'],
    deepseek: ['#86b9ff', '#346bf2', 'wave'],
    scite: ['#a4efe2', '#358c81', 'quote'],
    scispace: ['#b0d0ff', '#5b7bde', 'paper'],
    midjourney: ['#ffd0b1', '#5752b9', 'dunes'],
    'leonardo-ai': ['#ffc5f1', '#a162da', 'flare'],
    freepik: ['#89deff', '#2774cc', 'tiles'],
    nightcafe: ['#f4ce88', '#6850ac', 'moon'],
    replit: ['#ffbb87', '#f26d3e', 'terminal'],
    lovable: ['#ffc8dc', '#aa87ff', 'heart'],
    quillbot: ['#9aebb4', '#348b55', 'quill'],
    gamma: ['#b8afff', '#7955e5', 'slides'],
    looka: ['#a8e2ff', '#68a1ff', 'mark'],
    quizlet: ['#c6caff', '#6973ed', 'cards'],
    mathway: ['#a6dfff', '#439ec7', 'grid'],
    'julius-ai': ['#b0eed9', '#399e8e', 'dots'],
    tableau: ['#ffd7a2', '#647ed1', 'crosses'],
    dataiku: ['#94e8d1', '#367b8a', 'dots'],
    huggingchat: ['#ffd16f', '#c88443', 'bubble'],
    krea: ['#e3c6ff', '#8360b8', 'flare'],
    make: ['#e3b5ff', '#9958ca', 'orbit'],
    'semantic-scholar': ['#fee488', '#9f7e39', 'paper'],
    'power-bi': ['#ffe197', '#cf891f', 'bars']
  };
  const defaults = {
    Chat: 'orbit', Research: 'paper', Images: 'dunes', Video: 'slides',
    Code: 'terminal', Writing: 'quill', Audio: 'wave', Design: 'collage',
    Productivity: 'tiles', Learning: 'cards', Data: 'bars'
  };

  return tool => {
    const hash = [...tool.id].reduce((value, character) => (Math.imul(value, 31) + character.charCodeAt(0)) >>> 0, 0);
    const hue = [165, 190, 210, 237, 261, 289, 33][hash % 7];
    const [light, color, kind] = Object.hasOwn(pieces, tool.id) ? pieces[tool.id] :
      [`hsl(${hue} 75% 78%)`, `hsl(${hue} 52% 43%)`, Object.hasOwn(defaults, tool.category) ? defaults[tool.category] : 'orbit'];
    const art = el('div');
    art.className = 'atlas-art';
    art.dataset.art = kind;
    art.style.setProperty('--art-position', [45, 54, 63, 72][hash % 4] + '%');
    art.style.setProperty('--art-light', light);
    art.style.setProperty('--art-color', color);
    const symbol = el('span');
    symbol.className = 'atlas-art-symbol';
    symbol.setAttribute('aria-hidden', 'true');
    const label = el('span', t('غلاف توضيحي', 'Illustrative cover'));
    label.className = 'atlas-art-label';
    art.append(symbol, label);
    return art;
  };
})();
