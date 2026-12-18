export function configured() {
  return process.env.PAYSTACK_SECRET_KEY?.trim().startsWith('sk_test_');
}

async function transaction(path: string, body?: Record<string, unknown>) {
  if (!configured()) throw new Error('Missing Paystack test key');
  const response = await fetch('https://api.paystack.co/transaction/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + process.env.PAYSTACK_SECRET_KEY!.trim(),
      'Content-Type': 'application/json',
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || !result.status) throw new Error('Paystack request failed');
  return result.data;
}

export async function cardCheckout(email: string, amount: number, reference: string) {
  const data = await transaction('initialize', {
    email, amount, reference, currency: 'ZAR', channels: ['card'],
  });
  const url = new URL(data.authorization_url);
  if (url.origin !== 'https://checkout.paystack.com' || data.reference !== reference) {
    throw new Error('Unexpected card checkout');
  }
  return url.href;
}

export async function chargeSavedCard(card: { billing_email: string; authorization_code: string }, amount: number, reference: string) {
  await transaction('charge_authorization', {
    email: card.billing_email, authorization_code: card.authorization_code,
    amount, reference, currency: 'ZAR',
  });
}

export async function verifyCardPayment(reference: string, amount: number) {
  const payment = await transaction('verify/' + encodeURIComponent(reference));
  if (payment.status !== 'success') return null;
  if (payment.domain !== 'test' || payment.reference !== reference ||
      payment.currency !== 'ZAR' || payment.amount !== amount || payment.channel !== 'card') {
    throw new Error('Card payment mismatch');
  }
  return payment;
}
