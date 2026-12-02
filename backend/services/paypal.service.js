// Comunicación con la API de PayPal (órdenes y captura); aquí no se toca la base de datos
const { randomUUID } = require('crypto');
const { ErrorHttp } = require('../middleware/errores');

const base = () => process.env.PAYPAL_API_URL || 'https://api-m.sandbox.paypal.com';

async function obtenerToken() {
    const { PAYPAL_CLIENT_ID: id, PAYPAL_CLIENT_SECRET: secreto } = process.env;
    if (!id || !secreto) throw new ErrorHttp(503, 'PayPal no está configurado en el servidor');

    const r = await fetch(`${base()}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${Buffer.from(`${id}:${secreto}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
    });
    if (!r.ok) throw new ErrorHttp(502, 'No se pudo conectar con PayPal');
    return (await r.json()).access_token;
}

async function pedir(ruta, token, cuerpo) {
    const r = await fetch(`${base()}${ruta}`, {
        method: cuerpo ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': randomUUID() },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
    return { ok: r.ok, status: r.status, datos: await r.json().catch(() => ({})) };
}

async function crearOrden({ monto, moneda, urlRetorno, urlCancelacion }) {
    const token = await obtenerToken();
    const { ok, datos } = await pedir('/v2/checkout/orders', token, {
        intent: 'CAPTURE',
        purchase_units: [{
            description: 'Suscripción mensual Phonova',
            amount: { currency_code: moneda, value: monto.toFixed(2) }
        }],
        payment_source: {
            paypal: {
                experience_context: {
                    return_url: urlRetorno,
                    cancel_url: urlCancelacion,
                    user_action: 'PAY_NOW',
                    shipping_preference: 'NO_SHIPPING',
                    brand_name: 'Phonova'
                }
            }
        }
    });

    const enlace = datos.links?.find(l => l.rel === 'payer-action' || l.rel === 'approve');
    if (!ok || !enlace) {
        console.error('PayPal no creó la orden:', JSON.stringify(datos));
        throw new ErrorHttp(502, 'No se pudo crear la orden de pago en PayPal');
    }
    return { ordenId: datos.id, urlAprobacion: enlace.href };
}

// Convierte la respuesta de PayPal en APROBADO, PENDIENTE o RECHAZADO
function interpretar(datos) {
    const captura = datos.purchase_units?.[0]?.payments?.captures?.[0];
    if (!captura) return { estado: 'RECHAZADO' };

    const estado = captura.status === 'COMPLETED' ? 'APROBADO' : captura.status === 'PENDING' ? 'PENDIENTE' : 'RECHAZADO';
    return { estado, monto: Number(captura.amount.value), moneda: captura.amount.currency_code };
}

async function capturarOrden(ordenId) {
    const token = await obtenerToken();
    const id = encodeURIComponent(ordenId);
    const { ok, status, datos } = await pedir(`/v2/checkout/orders/${id}/capture`, token, {});

    if (ok) return interpretar(datos);

    // Si ya se había capturado (por ejemplo al recargar la página), se consulta el estado real de la orden
    if (datos.details?.some(d => d.issue === 'ORDER_ALREADY_CAPTURED')) {
        return interpretar((await pedir(`/v2/checkout/orders/${id}`, token)).datos);
    }
    if (status >= 500) throw new ErrorHttp(502, 'PayPal no respondió, inténtalo de nuevo');
    return { estado: 'RECHAZADO' };
}

module.exports = { crearOrden, capturarOrden };
