const qs = (sel, ctx = document) => ctx.querySelector(sel);
const qsa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const toastEl = qs('#toast');
function showToast(message, ms = 2500) {
	toastEl.textContent = message;
	toastEl.classList.remove('hidden');
	setTimeout(() => toastEl.classList.add('hidden'), ms);
}

function todayISODate() {
	const d = new Date();
	const yyyy = d.getFullYear();
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	const dd = String(d.getDate()).padStart(2, '0');
	return `${yyyy}-${mm}-${dd}`;
}

function formatCurrencyUSD(amountNumber) {
	try {
		return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amountNumber);
	} catch {
		return `$${amountNumber.toFixed(2)}`;
	}
}

const STORAGE_KEY_DRAFT = 'qip:draft';
const STORAGE_KEY_LOGO = 'qip:logo';

function saveDraftToStorage(data) {
	try {
		localStorage.setItem(STORAGE_KEY_DRAFT, JSON.stringify(data));
	} catch {}
}
function loadDraftFromStorage() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY_DRAFT);
		return raw ? JSON.parse(raw) : null;
	} catch { return null; }
}
function saveLogoDataUrl(dataUrl) {
	try { localStorage.setItem(STORAGE_KEY_LOGO, dataUrl); } catch {}
}
function loadLogoDataUrl() {
	try { return localStorage.getItem(STORAGE_KEY_LOGO); } catch { return null; }
}

async function readImageFileAndResize(file, maxWidth = 480) {
	const imgDataUrl = await new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(file);
	});
	return new Promise((resolve) => {
		const img = new Image();
		img.onload = () => {
			const scale = Math.min(1, maxWidth / img.width);
			const targetW = Math.round(img.width * scale);
			const targetH = Math.round(img.height * scale);
			const canvas = document.createElement('canvas');
			canvas.width = targetW; canvas.height = targetH;
			const ctx = canvas.getContext('2d');
			ctx.drawImage(img, 0, 0, targetW, targetH);
			resolve(canvas.toDataURL('image/png', 0.92));
		};
		img.src = imgDataUrl;
	});
}

function getFormData() {
	const fromName = qs('#fromName').value.trim();
	const clientName = qs('#clientName').value.trim();
	const description = qs('#description').value.trim();
	const amountStr = qs('#amount').value.trim();
	const date = qs('#date').value || todayISODate();
	const amount = Number.parseFloat(amountStr || '0');
	return { fromName, clientName, description, amount, date };
}

function validateFormData(data) {
	if (!data.fromName) return 'Please enter your name or business name.';
	if (!data.clientName) return 'Please enter the client name.';
	if (!data.description) return 'Please describe the service/item.';
	if (!(data.amount > 0)) return 'Please enter a valid amount greater than 0.';
	return '';
}

function getDoc() {
	const { jsPDF } = window.jspdf;
	return new jsPDF({ unit: 'pt', format: 'a4' });
}

function drawInvoicePDF(doc, data, options) {
	const isPro = !!options?.pro;
	const margin = 40;
	const pageWidth = doc.internal.pageSize.getWidth();
	let cursorY = margin;

	// Header / Logo
	if (isPro && options?.logoDataUrl) {
		const imgWidth = 120;
		const imgHeight = 120 * 0.4; // approximate; aspect ratio adjusted by jsPDF
		try { doc.addImage(options.logoDataUrl, 'PNG', margin, cursorY, imgWidth, imgHeight); } catch {}
		doc.setFont('helvetica', 'bold');
		doc.setFontSize(18);
		doc.text('Invoice', pageWidth - margin, cursorY + 18, { align: 'right' });
		cursorY += 60;
	} else {
		doc.setFont('helvetica', 'bold');
		doc.setFontSize(20);
		doc.text(data.fromName || 'Your Business', margin, cursorY + 4);
		doc.setFontSize(12);
		doc.setTextColor(110);
		doc.text('Invoice', pageWidth - margin, cursorY + 4, { align: 'right' });
		doc.setTextColor(0);
		cursorY += 36;
	}

	// Meta
	doc.setFont('helvetica', 'normal');
	doc.setFontSize(12);
	doc.text(`Date: ${data.date}`, margin, cursorY);
	doc.text(`Bill To: ${data.clientName}`, pageWidth - margin, cursorY, { align: 'right' });
	cursorY += 24;

	// Divider
	doc.setDrawColor(220);
	doc.line(margin, cursorY, pageWidth - margin, cursorY);
	cursorY += 18;

	// Itemized
	doc.setFont('helvetica', 'bold');
	doc.text('Description', margin, cursorY);
	doc.text('Amount', pageWidth - margin, cursorY, { align: 'right' });
	cursorY += 18;

	doc.setFont('helvetica', 'normal');
	const description = data.description.split(/\n+/).join(' ');
	const descLines = doc.splitTextToSize(description, pageWidth - margin * 2 - 80);
	doc.text(descLines, margin, cursorY);
	doc.text(formatCurrencyUSD(data.amount), pageWidth - margin, cursorY, { align: 'right' });
	cursorY += 18 * Math.max(1, descLines.length);

	// Divider
	doc.setDrawColor(240);
	doc.line(margin, cursorY + 6, pageWidth - margin, cursorY + 6);
	cursorY += 24;

	// Total
	doc.setFont('helvetica', 'bold');
	doc.text('Total', pageWidth - margin - 120, cursorY);
	doc.text(formatCurrencyUSD(data.amount), pageWidth - margin, cursorY, { align: 'right' });
	cursorY += 28;

	// Terms
	doc.setFont('helvetica', 'normal');
	doc.setFontSize(11);
	doc.setTextColor(90);
	doc.text('Payment terms: Due upon receipt.', margin, cursorY);
	doc.setTextColor(0);

	// Branding footer for free
	if (!isPro) {
		const footer = 'Made with QuickInvoice';
		doc.setFontSize(9);
		doc.setTextColor(120);
		doc.text(footer, pageWidth / 2, doc.internal.pageSize.getHeight() - margin / 2, { align: 'center' });
		doc.setTextColor(0);
	}
}

function downloadInvoiceFilename(data) {
	const safeClient = (data.clientName || 'Client').replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)+/g, '').toLowerCase();
	return `Invoice_${safeClient}_${data.date}.pdf`;
}

async function generatePdf({ pro }) {
	const data = getFormData();
	const error = validateFormData(data);
	if (error) { showToast(error); return; }

	const doc = getDoc();
	const logoDataUrl = pro ? loadLogoDataUrl() : null;
	drawInvoicePDF(doc, data, { pro, logoDataUrl });
	doc.save(downloadInvoiceFilename(data));
}

// Modal helpers
function openModal() { qs('#payment-modal').classList.remove('hidden'); }
function closeModal() { qs('#payment-modal').classList.add('hidden'); }

async function getPublicConfig() {
	try {
		const res = await fetch('/.netlify/functions/getPublicConfig');
		if (!res.ok) throw new Error('Config request failed');
		return await res.json();
	} catch (e) {
		return { stripePublishableKey: '', razorpayKeyId: '' };
	}
}

async function startStripeCheckout() {
	closeModal();
	const draft = getFormData();
	const err = validateFormData(draft);
	if (err) { showToast(err); return; }

	saveDraftToStorage(draft);

	try {
		const [configRes, sessionRes] = await Promise.all([
			getPublicConfig(),
			fetch('/.netlify/functions/createStripeCheckout', { method: 'POST' })
		]);
		const { stripePublishableKey } = configRes;
		if (!stripePublishableKey) throw new Error('Missing Stripe publishable key.');
		const { sessionId, error } = await sessionRes.json();
		if (!sessionRes.ok || !sessionId) throw new Error(error || 'Failed to create checkout session.');
		const stripe = window.Stripe ? window.Stripe(stripePublishableKey) : null;
		if (!stripe) throw new Error('Stripe.js failed to load.');
		const { error: redirectError } = await stripe.redirectToCheckout({ sessionId });
		if (redirectError) throw redirectError;
	} catch (e) {
		console.error(e);
		showToast('Stripe checkout unavailable. Configure serverless functions.');
	}
}

async function startRazorpayCheckout() {
	closeModal();
	const draft = getFormData();
	const err = validateFormData(draft);
	if (err) { showToast(err); return; }

	saveDraftToStorage(draft);

	try {
		const config = await getPublicConfig();
		if (!config.razorpayKeyId) throw new Error('Missing Razorpay key');
		const oRes = await fetch('/.netlify/functions/createRazorpayOrder', { method: 'POST' });
		const order = await oRes.json();
		if (!oRes.ok || !order.orderId) throw new Error(order.error || 'Failed to create order');

		const opts = {
			key: order.keyId,
			amount: order.amount,
			currency: order.currency,
			name: 'QuickInvoice Pro',
			description: 'Unlock Pro (Remove branding + Custom logo)',
			order_id: order.orderId,
			prefill: {},
			handler: async function (response) {
				try {
					const vRes = await fetch('/.netlify/functions/verifyRazorpayPayment', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							order_id: order.orderId,
							razorpay_payment_id: response.razorpay_payment_id,
							razorpay_signature: response.razorpay_signature
						})
					});
					const v = await vRes.json();
					if (!vRes.ok || !v.ok) throw new Error('Verification failed');
					await generatePdf({ pro: true });
					showToast('Payment successful. Pro invoice downloaded.');
				} catch (e) {
					console.error(e);
					showToast('Payment verification failed.');
				}
			},
			theme: { color: '#5b8cff' }
		};

		const rz = new window.Razorpay(opts);
		rz.open();
	} catch (e) {
		console.error(e);
		showToast('Razorpay checkout unavailable. Configure serverless functions.');
	}
}

function parseQuery() {
	return Object.fromEntries(new URLSearchParams(location.search).entries());
}

async function maybeHandleStripeReturn() {
	const q = parseQuery();
	if (q.provider === 'stripe' && q.session_id) {
		try {
			const res = await fetch(`/.netlify/functions/verifyStripePayment?session_id=${encodeURIComponent(q.session_id)}`);
			const data = await res.json();
			if (res.ok && data.ok) {
				await generatePdf({ pro: true });
				showToast('Payment successful. Pro invoice downloaded.');
			} else {
				showToast('Payment not verified.');
			}
		} catch (e) {
			console.error(e);
			showToast('Payment verification failed.');
		}
		// Clean URL
		history.replaceState({}, document.title, location.pathname);
	}
}

function wireUI() {
	qs('#date').value = todayISODate();

	qs('#btn-free').addEventListener('click', () => generatePdf({ pro: false }));
	qs('#btn-pro').addEventListener('click', () => openModal());
	qsa('[data-close]').forEach((el) => el.addEventListener('click', closeModal));
	qs('#pay-stripe').addEventListener('click', startStripeCheckout);
	qs('#pay-razorpay').addEventListener('click', startRazorpayCheckout);

	qs('#logoInput').addEventListener('change', async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		const dataUrl = await readImageFileAndResize(file, 480);
		saveLogoDataUrl(dataUrl);
		showToast('Logo saved for Pro invoice.');
	});
}

window.addEventListener('DOMContentLoaded', async () => {
	wireUI();
	const draft = loadDraftFromStorage();
	if (draft) {
		qs('#fromName').value = draft.fromName || '';
		qs('#clientName').value = draft.clientName || '';
		qs('#description').value = draft.description || '';
		qs('#amount').value = draft.amount != null ? String(draft.amount) : '';
		qs('#date').value = draft.date || todayISODate();
	}
	await maybeHandleStripeReturn();
});