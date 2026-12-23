/* Everything about this concert that can change lives in this file.
   Fill in a value only when the producer or the venue has confirmed it in writing. Leave the rest as null:
   the page lists every null under "Still to be announced" by itself.

   status: 'preview'    not announced. Sample prices, sample seats, hidden from Google.
           'announced'  confirmed and public, tickets not on sale yet.
           'onsale'     tickets on sale. Needs seller.url and pricesConfirmed: true, or the page stays on 'announced'.
           'soldout' | 'postponed' | 'cancelled'   put the wording in notice.                                        */
window.CCC_EVENT = {
  status: 'preview',
  notice: null,                       // one plain sentence shown at the top when postponed or cancelled
  date: '2027-02-12',                 // YYYY-MM-DD
  doors: null,                        // '18:30' (24-hour, Philippine Time)
  start: null,                        // '20:00'
  support: null,                      // band and guest artists
  promoter: null,
  seller: {name: null, url: null},    // the official ticket seller and the exact page to buy from
  onSale: null,                       // 'Monday, 4 January 2027, 10:00 AM'
  pricesConfirmed: false,             // true removes every "sample price" label
  floorConfirmed: false,              // true once the producer's floor plan replaces the sample floor
  prices: {plat: 9500, gold: 6800, silver: 4500, lower: 2800, upper: 1500},
  rules: {
    ages: null, bags: null, id: null, reentry: null, refunds: null,
    transfers: null, payment: null, delivery: null, help: null, access: null
  }
};
(function (E) {
  if (E.status === 'onsale' && !(E.seller.url && E.pricesConfirmed)) { console.warn('On sale needs seller.url and pricesConfirmed. Showing "announced" instead.'); E.status = 'announced'; }
  document.documentElement.dataset.status = E.status;
})(window.CCC_EVENT);
