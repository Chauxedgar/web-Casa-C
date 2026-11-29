const { db } = require('../config/firebase');

exports.getProfile = async (req, res) => {
  try {
    const uid = req.user.uid;
    const userRef = db.collection('users').doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      return res.status(200).json({
        uid,
        email: req.user.email || '',
        displayName: req.user.name || '',
        perfilRiesgo: 'Moderado',
        nivelRiesgo: '4/7',
        horizontePrincipal: '5-10 años',
        objetivo: 'Crecimiento',
        capitalInicial: 0
      });
    }
  const data = doc.data();
    return res.status(200).json({
      uid,
      email: data.email || req.user.email || '',
      displayName: data.displayName || '',
      perfilRiesgo: data.perfilRiesgo || 'Moderado',
      nivelRiesgo: data.nivelRiesgo || '4/7',
      horizontePrincipal: data.horizontePrincipal || '5-10 años',
      objetivo: data.objetivo || 'Crecimiento',
      capitalInicial: Number(data.capitalInicial) || 0
    });
  } catch (error) {
    console.error('Error en getProfile:', error);
    return res.status(500).json({ error: 'Error al obtener el perfil del usuario.' });
  }
};
  

exports.getUserProfile = async (req, res) => {
  try {
    const uid = req.user.uid;
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      
      const initialProfile = {
        uid: uid,
        email: req.user.email || '',
        displayName: req.user.name || 'Inversor Casa C',
        telefono: '',
        residenciaFiscal: 'Colombia',
        idioma: 'Español',
        plan: 'Patrimonio',
        patrimonioSincronizado: 0,
        preferenciasInversion: {
          perfilRiesgo: 'Moderado',
          nivelRiesgo: '4/7',
          horizontePrincipal: '5-10 años',
          objetivo: 'Crecimiento',
          temasInteres: ['Tecnología', 'Sostenibilidad', 'Divisas']
        },
        notificaciones: {
          movimientosMercado: true,
          ideasAiAdvisor: true,
          resumenDiario: true,
          novedadesCasaC: false
        },
        createdAt: new Date().toISOString()
      };

      await userRef.set(initialProfile);
      return res.status(200).json(initialProfile);
    }

    return res.status(200).json(userDoc.data());
  } catch (error) {
    console.error('Error al obtener el perfil en Firestore:', error);
    return res.status(500).json({ error: 'Error interno del servidor al obtener el perfil.' });
  }
};

exports.updateUserProfile = async (req, res) => {
  try {
    const uid = req.user.uid;
    const {
      displayName,
      telefono,
      residenciaFiscal,
      idioma,
      preferenciasInversion,
      notificaciones
    } = req.body;

    const updatedFields = {
      ...(displayName !== undefined && { displayName }),
      ...(telefono !== undefined && { telefono }),
      ...(residenciaFiscal !== undefined && { residenciaFiscal }),
      ...(idioma !== undefined && { idioma }),
      ...(preferenciasInversion !== undefined && { preferenciasInversion }),
      ...(notificaciones !== undefined && { notificaciones }),
      updatedAt: new Date().toISOString()
    };

    await db.collection('users').doc(uid).set(updatedFields, { merge: true });

    return res.status(200).json({
      message: 'Perfil y preferencias actualizados correctamente',
      updatedFields
    });
  } catch (error) {
    console.error('Error al actualizar el perfil en Firestore:', error);
    return res.status(500).json({ error: 'Error interno del servidor al actualizar el perfil.' });
  }
};
exports.updateProfile = async (req, res) => {
  try {
    const uid = req.user.uid;
    const {
      displayName,
      perfilRiesgo,
      nivelRiesgo,
      horizontePrincipal,
      objetivo,
      capitalInicial
    } = req.body;

    const mapNivel = {
      Conservador: '2/7',
      Moderado: '4/7',
      Agresivo: '6/7'
    };

    const updatedData = {
      uid,
      email: req.user.email || '',
      displayName: displayName || '',
      perfilRiesgo: perfilRiesgo || 'Moderado',
      nivelRiesgo: nivelRiesgo || mapNivel[perfilRiesgo] || '4/7',
      horizontePrincipal: horizontePrincipal || '5-10 años',
      objetivo: objetivo || 'Crecimiento',
      capitalInicial: Number(capitalInicial) || 0,
      updatedAt: new Date().toISOString()
    };

    await db.collection('users').doc(uid).set(updatedData, { merge: true });

    return res.status(200).json({
      message: 'Perfil actualizado correctamente en Firestore.',
      profile: updatedData
    });
  } catch (error) {
    console.error('Error en updateProfile:', error);
    return res.status(500).json({ error: 'Error al actualizar el perfil del usuario.' });
  }
};