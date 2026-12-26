'use strict';
const crypto = require('node:crypto');

const SERVICES = new Set(['ai-video', 'whatsapp-automation', 'geo-audit', 'data-cleaning']);
const CHANNELS = new Set(['whatsapp', 'email', 'marketplace', 'website']);

function sha256(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function validateOrder(order) {
  const errors = [];
  if (!order || typeof order !== 'object') return ['order must be an object'];
  if (!order.id || typeof order.id !== 'string') errors.push('id is required');
  if (!order.customerName || typeof order.customerName !== 'string') errors.push('customerName is required');
  if (!SERVICES.has(order.service)) errors.push('service is not supported');
  if (!CHANNELS.has(order.channel)) errors.push('channel is not supported');
  if (!Number.isFinite(order.valueUsd) || order.valueUsd <= 0) errors.push('valueUsd must be positive');
  if (!order.message || typeof order.message !== 'string' || order.message.trim().length < 10) {
    errors.push('message must contain at least 10 characters');
  }
  if (order.consentToContact !== true) errors.push('consentToContact must be true');
  return errors;
}

class WorkflowAutomation {
  constructor({ maxRetries = 2, now = () => new Date().toISOString() } = {}) {
    this.maxRetries = maxRetries;
    this.now = now;
    this.queue = [];
    this.orders = new Map();
    this.auditLog = [];
  }

  audit(orderId, event, detail = {}) {
    const entry = { at: this.now(), orderId, event, detail };
    entry.hash = sha256({ ...entry, previousHash: this.auditLog.at(-1)?.hash || null });
    this.auditLog.push(entry);
    return entry;
  }

  intake(order) {
    const errors = validateOrder(order);
    if (errors.length) {
      this.audit(order?.id || 'unknown', 'validation_failed', { errors });
      return { accepted: false, errors };
    }
    if (this.orders.has(order.id)) {
      this.audit(order.id, 'duplicate_rejected');
      return { accepted: false, errors: ['duplicate order id'] };
    }
    const record = {
      ...order,
      status: 'queued',
      attempts: 0,
      approval: null,
      draft: null,
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    this.orders.set(order.id, record);
    this.queue.push(order.id);
    this.audit(order.id, 'order_queued', { service: order.service, channel: order.channel });
    return { accepted: true, order: structuredClone(record) };
  }

  processNext() {
    const id = this.queue.shift();
    if (!id) return null;
    const order = this.orders.get(id);
    order.status = 'awaiting_approval';
    order.draft = `Halo ${order.customerName}, terima kasih. Pesanan ${order.service} senilai US$${order.valueUsd} sudah kami terima dan akan kami konfirmasi langkah berikutnya.`;
    order.updatedAt = this.now();
    this.audit(id, 'draft_created', { requiresHumanApproval: true });
    return structuredClone(order);
  }

  approve(orderId, approver) {
    const order = this.orders.get(orderId);
    if (!order) throw new Error('order not found');
    if (order.status !== 'awaiting_approval') throw new Error('order is not awaiting approval');
    if (!approver) throw new Error('approver is required');
    order.approval = { approver, at: this.now() };
    order.status = 'approved';
    order.updatedAt = this.now();
    this.audit(orderId, 'human_approved', { approver });
    return structuredClone(order);
  }

  reject(orderId, approver, reason) {
    const order = this.orders.get(orderId);
    if (!order) throw new Error('order not found');
    if (order.status !== 'awaiting_approval') throw new Error('order is not awaiting approval');
    order.status = 'rejected';
    order.approval = { approver, at: this.now(), reason };
    order.updatedAt = this.now();
    this.audit(orderId, 'human_rejected', { approver, reason });
    return structuredClone(order);
  }

  // Simulated sender only. It never contacts a real channel.
  send(orderId, sender = () => ({ ok: true })) {
    const order = this.orders.get(orderId);
    if (!order) throw new Error('order not found');
    if (order.status !== 'approved' && order.status !== 'retry_pending') {
      throw new Error('human approval is required before send');
    }
    order.attempts += 1;
    const result = sender(structuredClone(order));
    if (result?.ok) {
      order.status = 'sent_simulated';
      order.updatedAt = this.now();
      this.audit(orderId, 'send_simulated', { attempts: order.attempts, realMessageSent: false });
    } else if (order.attempts <= this.maxRetries) {
      order.status = 'retry_pending';
      order.updatedAt = this.now();
      this.audit(orderId, 'send_failed_retry_pending', { attempts: order.attempts });
    } else {
      order.status = 'failed';
      order.updatedAt = this.now();
      this.audit(orderId, 'send_failed_final', { attempts: order.attempts });
    }
    return structuredClone(order);
  }

  metrics() {
    const orders = [...this.orders.values()];
    const sent = orders.filter((o) => o.status === 'sent_simulated').length;
    const manualMinutesPerOrder = 12;
    const automatedMinutesPerOrder = 3;
    return {
      totalOrders: orders.length,
      queued: orders.filter((o) => o.status === 'queued').length,
      awaitingApproval: orders.filter((o) => o.status === 'awaiting_approval').length,
      sentSimulated: sent,
      failed: orders.filter((o) => o.status === 'failed').length,
      // Fictional demo assumption, disclosed in README and UI.
      estimatedMinutesSaved: sent * (manualMinutesPerOrder - automatedMinutesPerOrder),
      realMessagesSent: 0,
    };
  }
}

module.exports = { WorkflowAutomation, validateOrder, SERVICES, CHANNELS };
