// Telegram Bot Webhook -> broadcasts seller's swipe-reply to customer's live Supabase Realtime channel
// Zero database storage: routes purely via [chat:<channelId>] tag in reply_to_message.text

async function sendTelegramReply(
  botToken: string,
  chatId: string,
  text: string,
  replyToMessageId?: number
) {
  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      ...(replyToMessageId ? { reply_to_message_id: replyToMessageId } : {}),
    }),
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const expectedSecret = Deno.env.get('TELEGRAM_WEBHOOK_SECRET');
  const incomingSecret = req.headers.get('x-telegram-bot-api-secret-token');
  if (expectedSecret && incomingSecret !== expectedSecret) {
    return new Response('Forbidden', { status: 403 });
  }

  const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
  const allowedChatId = Deno.env.get('TELEGRAM_CHAT_ID');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!botToken || !allowedChatId || !supabaseUrl || !serviceRoleKey) {
    return new Response('Misconfigured', { status: 500 });
  }

  let update: {
    message?: {
      message_id?: number;
      chat?: { id?: number | string };
      text?: string;
      reply_to_message?: { text?: string; caption?: string };
    };
  };

  try {
    update = await req.json();
  } catch {
    return new Response('ok', { status: 200 });
  }

  const msg = update.message;
  if (!msg || !msg.text) {
    return new Response('ok', { status: 200 });
  }

  // Only accept replies from the owner's configured Telegram chat
  if (String(msg.chat?.id ?? '') !== String(allowedChatId)) {
    return new Response('ok', { status: 200 });
  }

  const replyText = msg.text.trim();
  if (!replyText || replyText.startsWith('/start')) {
    return new Response('ok', { status: 200 });
  }

  const repliedSource =
    msg.reply_to_message?.text || msg.reply_to_message?.caption || '';
  const match = repliedSource.match(/\[chat:([a-zA-Z0-9_-]{8,64})\]/);

  if (!match) {
    await sendTelegramReply(
      botToken,
      allowedChatId,
      '↩️ Swipe-reply directly to a customer 💬 LIVE CHAT message so I know who to send your reply to.',
      msg.message_id
    );
    return new Response('ok', { status: 200 });
  }

  const channelId = match[1];
  const broadcastRes = await fetch(
    `${supabaseUrl}/realtime/v1/api/broadcast`,
    {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            topic: `chat:${channelId}`,
            event: 'seller_reply',
            payload: {
              id: crypto.randomUUID(),
              sender: 'seller',
              body: replyText,
              createdAt: new Date().toISOString(),
            },
          },
        ],
      }),
    }
  );

  if (!broadcastRes.ok) {
    const errText = await broadcastRes.text();
    console.error('Realtime broadcast error:', broadcastRes.status, errText);
    await sendTelegramReply(
      botToken,
      allowedChatId,
      '⚠️ Could not deliver reply to customer browser.',
      msg.message_id
    );
  }

  return new Response('ok', { status: 200 });
});
