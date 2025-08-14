const Stripe = require('stripe');

function getOrigin(event) {
	const proto = (event.headers['x-forwarded-proto'] || 'https').split(',')[0];
	const host = (event.headers['x-forwarded-host'] || event.headers['host']);
	return `${proto}://${host}`;
}

exports.handler = async function(event) {
	if (event.httpMethod !== 'POST') {
		return { statusCode: 405, body: 'Method Not Allowed' };
	}
	const secret = process.env.STRIPE_SECRET_KEY;
	if (!secret) {
		return { statusCode: 500, body: JSON.stringify({ error: 'Missing STRIPE_SECRET_KEY' }) };
	}
	const stripe = new Stripe(secret, { apiVersion: '2024-06-20' });

	try {
		const origin = getOrigin(event);
		const amountCents = Number.parseInt(process.env.STRIPE_AMOUNT_CENTS || '200', 10); // $2 by default
		const currency = process.env.STRIPE_CURRENCY || 'usd';

		const session = await stripe.checkout.sessions.create({
			mode: 'payment',
			payment_method_types: ['card'],
			line_items: [{
				price_data: {
					currency,
					unit_amount: amountCents,
					product_data: { name: 'QuickInvoice Pro Unlock' }
				},
				quantity: 1
			}],
			success_url: `${origin}/quickinvoice-pro/?paid=1&provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: `${origin}/quickinvoice-pro/?canceled=1`
		});

		return {
			statusCode: 200,
			headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
			body: JSON.stringify({ sessionId: session.id })
		};
	} catch (e) {
		console.error(e);
		return { statusCode: 500, body: JSON.stringify({ error: 'Failed to create checkout session' }) };
	}
};