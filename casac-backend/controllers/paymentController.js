const { MercadoPagoConfig, Preference } = require('mercadopago');
const { db } = require('../config/firebase');

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

exports.createPremiumPreference = async (req, res) => {
  try {
    const uid = req.user.uid;
    const email = req.user.email || req.body.email || 'inversor@casac.app';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';

    const preference = new Preference(client);

    // Si tu cuenta MP es de Colombia (MCO), MP exige currency_id: 'COP' (ej. 42000 COP ≈ $10 USD)
    const currency = process.env.MP_CURRENCY || 'COP';
    const amount = currency === 'USD' ? 10 : 42000;

    const response = await preference.create({
      body: {
        items: [
          {
            id: 'casac-premium-plan',
            title: 'Casa C — Plan Premium (10 USD)',
            description: 'Acceso ilimitado a Nexo Advisor IA, análisis de noticias y portafolio avanzado',
            quantity: 1,
            currency_id: currency,
            unit_price: amount
          }
        ],
        payer: {
          email
        },
        external_reference: uid,
        back_urls: {
          success: `${frontendUrl}/premium?status=approved`,
          failure: `${frontendUrl}/premium?status=failure`,
          pending: `${frontendUrl}/premium?status=pending`
        }
      }
    });

    return res.status(200).json({
      id: response.id,
      init_point: response.init_point,
      sandbox_init_point: response.sandbox_init_point
    });
  } catch (error) {
    console.error('Error al crear preferencia de Mercado Pago:', error);
    return res.status(500).json({
      error: error.message || 'No se pudo iniciar la pasarela de pago con Mercado Pago.'
    });
  }
};

exports.activatePremiumPlan = async (req, res) => {
  try {
    const uid = req.user.uid;
    const { paymentId, status } = req.body;

    if (status !== 'approved') {
      return res.status(400).json({ error: 'El pago aún no ha sido aprobado.' });
    }

    await db.collection('users').doc(uid).set(
      {
        plan: 'Premium',
        premiumActivatedAt: new Date().toISOString(),
        lastPaymentId: paymentId || 'sandbox-approved'
      },
      { merge: true }
    );

    return res.status(200).json({
      message: '¡Bienvenido a Casa C Premium!',
      plan: 'Premium'
    });
  } catch (error) {
    console.error('Error al activar plan Premium en Firestore:', error);
    return res.status(500).json({ error: 'Error al actualizar el plan del usuario.' });
  }
};