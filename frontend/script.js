async function handleSubmit(e) {
  e.preventDefault();
  console.log('📝 Formulario enviado');

  const nombre = document.getElementById('nombre').value.trim();
  const correo = document.getElementById('correo').value.trim();
  const password = document.getElementById('password').value;
  const tipo_socio = document.getElementById('tipo').value;

  const sexoEls = document.getElementsByName('sexo');
  let sexo = 'No especificar';
  for (const r of sexoEls) {
    if (r.checked) {
      sexo = r.value;
      break;
    }
  }

  const experiencia = document.getElementById('experiencia').value.trim();
  const membresia_familiar = document.getElementById('familiar').checked;

  console.log('Datos del formulario:', {
    nombre,
    correo,
    sexo,
    tipo_socio,
    membresia_familiar,
    experiencia: experiencia.substring(0, 50) + '...'
  });

  // Validación en el cliente
  if (!nombre || !correo || !password) {
    alert('Completa los campos requeridos.');
    console.warn('⚠️ Campos requeridos faltan');
    return;
  }

  // Validar email básico
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(correo)) {
    alert('Por favor ingresa un correo válido');
    console.warn('⚠️ Correo inválido:', correo);
    return;
  }

  const confirmar = confirm('Simular pago de membresía por $500. ¿Deseas continuar?');

  if (!confirmar) {
    alert('Pago cancelado');
    console.log('❌ Usuario canceló el pago');
    return;
  }

  try {
    // Primero verificar que el servidor está funcionando
    console.log('🔍 Verificando conexión con el servidor...');
    const healthRes = await fetch('/api/health');
    
    if (!healthRes.ok) {
      throw new Error(`Servidor no disponible: ${healthRes.status}`);
    }

    const healthData = await healthRes.json();
    console.log('✅ Servidor disponible:', healthData);

    // REGISTRAR USUARIO
    console.log('👤 Registrando usuario...');
    const resUser = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre_completo: nombre,
        correo,
        password,
        tipo_socio,
        sexo,
        experiencia,
        membresia_familiar
      })
    });

    console.log('Respuesta de registro:', {
      status: resUser.status,
      statusText: resUser.statusText
    });

    const dataUser = await resUser.json();
    console.log('Data del usuario:', dataUser);

    if (!resUser.ok) {
      throw new Error(dataUser.error || 'Error al registrar usuario');
    }

    const usuario_id = dataUser.user.id;
    console.log('✅ Usuario registrado con ID:', usuario_id);

    // REGISTRAR PAGO SIMULADO
    console.log('💳 Registrando pago...');
    const resPago = await fetch('/api/pagos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usuario_id,
        monto: 500,
        metodo: 'simulado',
        status: 'approved',
        referencia: 'SIM-' + Date.now()
      })
    });

    console.log('Respuesta de pago:', {
      status: resPago.status,
      statusText: resPago.statusText
    });

    const dataPago = await resPago.json();
    console.log('Data del pago:', dataPago);

    if (!resPago.ok) {
      throw new Error('Registro completado, pero no se pudo registrar el pago: ' + (dataPago.error || ''));
    }

    console.log('✅ Pago registrado correctamente');
    alert('Registro y pago simulados correctamente. Bienvenido al club.');

    // Redirigir después de un pequeño delay
    setTimeout(() => {
      window.location.href = '/';
    }, 1000);

  } catch (err) {
    console.error('❌ Error en el proceso:', err);
    console.error('Tipo de error:', err.name);
    console.error('Mensaje:', err.message);
    
    // Mostrar error más específico al usuario
    if (err.message.includes('NetworkError') || err.message.includes('Failed to fetch')) {
      alert('❌ Error de conexión: No se puede conectar con el servidor. Verifica que el servidor está funcionando en http://localhost:3000');
    } else {
      alert('❌ Error: ' + err.message);
    }
  }
}

// Log cuando se carga el script
console.log('✅ script.js cargado correctamente');
