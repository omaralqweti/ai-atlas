'use strict';

const atlasPricing = {
  'adobe-firefly': ['9.99', 'https://www.adobe.com/products/firefly/plans.html?akamaiLocale=us', 'Standard', true, '2026-12-05',
    'الخطة المجانية تتيح عددًا محدودًا من عمليات توليد الصور والفيديو يوميًا.',
    'The free plan offers limited daily image and video generations.'],
  chatgpt: ['20', 'https://chatgpt.com/pricing/', 'Plus', true, '2026-12-02'],
  claude: ['20', 'https://claude.com/pricing', 'Pro', true, '2026-12-02'],
  'github-copilot': ['10', 'https://github.com/features/copilot/plans', 'Pro', true, '2026-12-04',
    'تتيح الخطة المجانية 2,000 إكمال للكود شهريًا.',
    'Copilot Free includes 2,000 code completions per month.'],
  midjourney: ['10', 'https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans', 'Basic', false, '2026-12-02'],
  pika: ['10', 'https://pika.art/pricing', 'Starter', null, '2026-12-04',
    'توجد خطة بلا اشتراك. راجع رصيد التوليد المتاح قبل البدء، إذ قد تحتاج إلى شراء رصيد.',
    'A plan without a subscription is available. Check your generation credits before starting, as a top-up may be needed.'],
  runway: ['15', 'https://runway.com/pricing', 'Standard', true, '2026-12-04',
    'تشمل الخطة المجانية 125 رصيدًا لمرة واحدة، مع وصول محدود إلى النماذج.',
    'The free plan includes 125 one-time credits and limited model access.']
};

if (typeof module === 'object') module.exports = { atlasPricing };
