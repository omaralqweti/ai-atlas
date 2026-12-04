'use strict';

const atlasPricing = {
  chatgpt: ['20', 'https://chatgpt.com/pricing/', 'Plus', true, '2026-12-02'],
  claude: ['20', 'https://claude.com/pricing', 'Pro', true, '2026-12-02'],
  'github-copilot': ['10', 'https://github.com/features/copilot/plans', 'Pro', true, '2026-12-02'],
  midjourney: ['10', 'https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans', 'Basic', false, '2026-12-02'],
  runway: ['15', 'https://runway.com/pricing', 'Standard', true, '2026-12-04',
    'تشمل الخطة المجانية 125 رصيدًا لمرة واحدة، مع وصول محدود إلى النماذج.',
    'The free plan includes 125 one-time credits and limited model access.']
};

if (typeof module === 'object') module.exports = { atlasPricing };
