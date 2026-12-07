'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const tools = require('../../tools.json');
const content = import('../../atlas-learning-content.js');

test('bilingual courses reference existing profiles and have complete exercises', async () => {
  const { courses } = await content;
  const ids = new Set(tools.map(tool => tool.id));
  const bilingual = pair => pair.length === 2 && /\p{Script=Arabic}/u.test(pair[0]) && /[a-z]/i.test(pair[1]);
  assert.equal(new Set(courses.map(course => course.id)).size, courses.length);
  for (const course of courses) {
    assert.ok(bilingual(course.title));
    assert.equal(course.tasks.length, 3);
    assert.ok(course.tasks.every(bilingual));
    assert.ok(course.tools.every(id => ids.has(id)), course.id);
    assert.ok([0, 1].includes(course.quiz[3]));
    assert.ok(course.quiz.filter((_, i) => i !== 3).every(bilingual));
  }
});

test('authored prompts have unique titles, fields and bilingual bodies', async () => {
  const { supplementalPrompts, promptVariables } = await content;
  assert.ok(supplementalPrompts.length >= 94);
  for (const index of [2, 3]) assert.equal(new Set(supplementalPrompts.map(row => row[index])).size, supplementalPrompts.length);
  for (const [ar, en, arName, enName, arBody, enBody] of supplementalPrompts) {
    assert.ok(ar && en && arName && enName && arBody && enBody);
    assert.ok(/\p{Script=Arabic}/u.test(arBody) && /[a-z]/i.test(enBody));
    assert.ok(promptVariables(arBody).length > 0 && promptVariables(enBody).length > 0, enName);
  }
});

test('local prompt analysis distinguishes unfilled fields and different bounds', async () => {
  const { applyVariables, promptWarnings } = await content;
  const edited = '[topic] / [topic] / [audience] / original note';
  const result = applyVariables(edited, new Map([['[topic]', '$& astronomy']]));
  assert.equal(result, '$& astronomy / $& astronomy / [audience] / original note');
  assert.deepEqual(promptWarnings(result), { variables: 1, differingLimits: false });
  assert.ok(promptWarnings('at most 50 words, exactly 60 words').differingLimits);
  assert.ok(promptWarnings('اكتب ٥ كلمات ثم أعده في ۱۰ كلمات').differingLimits);
  assert.ok(!promptWarnings('at most 20 words; exactly 2 paragraphs').differingLimits);
});
