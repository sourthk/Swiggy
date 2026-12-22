// Where the prototype orders "to". This is the saved Swiggy address labelled
// "College" on the signed-in account (SPJIMR & Bhavans, Andheri West, Mumbai).
// If you sign in with a different Swiggy account, the app lists that account's
// addresses at startup - copy the right ID here.
export const ADDRESS_ID = 'd8s5ccc1d96uh269kom0__ASPS_wRXWu4Ap4evrzqWzq';

export const CAMPUS = {
  name: 'SPJIMR',
  area: 'Andheri West, Mumbai',
  lat: 19.124991,
  lng: 72.833774,
};

export const SERVERS = {
  food: 'https://mcp.swiggy.com/food',
  dineout: 'https://mcp.swiggy.com/dineout',
  scenes: 'https://mcp.swiggy.com/scenes',
};

export const PORT = 8787;

// Safety: the ONLY tools this app is allowed to call. Anything that places an
// order, books a table, takes a payment or edits addresses is deliberately
// missing, so the prototype can never spend money or change the account.
export const ALLOWED_TOOLS = {
  food: [
    'search_restaurants', 'search_menu', 'get_restaurant_menu',
    'update_food_cart', 'get_food_cart', 'flush_food_cart',
    'fetch_food_coupons', 'apply_food_coupon', 'get_payment_options',
    'get_addresses',
  ],
  dineout: ['search_restaurants_dineout', 'get_available_slots', 'get_restaurant_details'],
  // Scenes: read-only event discovery. No carts, no ticket orders.
  scenes: ['discover_events'],
};
