/* Herbs & Cellar sample: starting content and the facts behind it.
   Every value says where it came from. Anything the restaurant has not confirmed is marked,
   and the pages are written so that an unconfirmed value is never shown as a fact.
   The owner desk edits the menu, the notice, hours, closed dates and capacity rules through store.js. */
window.HC = {
  name: 'Herbs & Cellar',
  place: 'SM City Cebu, North Wing, Level 2',
  address: 'SM City Cebu, North Wing, Level 2, Kaohsiung Rd, Mabolo, Cebu City',
  phone: '09176300603', phoneNice: '0917 630 0603', email: 'herbsandcellarcebu@gmail.com',
  facebook: 'https://www.facebook.com/p/Herbs-and-Cellar-61585365040079/',
  maps: 'https://www.google.com/maps/search/?api=1&query=Herbs+%26+Cellar+SM+City+Cebu',
  // Google listing, read on 20 Nov 2026. Shown with that date, never as a live number.
  google: { rating: 4.9, count: 411, checked: '20 November 2026' },

  settings: {
    // Google listing hours, minutes from midnight, Sunday = 0. Not yet confirmed by the restaurant.
    hours: { 0: [600, 1260], 1: [660, 1260], 2: [660, 1260], 3: [660, 1260], 4: [660, 1260], 5: [660, 1260], 6: [600, 1260] },
    hoursConfirmed: false,          // the guest site shows "Open now" only after the restaurant confirms its hours (tick box in Settings)
    slotStep: 30,
    lastRequestBefore: 60,          // sample rule: last requested time is an hour before closing
    closures: [],                    // [{date:'YYYY-MM-DD', note:''}]
    // SAMPLE capacity rules so the desk can show conflict handling. Not the restaurant's real numbers.
    rooms: {
      garden: { label: 'Garden dining room', seats: 40, minutes: 90, exclusive: false },
      cellar: { label: 'The Cellar room', seats: 12, minutes: 150, exclusive: true }
    },
    notice: { on: true, text: 'Planning a birthday or a team dinner? Ask about the private Cellar room.' }
  },

  cats: [['share', 'To share'], ['mains', 'Mains'], ['sweet', 'Sweet']],
  /* Published dishes are the ones that appear in photos taken at this branch.
     Hidden dishes come from press and mall posts: the owner publishes them once the kitchen confirms.
     price: null means "not confirmed", and the site says so. It is never shown as zero.
     diet: only labels the kitchen has confirmed. None have been, so every list is empty. */
  menu: [
    { id: 'paella-negra', cat: 'mains', name: 'Paella Negra', desc: 'Squid-ink rice with prawns and mussels.', img: 'paella-negra', signature: true },
    { id: 'garden-salad', cat: 'share', name: 'Garden Salad', desc: 'Fresh fruit and greens with edible flowers.', img: 'garden-salad', signature: true },
    { id: 'steak', cat: 'mains', name: 'Steak', desc: 'From the grill, with roasted garlic and fries.', img: 'steak', signature: true },
    { id: 'carbonara', cat: 'mains', name: 'Carbonara', desc: 'Topped with a soft egg, with garlic toast.', img: 'carbonara', signature: true },
    { id: 'calamari', cat: 'share', name: 'Calamari', desc: 'Crisp rings with a creamy dip and lemon.', img: 'calamari', signature: true },
    { id: 'cookie', cat: 'sweet', name: 'Cookie à la Mode', desc: 'Served warm, with ice cream.', img: 'cookie', signature: true },
    { id: 'salmon', cat: 'mains', name: 'Grilled Salmon', desc: 'On mushroom risotto.', img: 'salmon', w: 600 },
    { id: 'nachos', cat: 'share', name: 'Nachos, three dips', desc: 'Hummus, tomato hummus and baba ganoush.', img: 'mezze', w: 900 },
    { id: 'paella-burrata', cat: 'mains', name: 'Paella Burrata', desc: 'Paella finished with burrata.', state: 'hidden', unconfirmed: true },
    { id: 'lamb', cat: 'mains', name: 'Lamb chops', desc: 'With garlic mash.', state: 'hidden', unconfirmed: true },
    { id: 'sisig', cat: 'mains', name: 'Sisig', desc: '', state: 'hidden', unconfirmed: true },
    { id: 'fish-chips', cat: 'mains', name: 'Fish & Chips', desc: '', state: 'hidden', unconfirmed: true },
    { id: 'bruschetta', cat: 'share', name: 'Bruschetta', desc: '', state: 'hidden', unconfirmed: true },
    { id: 'ebi-roll', cat: 'share', name: 'Ebi Roll', desc: '', state: 'hidden', unconfirmed: true },
    { id: 'halo-halo', cat: 'sweet', name: 'Halo-Halo', desc: '', state: 'hidden', unconfirmed: true },
    { id: 'mais', cat: 'sweet', name: 'Mais con Yelo', desc: 'Sweet corn over shaved ice.', state: 'hidden', unconfirmed: true }
  ],

  /* Wine: general style matches, not the restaurant's bottle list. No bottle, glass price or stock is implied. */
  styles: {
    'white-crisp': { name: 'A crisp, mineral white', grapes: 'Albariño or Sauvignon Blanc', with: 'Shellfish, salads and anything with lemon.' },
    'white-round': { name: 'A round, gentle white', grapes: 'Chardonnay or Pinot Grigio', with: 'Cream sauces, egg and cheese.' },
    'rose': { name: 'A dry rosé', grapes: 'Provence-style rosé or Spanish rosado', with: 'A table sharing many different plates.' },
    'red-light': { name: 'A light, silky red', grapes: 'Pinot Noir', with: 'Salmon, mushrooms and roast chicken.' },
    'red-bold': { name: 'A bold, structured red', grapes: 'Cabernet Sauvignon or Malbec', with: 'Steak and anything off the grill.' },
    'sparkling': { name: 'A dry sparkling', grapes: 'Prosecco or Cava', with: 'Fried and salty food.' },
    'sweet': { name: 'A small glass of something sweet', grapes: 'Moscato or a tawny Port', with: 'Dessert.' }
  },
  pair: {
    'paella-negra': ['white-crisp', 'Squid ink and shellfish are rich and briny. A bright, mineral white cuts through and resets your palate.'],
    'garden-salad': ['white-crisp', 'Fruit, greens and flowers suit a wine that tastes of citrus and cut herbs.'],
    'steak': ['red-bold', 'Char and fat soften firm tannins, and the wine makes the steak taste beefier.'],
    'carbonara': ['white-round', 'Egg and cheese need body and a clean finish, without heavy oak.'],
    'calamari': ['sparkling', 'Cold bubbles against hot, crisp squid. The acidity does what the squeeze of lemon does.'],
    'cookie': ['sweet', 'A dessert wine should be at least as sweet as the dessert.'],
    'salmon': ['red-light', 'Salmon is the fish that takes a red. Pinot is gentle enough for it and earthy enough for the mushrooms.'],
    'nachos': ['rose', 'Three dips, three flavours. A dry rosé gets along with all of them.']
  }
};
