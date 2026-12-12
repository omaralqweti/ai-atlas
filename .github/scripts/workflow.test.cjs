'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('../../workflow-builder.js');

test('workflow dependencies reject missing steps and transitive cycles', () => {
  const steps = [{ id:'plan', dependsOn:'' }, { id:'build', dependsOn:'plan' }, { id:'review', dependsOn:'build' }];
  assert.equal(workflow.allowsDependency(steps, 'plan', 'review'), false);
  assert.equal(workflow.allowsDependency(steps, 'plan', 'plan'), false);
  assert.equal(workflow.allowsDependency(steps, 'build', 'missing'), false);
  assert.equal(workflow.allowsDependency(steps, 'review', 'plan'), true);
});

test('workflow verifies both forward moves and rollback of active prerequisites', () => {
  const draft = { id:'draft', status:'doing' };
  const review = { id:'review', dependsOn:'draft', status:'todo' };
  const steps = [draft, review];
  assert.equal(workflow.canTransition(steps, review, 'doing'), false);
  draft.status = 'done';
  assert.equal(workflow.canTransition(steps, review, 'doing'), true);
  review.status = 'doing';
  assert.equal(workflow.canTransition(steps, draft, 'todo'), false);
  assert.equal(workflow.canTransition(steps, review, 'todo'), true);
});

test('workflow share keeps task relationships but excludes private fields', () => {
  const plan = workflow.publicPlan({ title:'A plan', notes:'private', group:'private', steps:[
    { id:'build', title:'Build', input:'private', output:'private', dependsOn:'prepare', due:'2026-12-31', status:'todo' }
  ] });
  assert.equal(plan.steps[0].dependsOn, 'prepare');
  assert.equal(plan.steps[0].due, '2026-12-31');
  assert.ok(!JSON.stringify(plan).includes('private'));
});

test('schedule counts unfinished deadlines and recommends a reachable task without reordering', () => {
  const steps = [
    {id:'later', title:'Later', due:'2027-01-03'},
    {id:'blocked', status:'todo', title:'Blocked', due:'2026-12-31', dependsOn:'later'},
    {id:'today', title:'Now', due:'2027-01-01'},
    {id:'closed', done:true, due:'2026-12-30'},
    {id:'unscheduled', title:'No date'}
  ];
  assert.deepEqual(workflow.schedule(steps, '2027-01-01'),
    {overdue:1, today:1, undated:1, blocked:1, next:'Now'});
  assert.equal(steps[0].id,'later');
  assert.equal(workflow.schedule([], '2027-01-01').next, '');
});
