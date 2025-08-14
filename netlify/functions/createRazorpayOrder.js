const crypto = require('crypto');

async function createOrder(keyId, keySecret, amount, currency) {
	const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
	const res = await fetch('https://api.razorpay.com/v1/orders', {
		method: 'POST',
		headers: {
			'Authorization': `Basic ${auth}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			amount,
			currency,
			receipt: `qip_${Date.now()}`,
			payment_capture: 1
		})
	});
	if (!res.ok) {
		const txt = await res.text();
		throw new Error(`Razorpay order failed: ${txt}`);
	}
	return res.json();
}

exports.handler = async function(event) {
	if (event.httpMethod !== 'POST') {
		return { statusCode: 405, body: 'Method Not Allowed' };
	}
	const keyId = process.env.RAZORPAY_KEY_ID;
	const keySecret = process.env.RAZORPAY_KEY_SECRET;
	if (!keyId || !keySecret) {
		return { statusCode: 500, body: JSON.stringify({ error: 'Missing Razorpay keys' }) };
	}
	const amount = Number.parseInt(process.env.RAZORPAY_AMOUNT_PAISE || '20000', 10); // default ₹200.00
	const currency = process.env.RAZORPAY_CURRENCY || 'INR';

	try {
		const order = await createOrder(keyId, keySecret, amount, currency);
		return {
			statusCode: 200,
			headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
			body: JSON.stringify({ orderId: order.id, amount, currency, keyId })
		};
	} catch (e) {
		console.error(e);
		return { statusCode: 500, body: JSON.stringify({ error: 'Failed to create Razorpay order' }) };
	}
};