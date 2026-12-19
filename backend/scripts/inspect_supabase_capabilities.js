import dotenv from 'dotenv';
dotenv.config();

async function checkOpenApi() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log('--- SUPABASE API CAPABILITIES INSPECTION ---');
  console.log('URL:', url);
  console.log('Key prefix:', key ? key.slice(0, 15) + '...' : 'NONE');

  try {
    const res = await fetch(`${url}/rest/v1/`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`
      }
    });

    if (!res.ok) {
      console.log('PostgREST root query returned status:', res.status, res.statusText);
      const text = await res.text();
      console.log('Response body:', text);
      return;
    }

    const json = await res.json();
    console.log('PostgREST OpenAPI Version:', json.swagger || json.openapi);
    console.log('Exposed Schema Definitions:');
    const defs = Object.keys(json.definitions || {});
    defs.forEach(d => console.log(' - ' + d));

    console.log('\nExposed API Paths / RPCs:');
    const paths = Object.keys(json.paths || {});
    paths.forEach(p => console.log(' - ' + p));

  } catch (err) {
    console.error('Error fetching OpenAPI spec:', err.message);
  }
}

checkOpenApi();

