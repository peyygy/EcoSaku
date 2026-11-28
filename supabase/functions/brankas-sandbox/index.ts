const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Metode request tidak didukung.' }, 405);
  }

  if (!request.headers.get('authorization')) {
    return jsonResponse({ error: 'Silakan masuk untuk menjalankan tes sandbox.' }, 401);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Request sandbox tidak valid.' }, 400);
  }

  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('acknowledgedSandbox' in payload) ||
    payload.acknowledgedSandbox !== true
  ) {
    return jsonResponse({ error: 'Konfirmasi penggunaan data sandbox diperlukan.' }, 400);
  }

  const apiKey = Deno.env.get('BRANKAS_API_KEY')?.trim();
  if (!apiKey) {
    return jsonResponse({
      error: 'Brankas sandbox belum dikonfigurasi. Admin perlu menambahkan BRANKAS_API_KEY di Edge Function Secrets.',
    }, 503);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let brankasResponse: Response;
  try {
    brankasResponse = await fetch('https://statement.sandbox.bnk.to/v1/statement-retrieval', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        bank_code: 'DUMMY_BANK_PERSONAL',
        credential: { identifier: 'user+1@domain.com' },
      }),
      signal: controller.signal,
    });
  } catch (error) {
    console.error('Brankas sandbox request failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : 'Unknown request error',
    });
    return jsonResponse({ error: 'Tidak dapat terhubung ke Brankas sandbox.' }, 502);
  } finally {
    clearTimeout(timeout);
  }

  if (!brankasResponse.ok) {
    let providerError: string | undefined;
    try {
      const errorBody: unknown = await brankasResponse.json();
      if (typeof errorBody === 'object' && errorBody !== null) {
        const details: string[] = [];
        for (const [field, value] of Object.entries(errorBody)) {
          if (['code', 'error', 'message'].includes(field) && typeof value === 'string') {
            details.push(value);
          }
        }
        providerError = details.join(' | ').slice(0, 400);
      }
    } catch (error) {
      console.error('Could not parse Brankas error response', {
        name: error instanceof Error ? error.name : 'UnknownError',
      });
    }

    console.error('Brankas sandbox rejected statement request', {
      status: brankasResponse.status,
      requestId: brankasResponse.headers.get('x-request-id'),
      providerError,
    });
    return jsonResponse({
      error: `Brankas sandbox menolak permintaan (HTTP ${brankasResponse.status}). Periksa izin Statement pada API key.`,
    }, 502);
  }

  let result: unknown;
  try {
    result = await brankasResponse.json();
  } catch {
    return jsonResponse({ error: 'Respons Brankas sandbox tidak valid.' }, 502);
  }

  if (
    typeof result !== 'object' ||
    result === null ||
    !('statement_id' in result) ||
    typeof result.statement_id !== 'string'
  ) {
    return jsonResponse({ error: 'Brankas tidak mengembalikan ID permintaan statement.' }, 502);
  }

  return jsonResponse({
    statementId: result.statement_id,
    status: 'status' in result && typeof result.status === 'string' ? result.status : 'unknown',
  });
});
