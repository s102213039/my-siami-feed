import { PostgrestClient } from '@supabase/postgrest-js';
import { RealtimeClient, type RealtimeChannel } from '@supabase/realtime-js';

let browserClient: BrowserSupabase | undefined;

export type BrowserSupabase = {
  from: PostgrestClient['from'];
  channel: RealtimeClient['channel'];
  removeChannel: (channel: RealtimeChannel) => Promise<string>;
};

export function resetSupabaseClient() {
  browserClient = undefined;
}

function publicEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }

  return { supabaseUrl, supabaseAnonKey };
}

export function getSupabase() {
  if (browserClient) return browserClient;

  const { supabaseUrl, supabaseAnonKey } = publicEnv();
  const headers = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
  };
  const rest = new PostgrestClient(new URL('rest/v1', supabaseUrl).href, {
    headers,
    schema: 'public',
  });
  const realtimeUrl = new URL('realtime/v1', supabaseUrl);
  realtimeUrl.protocol = realtimeUrl.protocol.replace('http', 'ws');
  const realtime = new RealtimeClient(realtimeUrl.href, {
    params: { apikey: supabaseAnonKey },
    accessToken: async () => supabaseAnonKey,
  });

  browserClient = {
    from: rest.from.bind(rest),
    channel: realtime.channel.bind(realtime),
    removeChannel: (channel) => realtime.removeChannel(channel),
  };
  return browserClient;
}
