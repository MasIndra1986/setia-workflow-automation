'use strict';
const { WorkflowAutomation } = require('./src/workflow');
const wf = new WorkflowAutomation();
const orders = [
  { id: 'ORD-DEMO-001', customerName: 'Toko Demo A', service: 'whatsapp-automation', channel: 'whatsapp', valueUsd: 99, message: 'Butuh katalog dan follow-up WhatsApp.', consentToContact: true },
  { id: 'ORD-DEMO-002', customerName: 'Brand Demo B', service: 'ai-video', channel: 'website', valueUsd: 75, message: 'Butuh video produk vertikal untuk promosi.', consentToContact: true },
  { id: 'ORD-DEMO-003', customerName: 'Klinik Demo C', service: 'geo-audit', channel: 'email', valueUsd: 49, message: 'Butuh audit keterlihatan di pencarian AI.', consentToContact: true },
];
for (const order of orders) {
  console.log(wf.intake(order));
  const draft = wf.processNext();
  console.log('draft awaiting approval:', draft.id, draft.draft);
  wf.approve(order.id, 'Human Demo Approver');
  console.log('simulated send:', wf.send(order.id).status);
}
console.log('metrics:', wf.metrics());
console.log('audit events:', wf.auditLog.map((e) => e.event));
