import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

console.log('🚀 Starting emit-badge function...');

serve(async (req) => {
  console.log(`📨 Request received: ${req.method} ${req.url}`);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('✅ Handling CORS preflight');
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📖 Reading request body...');
    const requestBody = await req.json();
    console.log('📤 Request data:', JSON.stringify(requestBody, null, 2));
    
    const { 
      badge_template_id, 
      recipient_email, 
      recipient_first_name, 
      recipient_last_name, 
      credential_id, 
      issuer_user_id 
    } = requestBody;

    // Validate required fields
    if (!badge_template_id || !recipient_email || !recipient_first_name || !recipient_last_name) {
      const error = 'Missing required fields';
      console.error('❌', error);
      return new Response(JSON.stringify({ 
        success: false, 
        error,
        received: { badge_template_id, recipient_email, recipient_first_name, recipient_last_name }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('🔑 Checking environment variables...');
    const secretKey = Deno.env.get('BADGECLAIMED_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    console.log('Environment check:', {
      secretKey: secretKey ? 'PRESENT' : 'MISSING',
      supabaseUrl: supabaseUrl ? 'PRESENT' : 'MISSING',
      supabaseKey: supabaseKey ? 'PRESENT' : 'MISSING'
    });

    if (!secretKey) {
      const error = 'BADGECLAIMED_SECRET_KEY not configured';
      console.error('❌', error);
      return new Response(JSON.stringify({ success: false, error }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Initialize Supabase client
    console.log('🔗 Initializing Supabase client...');
    const supabase = createClient(supabaseUrl!, supabaseKey!);

    // Prepare API payload
    const apiPayload = {
      badge_template_id,
      recipient_email,
      recipient_first_name,
      recipient_last_name,
    };
    
    console.log('🎯 Calling BadgeClaimed API...');
    console.log('URL: https://api.badgeclaimed.com/prod/api/badges/public-issue');
    console.log('Payload:', JSON.stringify(apiPayload, null, 2));

    const badgeResponse = await fetch('https://api.badgeclaimed.com/prod/api/badges/public-issue', {
      method: 'POST',
      headers: {
        'X-Secret-Key': secretKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(apiPayload),
    });

    console.log('📊 BadgeClaimed API Response:', {
      status: badgeResponse.status,
      statusText: badgeResponse.statusText,
      headers: Object.fromEntries(badgeResponse.headers.entries())
    });

    const badgeData = await badgeResponse.json();
    console.log('📋 BadgeClaimed API Data:', JSON.stringify(badgeData, null, 2));

    if (!badgeResponse.ok) {
      const error = `BadgeClaimed API error: ${badgeResponse.status} - ${JSON.stringify(badgeData)}`;
      console.error('❌', error);
      return new Response(JSON.stringify({ success: false, error, badgeData }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create emission record in database
    console.log('💾 Creating emission record in database...');
    const emissionData = {
      credential_id: credential_id || null,
      issuer_user_id: issuer_user_id || null,
      recipient_email,
      recipient_first_name,
      recipient_last_name,
      status: 'emitted',
      badge_claimed_emission_id: badgeData.id || badgeData.badge_id || badgeData.emission_id || null,
      api_response: badgeData,
    };
    
    console.log('💾 Emission data:', JSON.stringify(emissionData, null, 2));

    const { data: emission, error: emissionError } = await supabase
      .from('emissions')
      .insert(emissionData)
      .select()
      .single();

    if (emissionError) {
      console.error('💥 Database error:', emissionError);
      return new Response(JSON.stringify({ 
        success: false, 
        error: `Database error: ${emissionError.message}`,
        emissionError 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('✅ Emission record created:', JSON.stringify(emission, null, 2));
    console.log('🎉 Badge emission completed successfully!');
    
    return new Response(JSON.stringify({ 
      success: true, 
      emission,
      badge_data: badgeData,
      message: `Badge successfully emitted to ${recipient_email}`
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    const e = error as Error;
    console.error('💥 Unexpected error in emit-badge function:', error);
    console.error('🔍 Error details:', {
      name: e.name,
      message: e.message,
      stack: e.stack
    });
    
    return new Response(JSON.stringify({ 
      success: false, 
      error: e.message,
      errorType: e.name,
      timestamp: new Date().toISOString(),
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

console.log('✅ emit-badge function initialized and ready');