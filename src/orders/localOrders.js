import fs from 'fs';
import path from 'path';
import { getCutLuyPayment } from '../integrations/cutluy.js';
import { checkProviderOrder, createProviderOrder } from '../integrations/vngzz2game.js';

const filePath = path.join(process.cwd(), 'data', 'local-orders.json');
const inflight = new Set();

export function readAll() {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    return {};
  }
}

function writeAll(orders) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath + '.tmp', JSON.stringify(orders, null, 2));
  fs.renameSync(filePath + '.tmp', filePath);
}

export function saveLocalOrder(order) {
  const orders = readAll();
  orders[order.order_number] = order;
  writeAll(orders);
  return order;
}

export function getLocalOrder(orderNumber) {
  const orders = readAll();
  return Object.hasOwn(orders, orderNumber) ? orders[orderNumber] : null;
}

export function updateLocalOrder(orderNumber, patch) {
  const orders = readAll();
  if (!orders[orderNumber]) return null;
  orders[orderNumber] = { ...orders[orderNumber], ...patch, updated_at: new Date().toISOString() };
  writeAll(orders);
  return orders[orderNumber];
}

function cents(amount) {
  if (!['string', 'number'].includes(typeof amount) || !/^\d+(?:\.\d{1,2})?$/.test(String(amount))) return null;
  const value = Math.round(Number(amount) * 100);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function matchesPayment(order, payment) {
  return Boolean(order && payment?.id && payment.reference_id === order.order_number &&
    (!order.payment_id || order.payment_id === payment.id) &&
    payment.currency === 'USD' && order.currency === 'USD' &&
    cents(order.total_amount) && cents(order.total_amount) === cents(payment.amount));
}

function recordResult(order, result) {
  const data = result?.data ?? result;
  const status = String(data?.order_status || result?.order_status || data?.status || '').toUpperCase();
  const reference = data?.reference ?? result?.reference;
  const transaction = data?.order_id || result?.order_id || data?.transaction_id || result?.transaction_id;
  let state = 'MANUAL_REVIEW';
  if ((!reference || reference === order.order_number) &&
      (!transaction || !order.provider_transaction_id || order.provider_transaction_id === transaction)) {
    if (result?.success === false || data?.success === false || ['FAILED','ERROR','REJECTED','CANCELLED'].includes(status)) state = 'FAILED';
    else if (['PROCESSING','PENDING','IN_PROGRESS','QUEUED'].includes(status)) state = 'PROCESSING';
    else if (['SUCCESS','COMPLETED','DELIVERED','SUCCEEDED'].includes(status) &&
      (data?.order_status || result?.order_status || transaction)) state = 'SUCCESS';
  }
  return updateLocalOrder(order.order_number, {
    topup_status: state,
    provider_transaction_id: transaction || order.provider_transaction_id || null,
    provider_response: result,
    completed_at: state === 'SUCCESS' ? new Date().toISOString() : null,
  });
}

export async function fulfillLocalOrder(orderNumber, payment) {
  const order = getLocalOrder(orderNumber);
  if (!matchesPayment(order, payment) || order.payment_id !== payment.id ||
      order.topup_status !== 'PENDING_PAYMENT' || inflight.has(orderNumber)) return order;
  if (['failed', 'expired'].includes(payment.status)) {
    return updateLocalOrder(orderNumber, { payment_status: payment.status.toUpperCase() });
  }
  if (payment.status !== 'paid') return order;
  if (!order.provider_product_code || !order.game_code || !order.player_info?.player_id || order.quantity !== 1) {
    return updateLocalOrder(orderNumber, { payment_status: 'PAID', topup_status: 'MANUAL_REVIEW' });
  }
  // Persist the claim before submitting. Retries may check the reference, never submit it twice.
  updateLocalOrder(orderNumber, { topup_status: 'PROCESSING', payment_status: 'PAID', submitted_at: new Date().toISOString() });
  inflight.add(orderNumber);
  try {
    const result = await createProviderOrder({
      gameCode: order.game_code, productCode: order.provider_product_code,
      gameUserId: order.player_info.player_id, serverId: order.player_info.server_id, reference: orderNumber,
    });
    return recordResult(order, result);
  } catch (err) {
    return updateLocalOrder(orderNumber, { topup_status: 'MANUAL_REVIEW', provider_error: err.message });
  } finally {
    inflight.delete(orderNumber);
  }
}

// Only follow payments bound by this server. No replay of historical or unlinked orders.
export async function reconcileOrder(order) {
  const ref = order.order_number;
  if (!order.payment_id || inflight.has(ref)) return;
  if (order.payment_status === 'PENDING') {
    const payment = await getCutLuyPayment(order.payment_id);
    return fulfillLocalOrder(ref, payment);
  }
  if (order.payment_status !== 'PAID' || order.topup_status !== 'PROCESSING') return;
  if (Date.now() - Date.parse(order.submitted_at) > 30 * 60_000) {
    return updateLocalOrder(ref, { topup_status: 'MANUAL_REVIEW' });
  }
  inflight.add(ref);
  try {
    return recordResult(order, await checkProviderOrder(ref));
  } finally {
    inflight.delete(ref);
  }
}

export function startReconciliation() {
  async function tick() {
    try {
      const orders = Object.values(readAll()).filter(o => o.payment_id &&
        (o.payment_status === 'PENDING' || o.topup_status === 'PROCESSING'));
      for (let i = 0; i < orders.length; i += 4) {
        const results = await Promise.allSettled(orders.slice(i, i + 4).map(o => reconcileOrder(getLocalOrder(o.order_number))));
        if (results.some(r => r.status === 'rejected')) console.warn('Order status check failed. Will retry.');
      }
    } catch {
      console.error('Could not reconcile local orders.');
    } finally {
      setTimeout(tick, 15000).unref();
    }
  }
  setTimeout(tick, 15000).unref();
}
