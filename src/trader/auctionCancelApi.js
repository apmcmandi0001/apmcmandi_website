import { supabase } from '../data'

// =============================================================================
// Broker "Farmer refused rate" on the website (Dec 2026)
//   cancelWindow   → how many seconds are left to cancel (server clock)
//   cancelAuction  → cancel the auction: mode 'withdrawn' (take back) or 'reauction'
//   Same rules as the app: own token, before weighing, within the mandi's minutes
//   (default 60) after the auction. Throws Error('SESSION_EXPIRED') when logged out.
// =============================================================================

async function call(fn, params) {
  if (!supabase) throw new Error('offline')
  const { data, error } = await supabase.rpc(fn, params)
  if (error) {
    if (String(error.message).includes('SESSION_EXPIRED')) throw new Error('SESSION_EXPIRED')
    throw error
  }
  return data
}

/** { ok, minutes, auction_time, seconds_left } */
export const cancelWindow = (tokenId) => call('auction_cancel_window', { p_token_id: tokenId })

/** { ok, status } or { ok:false, error: 'time_over'|'already_weighed'|'no_auction'|'not_your_token'|… } */
export const cancelAuction = (token, tokenId, mode, reason) =>
  call('broker_web_cancel_auction', { p_token: token, p_token_id: tokenId, p_mode: mode, p_reason: reason })