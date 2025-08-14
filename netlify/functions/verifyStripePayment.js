const Stripe = require('stripe');

exports.handler = async function(event) {
	const secret = process.env.STRIPE_SECRET_KEY;
	if (!secret) {
		return { statusCode: 500, body: JSON.stringify({ error: 'Missing STRIPE_SECRET_KEY' }) };
	}
	const stripe = new Stripe(secret, { apiVersion: '2024-06-20' });

	const params = event.queryStringParameters || {};
	const sessionId = params.session_id;
	if (!sessionId) {
		return { statusCode: 400, body: JSON.stringify({ ok: false, error: 'Missing session_id' }) };
	}
	try {
		const session = await stripe.checkout.sessions.retrieve(sessionId);
		const ok = session && session.payment_status === 'paid' && session.status === 'complete';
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