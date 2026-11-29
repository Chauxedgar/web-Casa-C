const { db } = require('../config/firebase');

exports.askAdvisor = async (req, res) => {
  try {
    const uid = req.user.uid;
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'El mensaje es obligatorio.' });
    }

    // 1. Leer perfil actualizado desde Firestore (guardado por userController.js)
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.exists ? userDoc.data() : {};

    const contextoCartera = {
      perfilRiesgo: userData.perfilRiesgo || 'Moderado',
      nivelRiesgo: userData.nivelRiesgo || '4/7',
      horizontePrincipal: userData.horizontePrincipal || '5-10 años',
      objetivo: userData.objetivo || 'Crecimiento',
      capitalInicial: Number(userData.capitalInicial) || 0
    };

    console.log(`[Nexo Advisor] Contexto leído para UID ${uid}:`, contextoCartera);

    // 2. Calibrar system prompt con el perfil real de Firestore
    const systemPrompt = `Eres Nexo Advisor, asesor financiero de Casa C.
Calibra obligatoriamente tu recomendación a este perfil real del inversor:
- Perfil de riesgo: ${contextoCartera.perfilRiesgo} (${contextoCartera.nivelRiesgo})
- Horizonte de inversión: ${contextoCartera.horizontePrincipal}
- Objetivo principal: ${contextoCartera.objetivo}
- Capital base de referencia: $${contextoCartera.capitalInicial} USD
Sé directo, estructurado y conciso.`;

    // 3. Llamar a Groq API
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 650,
        temperature: 0.4
      })
      
    });

    const data = await groqResponse.json();
    if (!groqResponse.ok) {
      console.error('Error desde Groq API:', groqResponse.status, data);
      return res.status(groqResponse.status).json({ error: data.error?.message || 'Error en Groq API' });
      
    }

    const reply = data.choices?.[0]?.message?.content || 'Sin respuesta disponible.';
    const timestamp = new Date().toISOString();

    // 4. Guardar consulta en el historial de Firestore para GET /api/ai/history
    await db.collection('users').doc(uid).collection('advisor_history').add({
      question: message.trim(),
      reply,
      contextoCartera,
      timestamp
    });

    return res.status(200).json({
      advisor: 'Nexo Advisor',
      reply,
      contextoCartera,
      timestamp
    });
  } catch (error) {
    console.error('Error en askAdvisor:', error);
    return res.status(500).json({ error: 'Error interno al consultar a Nexo Advisor.' });
  }
};

exports.getAdvisorHistory = async (req, res) => {
  try {
    const uid = req.user.uid;
    const snapshot = await db
      .collection('users')
      .doc(uid)
      .collection('advisor_history')
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get();

    const history = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    return res.status(200).json({ history });
  } catch (error) {
    console.error('Error en getAdvisorHistory:', error);
    return res.status(500).json({ error: 'Error al obtener el historial de consultas.' });
  }
};