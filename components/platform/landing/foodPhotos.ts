/**
 * Food photos for the landing page: free Unsplash pictures, each checked by eye to show the dish its
 * name says. Each section uses its own pictures, so the page does not show the same burger again and again.
 * The image optimizer resizes them (images.unsplash.com is allowed in next.config.ts).
 */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`;

export const FOOD = {
  // Burgers and fast food
  classicBurger: unsplash("1568901346375-23c9450c58cd"),
  doubleSmash: unsplash("1553979459-d2229ba7433b"),
  cheeseburger: unsplash("1565299507177-b0ac66763828"),
  baconBurger: unsplash("1586190848861-99aa4a171e90"),
  burgerAndFries: unsplash("1594212699903-ec8a3eca50f5"),
  moodyBurgers: unsplash("1550547660-d9450f859349"),
  crispyChickenBurger: unsplash("1606755962773-d324e0a13086"),
  friedChicken: unsplash("1626082927389-6cd097cdc6ec"),
  chickenWings: unsplash("1567620832903-9fc6debc209f"),
  loadedFries: unsplash("1573080496219-bb080dd4f877"),
  fries: unsplash("1630384060421-cb20d0e0649d"),
  onionRings: unsplash("1639024471283-03518883512d"),
  loadedHotDog: unsplash("1619740455993-9e612b1af08a"),
  // Other kitchens
  pepperoniPizza: unsplash("1628840042765-356cda07504e"),
  sushiPlatter: unsplash("1553621042-f6e147245754"),
  ramen: unsplash("1569718212165-3a8278d5f624"),
  streetTacos: unsplash("1599974579688-8dbdd335c77f"),
  biryani: unsplash("1563379091339-03b21ab4a4f8"),
  butterChicken: unsplash("1565557623262-b51c2513a641"),
  saladBowl: unsplash("1512621776951-a57141f2eefd"),
  avocadoToast: unsplash("1541519227354-08fa5d50c44d"),
  platedFish: unsplash("1559847844-5315695dadae"),
  // Bakes and desserts
  croissants: unsplash("1555507036-ab1f4038808a"),
  chocolateCake: unsplash("1578985545062-69928b1d9587"),
  cheesecake: unsplash("1524351199678-941a58a3df50"),
  sundae: unsplash("1563805042-7684c019e1cb"),
  donuts: unsplash("1551106652-a5bcf4b29ab6"),
  brownies: unsplash("1606313564200-e75d5e30476c"),
};
