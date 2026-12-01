import { supabase } from '../data'

// =============================================================================
// Broker dashboard (website) — server calls for the opened broker account
// (from Trader Login → My Accounts). Every call needs that account's pass.
// Throws Error('SESSION_EXPIRED') when the pass is no longer valid.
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

// ----------------------------------------------------------------- home
/** Tokens of the date + pending counts + last 7 days sales. date = 'YYYY-MM-DD' */
export const fetchBrokerHome = (token, date) => call('broker_web_home', { p_token: token, p_date: date })

/** One token: entry, auction, weight, patti. Returns { ok, token, auction, weight, patti } */
export const fetchBrokerToken = (token, number, date) =>
  call('broker_web_token', { p_token: token, p_number: Number(number), p_date: date })

// ----------------------------------------------------------------- farmer bill
/** Check one token for the farmer bill. Returns { ok, ...line } or { ok:false, error } */
export const fetchBillToken = (token, number, date) =>
  call('broker_web_bill_token', { p_token: token, p_number: Number(number), p_date: date })

/** items = [{ token_id, charge_type: 'utrai'|'mapai'|'hamali', charge_rate }] */
export const addToPending = (token, items) => call('broker_web_add_pending', { p_token: token, p_items: items })

/** Makes the bill. mode = 'CASH' | 'RTGS' | 'UPI' | 'CHEQUE 123 (SBI)' | 'OTHER: NEFT'. billTokenId = the bill is in the name of this
 *  token's farmer (tokens of different farmers can be in one bill); null = first token.
 *  The deduction is the crop's fixed Utrai (the server works it out). advance = ₹ (0 = none).
 *  Returns { ok, bill, broker, mandi, lines } */
export const makeFarmerBill = (token, items, mode, billTokenId = null, advance = 0) =>
  call('broker_web_make_farmer_bill', {
    p_token: token,
    p_items: items,
    p_payment_mode: mode,
    p_bill_token: billTokenId,
    p_advance: Number(advance) || 0,
  })

/** Same as makeFarmerBill but saves NOTHING: returns the bill's print data marked PREVIEW
 *  (the server makes it in a test run and undoes it) — shown before "Confirm", like the app */
export const previewFarmerBill = (token, items, mode, billTokenId = null, advance = 0) =>
  call('broker_web_farmer_bill_preview', {
    p_token: token,
    p_items: items,
    p_payment_mode: mode,
    p_bill_token: billTokenId,
    p_advance: Number(advance) || 0,
  })

/** Farmer name edit (from the bill Preview) — ONLY the name, ONCE (then only admin).
 *  tokenIds = the tokens of the bill being previewed, billTokenId = whose name the bill is in.
 *  Returns { ok, old_name, new_name } or { ok:false, error: 'edit_used'|'bad_name'|'same_name'|'already_billed' } */
export const editFarmerName = (token, tokenIds, billTokenId, name) =>
  call('broker_web_edit_farmer_name', { p_token: token, p_token_ids: tokenIds, p_bill_token: billTokenId, p_name: name })

/** Village edit (Dec 2026) — from the bill Preview, ANY number of times (before the bill).
 *  Returns { ok, old_village, new_village } or { ok:false, error: 'bad_village'|'same_village'|'already_billed' } */
export const editFarmerVillage = (token, tokenIds, billTokenId, village) =>
  call('broker_web_edit_farmer_village', { p_token: token, p_token_ids: tokenIds, p_bill_token: billTokenId, p_village: village })

/** Which tokens / bills had their farmer name changed:
 *  { ok, tokens: { token_id: old name }, bills: { bill_id: old name } } */
export const fetchFarmerNameInfo = (token, tokenIds = null, billIds = null) =>
  call('broker_web_farmer_name_info', { p_token: token, p_token_ids: tokenIds, p_bill_ids: billIds })

/** { ok, advance_on } — is the mandi's Advance switch on for farmer bills? */
export const fetchBillSettings = (token) => call('broker_web_bill_settings', { p_token: token })

/** Tokens of a date that are ready for a farmer bill (weighed, no bill, not in Pending) */
export const fetchReadyTokens = (token, date) => call('broker_web_ready_tokens', { p_token: token, p_date: date }).then((d) => d || [])

/** Print data of a saved farmer bill */
export const fetchFarmerBillPrint = (token, billId) =>
  call('broker_web_farmer_bill_print', { p_token: token, p_bill: billId })

// ----------------------------------------------------------------- progress + bin
/** My tokens of a date with their stage: { tokens: [...], bin_count } */
export const fetchBrokerProgress = (token, date) => call('broker_web_progress', { p_token: token, p_date: date })

/** My tokens that were not auctioned in their week (status 'expired') */
export const fetchBrokerBin = (token) => call('broker_web_bin', { p_token: token }).then((d) => d || [])

// ----------------------------------------------------------------- pending bills
/** All tokens in Pending Bills, with saved deduction (if any), rate and weight */
export const fetchPendingFarmers = (token) => call('broker_web_pending_farmers', { p_token: token }).then((d) => d || [])

/** Take one token out of Pending (no bill is made) */
export const removePending = (token, pendingId) =>
  call('broker_web_remove_pending', { p_token: token, p_pending_id: pendingId })

// ----------------------------------------------------------------- buyer bill
/** Everything sold to buyers that is not on a buyer bill yet (with buyer_name) */
export const fetchUnbilledBuyerItems = (token) =>
  call('broker_web_pending', { p_token: token, p_kind: 'buyer' }).then((d) => d || [])

/** Makes ONE bill for all unbilled items of a buyer (old screen — kept so nothing else breaks) */
export const makeBuyerBill = (token, buyerId, brokeragePercent, tokenIds, applyTds = false) =>
  call('broker_web_make_buyer_bill', {
    p_token: token,
    p_buyer: buyerId,
    p_brokerage_percent: brokeragePercent,
    p_token_ids: tokenIds,
    p_apply_tds: !!applyTds,
  })

/** Same as the app: cards per buyer + date + crop (last 30 days). Each line has the crop's
 *  fixed brokerage_percent from Admin. Card: { buyer_profile_id, buyer_name, commodity_name,
 *  bill_date, lines, waiting_tokens, ready_to_send, sent_bill{id, bill_no, total_amount} } */
export const fetchOpenBuyerBills = (token, date = null) =>
  call('broker_web_open_buyer_bills', { p_token: token, p_date: date }).then((d) => d || [])

/** Sends (makes) the bill of one card — brokerage is the crop's fixed %. Returns print data,
 *  or { ok:false, error:'changed' | 'nothing' } */
export const sendBuyerBill = (token, buyerId, date, tokenIds, applyTds = false, crop = null) =>
  call('broker_web_send_buyer_bill', {
    p_token: token,
    p_buyer: buyerId,
    p_date: date,
    p_token_ids: tokenIds,
    p_apply_tds: !!applyTds,
    p_crop: crop,
  })

/** Adds late tokens to an already sent bill ("Add to Bill No. X"). Returns print data */
export const mergeBuyerBill = (token, billId, tokenIds) =>
  call('broker_web_merge_buyer_bill', { p_token: token, p_bill: billId, p_token_ids: tokenIds })

/** Print data of a saved buyer bill */
export const fetchBuyerBillPrint = (token, billId) => call('broker_web_buyer_bill_print', { p_token: token, p_bill: billId })

// ----------------------------------------------------------------- transfer bill
/** { me, brokers: [{ id, name, firm }] } — other active brokers of my mandi */
export const fetchTransferSetup = (token) => call('broker_web_transfer_setup', { p_token: token })

/** My tokens in a date range that can be transferred: { ok, items, skipped: { reason: count } } */
export const fetchTransferItems = (token, from, to) => call('broker_web_transfer_items', { p_token: token, p_from: from, p_to: to })

/** One token (by number + date): { ok, ...line } or { ok:false, error } */
export const fetchTransferToken = (token, number, date) =>
  call('broker_web_transfer_token', { p_token: token, p_number: Number(number), p_date: date })

/** Saves the transfer. Returns print data { ok, transfer, from, to, mandi, lines } */
export const makeTransfer = (token, toBrokerId, tokenIds) =>
  call('broker_web_make_transfer', { p_token: token, p_to_broker: toBrokerId, p_token_ids: tokenIds })

/** Print data of a saved transfer */
export const fetchTransferPrint = (token, transferId) => call('broker_web_transfer_print', { p_token: token, p_transfer: transferId })

// ----------------------------------------------------------------- export
/** All bills of a period. from/to = 'YYYY-MM-DD' or null (= everything).
 *  kinds = { farmer, buyer, transfer } booleans */
export const fetchBrokerExport = (token, from, to, kinds) =>
  call('broker_web_export', {
    p_token: token,
    p_from: from || null,
    p_to: to || null,
    p_farmer: !!kinds.farmer,
    p_buyer: !!kinds.buyer,
    p_transfer: !!kinds.transfer,
  })

// ----------------------------------------------------------------- reports
/** Seller Register: { ok, firm, mandi, rows: [one per farmer bill] }. from/to = 'YYYY-MM-DD' */
export const fetchSellerRegister = (token, from, to) => call('broker_web_seller_register', { p_token: token, p_from: from, p_to: to })

/** Changes the admin made to my tokens (last `days` days), same list as the app */
export const fetchAdminEdits = (token, days = 30) => call('broker_web_admin_edits', { p_token: token, p_days: days }).then((d) => d || [])