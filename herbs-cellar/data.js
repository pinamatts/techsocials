/* Herbs & Cellar sample site: starting content. The owner desk (owner/) edits the menu, the notice and the
   closed dates; the site reads them through cms.js.
   Dish names come from guest photos, reviews and press. No prices are published anywhere, so none are shown
   until the restaurant types them into the desk. Pairings are classic style matches, a first draft for the
   cellar team to replace with their real bottles. */
window.HC = {
  phone: '09176300603', phoneNice: '0917 630 0603', email: 'herbsandcellarcebu@gmail.com', messenger: 'https://m.me/61585365040079',
  // real hours from Google (minutes from midnight): Mon to Fri 11am to 9pm, Sat and Sun 10am to 9pm
  open: { 0: [600, 1260], 1: [660, 1260], 2: [660, 1260], 3: [660, 1260], 4: [660, 1260], 5: [660, 1260], 6: [600, 1260] },
  lastSeat: 1200,
  notice: { on: true, text: 'Planning a birthday or a team dinner? The Cellar room seats your whole group at one long table under the wine wall.' },
  cats: [['share', 'To share'], ['mains', 'Mains'], ['sweet', 'Sweet']],
  menu: [
    { id: 'paella-negra', cat: 'mains', name: 'Paella Negra', desc: 'Squid-ink rice loaded with prawns and mussels. The dish reviewers keep coming back for.', img: 'paella-negra', star: true },
    { id: 'garden-salad', cat: 'share', name: 'Garden Salad', desc: 'Mostly fruit, very fresh, scattered with edible flowers.', img: 'garden-salad', veg: true, star: true },
    { id: 'salmon', cat: 'mains', name: 'Grilled Salmon', desc: 'On a mushroom risotto.', img: 'salmon-risotto', star: true },
    { id: 'steak', cat: 'mains', name: 'Steak', desc: 'Off the grill, with roasted garlic.', img: 'steak', star: true },
    { id: 'nachos', cat: 'share', name: 'Nachos, three dips', desc: 'Classic hummus, tomato hummus and baba ganoush.', img: 'nachos', veg: true, star: true },
    { id: 'carbonara', cat: 'mains', name: 'Carbonara', desc: 'Topped with a soft egg, garlic toast on the side.', img: 'carbonara', star: true },
    { id: 'calamari', cat: 'share', name: 'Calamari', desc: 'Crisp rings with a creamy dip and lemon.', img: 'calamari' },
    { id: 'paella-burrata', cat: 'mains', name: 'Paella Burrata', desc: 'Paella finished with burrata.' },
    { id: 'lamb', cat: 'mains', name: 'Lamb chops', desc: 'With garlic mash.' },
    { id: 'sisig', cat: 'mains', name: 'Sisig', desc: 'The sizzling classic.' },
    { id: 'fish-chips', cat: 'mains', name: 'Fish & Chips', desc: 'The classic.' },
    { id: 'bruschetta', cat: 'share', name: 'Bruschetta', desc: 'To share while you choose.', veg: true },
    { id: 'ebi-roll', cat: 'share', name: 'Ebi Roll', desc: 'To start the table.' },
    { id: 'cookie', cat: 'sweet', name: 'Cookie à la Mode', desc: 'Chocolate chip, served warm, with ice cream.', img: 'cookie', veg: true },
    { id: 'halo-halo', cat: 'sweet', name: 'Halo-Halo', desc: 'The classic, for the sweet finish.', veg: true },
    { id: 'mais', cat: 'sweet', name: 'Mais con Yelo', desc: 'Sweet corn over shaved ice.', veg: true }
  ],
  // kind: white | red | rose | bubbly | sweet  (drives the colour in the glass)
  pair: {
    'paella-negra': { kind: 'white', style: 'A crisp, salty white', grapes: 'Albariño or Sauvignon Blanc', why: 'Squid ink and shellfish are rich and briny. A bright, mineral white cuts through and resets your palate for the next spoonful.' },
    'paella-burrata': { kind: 'rose', style: 'A dry rosé', grapes: 'Provence-style or Spanish rosado', why: 'Creamy burrata wants freshness, saffron rice wants a little fruit. Dry rosé does both.' },
    'garden-salad': { kind: 'white', style: 'A zesty, herbal white', grapes: 'Sauvignon Blanc', why: 'Fruit, greens and edible flowers match a wine that tastes of citrus and cut herbs.' },
    'salmon': { kind: 'red', style: 'A light, silky red', grapes: 'Pinot Noir', why: 'Salmon is the fish that loves red. Pinot is gentle enough for it and earthy enough for the mushroom risotto.' },
    'steak': { kind: 'red', style: 'A bold, structured red', grapes: 'Cabernet Sauvignon or Malbec', why: 'Char and fat soften firm tannins, and the wine in turn makes the steak taste beefier.' },
    'lamb': { kind: 'red', style: 'A spiced, savoury red', grapes: 'Syrah or Rioja', why: 'Lamb has a gamey sweetness that peppery, savoury reds were made for.' },
    'carbonara': { kind: 'white', style: 'A round, gentle white', grapes: 'Chardonnay or Pinot Grigio', why: 'Egg and cheese need body and a clean finish, without oak that shouts.' },
    'sisig': { kind: 'bubbly', style: 'Something cold with bubbles', grapes: 'Prosecco or Cava', why: 'Sizzling, salty and a little sour. Bubbles scrub the richness and keep the table reaching back in.' },
    'fish-chips': { kind: 'bubbly', style: 'A dry sparkling', grapes: 'Cava or Brut', why: 'Anything fried is better with bubbles. The acidity does what the squeeze of lemon does.' },
    'calamari': { kind: 'bubbly', style: 'A dry sparkling', grapes: 'Prosecco', why: 'Light, crisp and cold against hot, crunchy squid.' },
    'nachos': { kind: 'rose', style: 'A chilled rosé', grapes: 'Dry rosé', why: 'Three dips, three flavours. Rosé is the one glass that gets along with all of them.' },
    'bruschetta': { kind: 'red', style: 'A bright Italian red', grapes: 'Chianti or Sangiovese', why: 'Tomato has its own acidity, and Sangiovese is the grape that grew up beside it.' },
    'ebi-roll': { kind: 'white', style: 'A crisp, clean white', grapes: 'Pinot Grigio', why: 'Delicate prawn wants a wine that stays out of the way.' },
    'cookie': { kind: 'sweet', style: 'A small glass of something sweet', grapes: 'Moscato or a tawny Port', why: 'Dessert wine should be at least as sweet as the dessert. Warm chocolate and cold ice cream can take it.' }
  },
  reviews: [
    'Dining here is so worth it. The only other thing better than their food is their service.',
    'We had a wonderful experience celebrating my son\'s birthday here! Everything made the celebration extra special.',
    'The prices offer great value for the quality and portions. Booking was also incredibly easy.'
  ]
};
