exports.handler = async function(event) {
	return {
		statusCode: 200,
		headers: {
			"content-type": "application/json",
			"access-control-allow-origin": "*"
		},
		body: JSON.stringify({
			stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
			razorpayKeyId: process.env.RAZORPAY_KEY_ID || ""
		})
	};
};