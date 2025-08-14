const crypto = require('crypto');

function verifySignature({ order_id, razorpay_payment_id, razorpay_signature }, keySecret) {
	const hmac = crypto.createHmac('sha256', keySecret);
	hmac.update(`${order_id}|${razorpay_payment_id}`);
	const expected = hmac.digest('hex');
	return expected === razorpay_signature;
}

exports.handler = async function(event) {
	if (event.httpMethod !== 'POST') {
		return { statusCode: 405, body: 'Method Not Allowed' };
	}
	const keySecret = process.env.RAZORPAY_KEY_SECRET;
	if (!keySecret) {
		return { statusCode: 500, body: JSON.stringify({ error: 'Missing Razorpay secret' }) };
	}
	try {
		const body = JSON.parse(event.body || '{}');
		const ok = verifySignature(body, keySecret);
		return {
			statusCode: 200,
			headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
			body: JSON.stringify({ ok })
		};
	} catch (e) {
		console.error(e);
		return { statusCode: 500, body: JSON.stringify({ ok: false, error: 'Verification error' }) };
	}
};