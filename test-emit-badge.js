// Script de prueba para la emisión de badge
const testEmitBadge = async () => {
  console.log('🧪 Iniciando prueba de emisión de badge...');
  
  const testData = {
    badge_template_id: "1fe92f1a-6a4c-49fe-b0a1-e7142c332fdb",
    recipient_email: "alien@vreinconsulting.com",
    recipient_first_name: "Alien",
    recipient_last_name: "Martinez",
    credential_id: "ac07c3ae-99dc-49c9-836c-63263561e9ae",
    issuer_user_id: "dcc54309-2db6-4200-9819-465eaf0050c1"
  };

  console.log('📤 Datos de prueba:', testData);

  try {
    const response = await fetch('https://ekbhvkkuxwfujmndmcuh.supabase.co/functions/v1/emit-badge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVrYmh2a2t1eHdmdWptbmRtY3VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNjM5MjEsImV4cCI6MjA3MDgzOTkyMX0.FazCEcJuA2bnydLKZWbTdfY3sGtNPG8QEvai9U_a7YU',
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVrYmh2a2t1eHdmdWptbmRtY3VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNjM5MjEsImV4cCI6MjA3MDgzOTkyMX0.FazCEcJuA2bnydLKZWbTdfY3sGtNPG8QEvai9U_a7YU'
      },
      body: JSON.stringify(testData)
    });

    console.log('📈 Status:', response.status);
    console.log('📋 Headers:', Object.fromEntries(response.headers.entries()));

    const result = await response.text();
    console.log('📄 Respuesta:', result);

    if (response.ok) {
      console.log('✅ Prueba exitosa!');
      try {
        const jsonResult = JSON.parse(result);
        console.log('🎯 Datos procesados:', jsonResult);
      } catch (e) {
        console.log('⚠️  No se pudo parsear como JSON');
      }
    } else {
      console.log('❌ Error en la prueba:', response.status, result);
    }
  } catch (error) {
    console.error('💥 Error de conexión:', error);
  }
};

// Ejecutar la prueba
testEmitBadge();