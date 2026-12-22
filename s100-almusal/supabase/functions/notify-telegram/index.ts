import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('639')) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 10 && digits.startsWith('9')) {
    return `0${digits}`;
  }
  return digits;
}

function formatOptions(
  options: Record<string, string | boolean | null> | null
): string {
  if (!options) return '';
  const labels: Record<string, string> = {
    sunny_side_up: 'Sunny-Side Up',
    scrambled: 'Scrambled',
    soft_boiled: 'Soft Boiled',
    hard_boiled: 'Hard Boiled',
    tamagoyaki: 'Tamagoyaki (+₱50)',
    garlic: 'Garlic Rice',
    plain: 'Plain Rice',
  };
  const parts: string[] = [];
  if (typeof options.egg === 'string' && options.egg) {
    parts.push(labels[options.egg] ?? options.egg);
  }
  if (typeof options.rice === 'string' && options.rice) {
    parts.push(labels[options.rice] ?? options.rice);
  }
  if (typeof options.extraEgg === 'string' && options.extraEgg) {
    parts.push(`Extra ${labels[options.extraEgg] ?? options.extraEgg} (+₱25)`);
  }
  if (typeof options.extraRice === 'string' && options.extraRice) {
    const extraRicePrice = options.extraRice === 'garlic' ? 45 : 35;
    parts.push(
      `Extra ${labels[options.extraRice] ?? options.extraRice} (+₱${extraRicePrice})`
    );
  }
  if (options.addAtchara === true) {
    parts.push('Add Atchara (+₱25)');
  }
  return parts.join(' • ');
}

async function sendTelegramMessage(text: string): Promise<{ sent: boolean; reason?: string }> {
  const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID');

  if (!botToken || !chatId) {
    console.warn('TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID secret is not set');
    return { sent: false, reason: 'telegram_not_configured' };
  }

  const res = await fetch(
    `https://api.telegram.org/bot${botToken}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    console.error('Telegram API error:', res.status, errText);
    return { sent: false, reason: `telegram_http_${res.status}` };
  }

  return { sent: true };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Server environment misconfigured' }, 500);
  }

  const authHeader = req.headers.get('Authorization');

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const action = String(payload.action ?? '');
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  // Public/guest-capable live chat relay to Telegram (zero DB storage)
  if (action === 'send_chat') {
    const channelId = String(payload.channel_id ?? '').trim();
    const body = String(payload.message ?? '').trim();
    const orderCode = payload.order_code
      ? String(payload.order_code).trim()
      : '';

    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(channelId)) {
      return jsonResponse({ error: 'Invalid chat session' }, 400);
    }
    if (!body || body.length > 1000) {
      return jsonResponse(
        { error: 'Message must be between 1 and 1000 characters.' },
        400
      );
    }

    let senderLine = '👤 Guest Neighbor';
    if (authHeader) {
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data } = await userClient.auth.getUser();
      if (data.user) {
        const { data: profile } = await adminClient
          .from('profiles')
          .select('username, full_name, tower, unit_number, contact_number')
          .eq('user_id', data.user.id)
          .maybeSingle();
        if (profile) {
          senderLine = `👤 ${profile.full_name} (@${profile.username}) • ${profile.tower}, Unit ${profile.unit_number} • ${profile.contact_number}`;
        }
      }
    }

    const telegramText = [
      '💬 LIVE CHAT — Sinag S100',
      senderLine,
      orderCode ? `🧾 Re: #${orderCode}` : null,
      '------------------',
      body,
      '------------------',
      `↩️ Swipe-reply to answer • [chat:${channelId}]`,
    ]
      .filter(Boolean)
      .join('\n');

    const tg = await sendTelegramMessage(telegramText);
    if (!tg.sent) {
      return jsonResponse(
        { error: 'Could not reach kitchen right now. Please try again.' },
        502
      );
    }
    return jsonResponse({ ok: true, telegramSent: true });
  }

  // Public mobile-number OTP login: Step 1 (request/resend 6-digit OTP via Telegram)
  if (action === 'login_otp_request') {
    const normalizedPhone = normalizePhone(String(payload.phone ?? ''));
    if (normalizedPhone.length < 10 || normalizedPhone.length > 13) {
      return jsonResponse(
        { error: 'Please enter a valid mobile number (e.g. 0917...)' },
        400
      );
    }

    const { data: profiles, error: profilesErr } = await adminClient
      .from('profiles')
      .select(
        'user_id, username, full_name, tower, unit_number, contact_number, phone_verified, created_at'
      )
      .order('phone_verified', { ascending: false })
      .order('created_at', { ascending: false });

    if (profilesErr) {
      return jsonResponse({ error: 'Could not look up mobile number.' }, 500);
    }

    const profile = (profiles ?? []).find(
      (p) => normalizePhone(String(p.contact_number ?? '')) === normalizedPhone
    );

    if (!profile) {
      return jsonResponse(
        {
          error:
            'No account found with that mobile number. Place your first order to create an account!',
        },
        404
      );
    }

    const { data: existingOtp } = await adminClient
      .from('signup_otps')
      .select('created_at')
      .eq('user_id', profile.user_id)
      .maybeSingle();

    if (
      existingOtp?.created_at &&
      Date.now() - new Date(existingOtp.created_at).getTime() < 20_000
    ) {
      return jsonResponse(
        {
          error:
            'OTP was just requested. Please wait 20 seconds before requesting again.',
        },
        429
      );
    }

    const otpCode = generateSixDigitOtp();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { error: otpError } = await adminClient.from('signup_otps').upsert(
      {
        user_id: profile.user_id,
        otp_code: otpCode,
        expires_at: expiresAt,
        attempts: 0,
        created_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (otpError) {
      return jsonResponse({ error: 'Could not create login OTP.' }, 500);
    }

    const isResend = Boolean(payload.is_resend);
    const infoMessage = [
      isResend
        ? '🔁 LOGIN OTP RESEND — Sinag S100'
        : '📲 MOBILE LOGIN OTP — Sinag S100',
      `👤 ${profile.full_name} (@${profile.username})`,
      `📍 Sunshine 100 • ${profile.tower} - Unit ${profile.unit_number}`,
      `📱 Mobile: ${profile.contact_number}`,
      `🔐 Login OTP: ${otpCode} (valid 15 mins)`,
      `👇 Copy & text the next message to ${profile.contact_number}:`,
    ].join('\n');

    const smsTemplate = `Magandang araw! Your Sinag S100 login code is: ${otpCode}. Enter this code on the Sinag S100 site to log in. Valid for 15 minutes. Salamat, Kapitbahay!`;

    const tg = await sendTelegramMessage(infoMessage);
    if (tg.sent) {
      await sendTelegramMessage(smsTemplate);
    } else {
      return jsonResponse(
        { error: 'Could not send login OTP right now. Please try again.' },
        502
      );
    }

    return jsonResponse({ ok: true, telegramSent: true });
  }

  // Public mobile-number OTP login: Step 2 (verify 6-digit OTP & mint single-use Auth link token)
  if (action === 'login_otp_verify') {
    const normalizedPhone = normalizePhone(String(payload.phone ?? ''));
    const inputCode = String(payload.code ?? '').trim();

    if (normalizedPhone.length < 10 || normalizedPhone.length > 13) {
      return jsonResponse({ error: 'Invalid mobile number.' }, 400);
    }
    if (!/^\d{6}$/.test(inputCode)) {
      return jsonResponse({ error: 'Please enter the 6-digit OTP code.' }, 400);
    }

    const { data: profiles } = await adminClient
      .from('profiles')
      .select('user_id, contact_number, phone_verified, created_at')
      .order('phone_verified', { ascending: false })
      .order('created_at', { ascending: false });

    const profile = (profiles ?? []).find(
      (p) => normalizePhone(String(p.contact_number ?? '')) === normalizedPhone
    );

    if (!profile) {
      return jsonResponse({ error: 'Account not found for that mobile number.' }, 404);
    }

    const { data: otpRow, error: fetchError } = await adminClient
      .from('signup_otps')
      .select('otp_code, expires_at, attempts')
      .eq('user_id', profile.user_id)
      .single();

    if (fetchError || !otpRow) {
      return jsonResponse(
        { error: 'No active login OTP found. Request a new code.' },
        400
      );
    }

    if (otpRow.attempts >= 5) {
      return jsonResponse(
        { error: 'Too many incorrect attempts. Request a new OTP code.' },
        429
      );
    }

    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
      return jsonResponse(
        { error: 'OTP expired. Tap Resend OTP for a new code.' },
        400
      );
    }

    if (otpRow.otp_code !== inputCode) {
      await adminClient
        .from('signup_otps')
        .update({ attempts: otpRow.attempts + 1 })
        .eq('user_id', profile.user_id);
      return jsonResponse({ error: 'Incorrect OTP code. Please try again.' }, 400);
    }

    // Consume OTP and mark phone verified
    await adminClient
      .from('profiles')
      .update({ phone_verified: true })
      .eq('user_id', profile.user_id);
    await adminClient
      .from('signup_otps')
      .delete()
      .eq('user_id', profile.user_id);

    const { data: userData, error: userErr } =
      await adminClient.auth.admin.getUserById(profile.user_id);

    if (userErr || !userData?.user?.email) {
      return jsonResponse({ error: 'Could not load account credentials.' }, 500);
    }

    const { data: linkData, error: linkErr } =
      await adminClient.auth.admin.generateLink({
        type: 'magiclink',
        email: userData.user.email,
      });

    if (linkErr || !linkData?.properties?.hashed_token) {
      return jsonResponse(
        { error: 'Could not create login session. Please try again.' },
        500
      );
    }

    return jsonResponse({
      ok: true,
      token_hash: linkData.properties.hashed_token,
    });
  }

  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  // 1. NEW SIGNUP / RESEND OTP -> generate 6-digit OTP, store in signup_otps, ping Telegram
  if (action === 'signup_otp') {
    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .select('username, full_name, tower, unit_number, contact_number, phone_verified')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile) {
      return jsonResponse({ error: 'Customer profile not found' }, 404);
    }

    if (profile.phone_verified) {
      return jsonResponse({ ok: true, alreadyVerified: true });
    }

    const otpCode = generateSixDigitOtp();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { error: otpError } = await adminClient.from('signup_otps').upsert(
      {
        user_id: user.id,
        otp_code: otpCode,
        expires_at: expiresAt,
        attempts: 0,
      },
      { onConflict: 'user_id' }
    );

    if (otpError) {
      return jsonResponse({ error: 'Could not create OTP' }, 500);
    }

    const isResend = Boolean(payload.is_resend);
    const locationLine = profile.unit_number
      ? `📍 Sunshine 100 • ${profile.tower} - Unit ${profile.unit_number}`
      : '📍 Sunshine 100 (Address to be confirmed at checkout)';
    const infoMessage = [
      isResend
        ? '🔁 OTP RESEND REQUEST — Sinag S100'
        : '🆕 NEW CUSTOMER SIGNUP — Sinag S100',
      `👤 ${profile.full_name} (@${profile.username})`,
      locationLine,
      `📱 Mobile: ${profile.contact_number}`,
      `🔐 OTP: ${otpCode} (valid 24h)`,
      `👇 Copy & text the next message to ${profile.contact_number}:`,
    ].join('\n');

    const smsTemplate = `Magandang araw! Your Sinag S100 verification code is: ${otpCode}. Enter this code on the Sinag S100 site to verify your number. Salamat, Kapitbahay!`;

    const tg = await sendTelegramMessage(infoMessage);
    if (tg.sent) {
      await sendTelegramMessage(smsTemplate);
    }
    return jsonResponse({ ok: true, telegramSent: tg.sent, reason: tg.reason });
  }

  // 2. VERIFY OTP -> check 6-digit code and mark profiles.phone_verified = true
  if (action === 'verify_otp') {
    const inputCode = String(payload.code ?? '').trim();
    if (!/^\d{6}$/.test(inputCode)) {
      return jsonResponse({ error: 'Please enter the 6-digit OTP code.' }, 400);
    }

    const { data: otpRow, error: fetchError } = await adminClient
      .from('signup_otps')
      .select('otp_code, expires_at, attempts')
      .eq('user_id', user.id)
      .single();

    if (fetchError || !otpRow) {
      return jsonResponse(
        { error: 'No active OTP found. Tap Resend OTP to request a new code.' },
        400
      );
    }

    if (otpRow.attempts >= 5) {
      return jsonResponse(
        { error: 'Too many incorrect attempts. Tap Resend OTP for a new code.' },
        429
      );
    }

    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
      return jsonResponse(
        { error: 'OTP expired. Tap Resend OTP for a new code.' },
        400
      );
    }

    if (otpRow.otp_code !== inputCode) {
      await adminClient
        .from('signup_otps')
        .update({ attempts: otpRow.attempts + 1 })
        .eq('user_id', user.id);
      return jsonResponse({ error: 'Incorrect OTP code. Please try again.' }, 400);
    }

    await adminClient
      .from('profiles')
      .update({ phone_verified: true })
      .eq('user_id', user.id);

    await adminClient.from('signup_otps').delete().eq('user_id', user.id);

    return jsonResponse({ ok: true, verified: true });
  }

  // 3. NEW ORDER -> load authoritative order + items and send Telegram alert
  if (action === 'new_order') {
    const orderId = String(payload.order_id ?? '');
    if (!orderId) {
      return jsonResponse({ error: 'Missing order_id' }, 400);
    }

    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .select('*, order_items(product_name, unit_price, quantity, options)')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      return jsonResponse({ error: 'Order not found' }, 404);
    }

    const items = (order.order_items ?? []) as {
      product_name: string;
      unit_price: number;
      quantity: number;
      options: Record<string, string | null> | null;
    }[];

    const itemLines = items
      .map((i) => {
        const opt = formatOptions(i.options);
        const lineTotal = Number(i.unit_price) * i.quantity;
        return opt
          ? `• ${i.quantity}x ${i.product_name} [${opt}] (₱${lineTotal})`
          : `• ${i.quantity}x ${i.product_name} (₱${lineTotal})`;
      })
      .join('\n');

    const dropoffLabel =
      order.dropoff_preference === 'lobby'
        ? 'Drop off at Lobby'
        : 'Deliver to Unit Door';

    const paymentLine =
      order.payment_method === 'cod'
        ? `COD${order.cod_change_for ? ` (Change for ₱${order.cod_change_for})` : ' (Exact cash / Transfer on delivery)'}`
        : `${order.payment_method === 'gcash' ? 'GCash' : 'Bank Transfer'} (${order.payment_reference ? `Ref: ${order.payment_reference}` : 'TO PAY — Ref pending'})`;

    const header =
      order.status === 'to_pay'
        ? `⏳ NEW ORDER (TO PAY) #${order.order_code}`
        : `🍳 NEW ALMUSAL ORDER #${order.order_code}`;

    const orderLocationLine =
      order.dropoff_preference === 'lobby'
        ? `📍 Sunshine 100 • ${order.tower} Lobby${
            order.unit_number && order.unit_number !== 'Lobby Pickup'
              ? ` (${order.unit_number})`
              : ''
          }`
        : `📍 Sunshine 100 • ${order.tower} - Unit ${order.unit_number}`;

    const message = [
      header,
      orderLocationLine,
      `👤 ${order.customer_name} • 📱 ${order.contact_number}`,
      `🚪 ${dropoffLabel}`,
      `------------------`,
      itemLines,
      order.notes ? `📝 Notes: ${order.notes}` : null,
      `------------------`,
      `💰 TOTAL: ₱${Number(order.total_amount)}`,
      `💳 ${paymentLine}`,
    ]
      .filter(Boolean)
      .join('\n');

    const tg = await sendTelegramMessage(message);
    return jsonResponse({ ok: true, telegramSent: tg.sent, reason: tg.reason });
  }

  // 4. ATTACH PAYMENT REF OR SWITCH TO COD on customer's own 'to_pay' order
  if (action === 'update_order_payment') {
    const orderId = String(payload.order_id ?? '');
    const mode = String(payload.mode ?? ''); // 'reference' | 'cod'

    if (!orderId || !['reference', 'cod'].includes(mode)) {
      return jsonResponse({ error: 'Invalid payment update request' }, 400);
    }

    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      return jsonResponse({ error: 'Order not found' }, 404);
    }

    if (order.status !== 'to_pay') {
      return jsonResponse(
        { error: 'Only orders with "To Pay" status can be updated.' },
        400
      );
    }

    if (mode === 'reference') {
      const ref = String(payload.payment_reference ?? '').trim();
      if (!ref) {
        return jsonResponse({ error: 'Please enter a payment reference.' }, 400);
      }

      const method =
        payload.payment_method === 'gcash' || payload.payment_method === 'bank_transfer'
          ? payload.payment_method
          : order.payment_method;

      const { error: updateErr } = await adminClient
        .from('orders')
        .update({
          payment_method: method,
          payment_reference: ref,
          status: 'pending',
        })
        .eq('id', order.id);

      if (updateErr) {
        return jsonResponse({ error: updateErr.message }, 500);
      }

      const tg = await sendTelegramMessage(
        [
          `💳 PAYMENT SUBMITTED #${order.order_code}`,
          `👤 ${order.customer_name} (${order.tower} - Unit ${order.unit_number})`,
          `📱 ${order.contact_number}`,
          `💰 ₱${Number(order.total_amount)} via ${method === 'gcash' ? 'GCash' : 'Bank Transfer'}`,
          `🧾 Ref #: ${ref}`,
          `✅ Status updated: TO PAY → PENDING`,
        ].join('\n')
      );

      return jsonResponse({ ok: true, status: 'pending', telegramSent: tg.sent });
    }

    // mode === 'cod'
    const codChangeFor =
      payload.cod_change_for !== null &&
      payload.cod_change_for !== undefined &&
      String(payload.cod_change_for).trim() !== ''
        ? Number(payload.cod_change_for)
        : null;

    const { error: updateErr } = await adminClient
      .from('orders')
      .update({
        payment_method: 'cod',
        payment_reference: null,
        cod_change_for: codChangeFor,
        status: 'pending',
      })
      .eq('id', order.id);

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500);
    }

    const tg = await sendTelegramMessage(
      [
        `💵 SWITCHED TO COD #${order.order_code}`,
        `👤 ${order.customer_name} (${order.tower} - Unit ${order.unit_number})`,
        `📱 ${order.contact_number}`,
        `💰 ₱${Number(order.total_amount)} • COD${codChangeFor ? ` (Change for ₱${codChangeFor})` : ' (Exact cash / Transfer on delivery)'}`,
        `✅ Status updated: TO PAY → PENDING`,
      ].join('\n')
    );

    return jsonResponse({ ok: true, status: 'pending', telegramSent: tg.sent });
  }

  return jsonResponse({ error: 'Unknown action' }, 400);
});
