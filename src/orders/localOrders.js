import fs from 'fs';
import path from 'path';
import { createProviderOrder } from '../integrations/vngzz2game.js';

const filePath = path.join(process.cwd(), 'data', 'local-orders.json');
const inflight = new Set();

export function readAll() {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return {};
  }
}

function writeAll(orders) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(orders, null, 2));
}

export function saveLocalOrder(order) {
  const orders = readAll();
  orders[order.order_number] = order;
  writeAll(orders);
  return order;
}

export function getLocalOrder(orderNumber) {
  return readAll()[orderNumber] || null;
}

function updateLocalOrder(orderNumber, patch) {
  const orders = readAll();
  if (!orders[orderNumber]) return null;
  orders[orderNumber] = { ...orders[orderNumber], ...patch, updated_at: new Date().toISOString() };
  writeAll(orders);
  return orders[orderNumber];
}

function isPaid(payment) {
  const status = String(payment?.status || payment?.data?.status || '').toLowerCase();
  return ['paid', 'completed', 'complete', 'success', 'succeeded'].includes(status);
}

export async function fulfillLocalOrder(orderNumber, payment) {
  if (!orderNumber || inflight.has(orderNumber)) return getLocalOrder(orderNumber);
  const existing = getLocalOrder(orderNumber);
  if (!existing || ['PROCESSING', 'SUCCESS'].includes(existing.topup_status)) return existing;
  if (!existing.provider_product_code || !isPaid(payment)) return existing;

  const reference = payment?.reference_id || payment?.referenceId || payment?.data?.reference_id;
  if (reference && reference !== orderNumber) return existing;

  if (payment?.amount != null && Number(payment.amount) > 0) {
    if (Math.abs(Number(payment.amount) - Number(existing.total_amount)) > 0.02) return existing;
  }

  inflight.add(orderNumber);
  updateLocalOrder(orderNumber, { topup_status: 'PROCESSING', payment_status: 'PAID' });
  try {
    const result = await createProviderOrder({
      gameCode: existing.game_code || 'robux_send',
      productCode: existing.provider_product_code,
      gameUserId: existing.player_info?.player_id,
      serverId: existing.player_info?.server_id,
      reference: orderNumber,
    });
    const providerStatus = String(result?.status || result?.data?.status || 'SUCCESS');
    const failed = /fail|error/i.test(providerStatus);
    return updateLocalOrder(orderNumber, {
      topup_status: failed ? 'FAILED' : 'SUCCESS',
      provider_transaction_id: result?.order_id || result?.transaction_id || result?.data?.order_id || result?.data?.transaction_id || null,
      provider_response: result,
      completed_at: failed ? null : new Date().toISOString(),
    });
  } catch (err) {
    return updateLocalOrder(orderNumber, {
      topup_status: 'MANUAL_REVIEW',
      provider_error: err.response?.data?.message || err.message,
    });
  } finally {
    inflight.delete(orderNumber);
  }
}
