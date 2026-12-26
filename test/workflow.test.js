'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { WorkflowAutomation, validateOrder } = require('../src/workflow');

const valid = {
  id: 'ORD-DEMO-001',
  customerName: 'Customer Demo',
  service: 'whatsapp-automation',
  channel: 'whatsapp',
  valueUsd: 99,
  message: 'Saya ingin sistem WhatsApp untuk toko contoh.',
  consentToContact: true,
};

test('valid order enters queue', () => {
  const wf = new WorkflowAutomation();
  const result = wf.intake(valid);
  assert.equal(result.accepted, true);
  assert.equal(result.order.status, 'queued');
});

test('invalid order is rejected with errors', () => {
  const errors = validateOrder({ ...valid, service: 'unknown', consentToContact: false });
  assert.ok(errors.some((e) => e.includes('service')));
  assert.ok(errors.some((e) => e.includes('consent')));
});

test('duplicate order is rejected', () => {
  const wf = new WorkflowAutomation();
  wf.intake(valid);
  assert.equal(wf.intake(valid).accepted, false);
});

test('send is blocked before human approval', () => {
  const wf = new WorkflowAutomation();
  wf.intake(valid);
  wf.processNext();
  assert.throws(() => wf.send(valid.id), /human approval/);
});

test('approved order sends simulated only', () => {
  const wf = new WorkflowAutomation();
  wf.intake(valid);
  wf.processNext();
  wf.approve(valid.id, 'Pak Bro Demo');
  const sent = wf.send(valid.id);
  assert.equal(sent.status, 'sent_simulated');
  assert.equal(wf.metrics().realMessagesSent, 0);
});

test('failed send retries then succeeds', () => {
  const wf = new WorkflowAutomation({ maxRetries: 2 });
  wf.intake(valid);
  wf.processNext();
  wf.approve(valid.id, 'Pak Bro Demo');
  assert.equal(wf.send(valid.id, () => ({ ok: false })).status, 'retry_pending');
  assert.equal(wf.send(valid.id, () => ({ ok: true })).status, 'sent_simulated');
});

test('retry limit ends in failed', () => {
  const wf = new WorkflowAutomation({ maxRetries: 1 });
  wf.intake(valid);
  wf.processNext();
  wf.approve(valid.id, 'Pak Bro Demo');
  wf.send(valid.id, () => ({ ok: false }));
  assert.equal(wf.send(valid.id, () => ({ ok: false })).status, 'failed');
});

test('audit log records lifecycle with hashes', () => {
  const wf = new WorkflowAutomation();
  wf.intake(valid);
  wf.processNext();
  wf.approve(valid.id, 'Pak Bro Demo');
  wf.send(valid.id);
  assert.deepEqual(wf.auditLog.map((e) => e.event), [
    'order_queued', 'draft_created', 'human_approved', 'send_simulated',
  ]);
  assert.ok(wf.auditLog.every((e) => /^[a-f0-9]{64}$/.test(e.hash)));
});
