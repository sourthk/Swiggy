// Real Swiggy MCP responses captured at the SPJIMR "College" address on
// 17 Dec 2026, ~9:30 PM. Used ONLY as a labelled SNAPSHOT fallback when the
// live Swiggy servers can't be reached and no newer snapshot exists.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const t = (text) => ({ content: [{ type: 'text', text }] });

const biryaniRestaurants = {"restaurants":[{"id":"1162876","name":"ITC Master Chef Creations (Ad)","cuisines":["North Indian","Biryani","Kebabs","rolls","Desserts"],"avgRating":4.3,"totalRatings":"816","costForTwo":"₹650 for two","areaName":"Andheri","distanceKm":1,"deliveryTimeMinutes":30,"deliveryTimeRange":"25-30 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2026/7/1/9bf51168-ef4c-4e60-b13c-a81d2f9dc1e4_0d887acf-c65d-46b1-abc8-50ba0885f50d.png_compressed","availabilityStatus":"OPEN"},{"id":"815277","name":"House of Biryan- Biryani, Kepsa and More (HOB) (Ad)","cuisines":["Biryani","Kebabs","Rolls","North Indian","Mughlai","Indian","Hyderabadi","Tandoor","Desserts","Beverages"],"avgRating":4.2,"totalRatings":"2.0K+","costForTwo":"₹300 for two","areaName":"Andheri West","distanceKm":2,"deliveryTimeMinutes":25,"deliveryTimeRange":"20-25 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/ihezayqrjjvwfauue8xa","availabilityStatus":"OPEN"},{"id":"328885","name":"Charcoal Eats - Biryani & Beyond (Ad)","cuisines":["Biryani","Kebabs","North Indian","Mughlai"],"avgRating":4.2,"totalRatings":"4.1K+","costForTwo":"₹400 for two","areaName":"PRAKASH ROAD","distanceKm":2.2,"deliveryTimeMinutes":23,"deliveryTimeRange":"20-25 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2026/2/9/e5f439eb-477e-4cee-8705-dd3752fe20d7_fd663233-b0c0-4829-9ab5-7dcec800c003.jpg","availabilityStatus":"OPEN"},{"id":"956552","name":"Persian Darbar (Ad)","cuisines":["North Indian","Biryani"],"avgRating":4.2,"totalRatings":"7.8K+","costForTwo":"₹500 for two","areaName":"Four Bungalows","distanceKm":1.8,"deliveryTimeMinutes":33,"deliveryTimeRange":"30-40 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2026/5/21/5e303495-e412-4c2e-bb52-4a5ebf6cf3c8_695a072b-0050-4b63-8ac7-d3bd371deed1.jpg","availabilityStatus":"OPEN"},{"id":"344424","name":"Borivali Biryani Centre (BBC) (Ad)","cuisines":["Biryani","Chinese","North Indian","Punjabi","Kebabs","Afghani"],"avgRating":4.3,"totalRatings":"6.6K+","costForTwo":"₹600 for two","areaName":"Andheri West","distanceKm":1.8,"deliveryTimeMinutes":25,"deliveryTimeRange":"20-25 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/423a6531a7f4eaddfc8412a54ccb502e","availabilityStatus":"OPEN"},{"id":"375944","name":"Sadak Chaap (Ad)","cuisines":["North Indian","Biryani","Tandoor","Punjabi","rolls","Mughlai","Kebabs"],"avgRating":4.1,"totalRatings":"7.6K+","costForTwo":"₹400 for two","areaName":"Andheri West","distanceKm":1.4,"deliveryTimeMinutes":27,"deliveryTimeRange":"20-25 MINS","veg":true,"imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/yvnyqihydwjsbdqjifku","availabilityStatus":"OPEN"}]};

const pizzaRestaurants = {"restaurants":[{"id":"1136931","name":"La Pino'z Pizza (Ad)","cuisines":["Pizzas","Italian","Pastas","Mexican","Desserts","Beverages","Snacks","Combos","Fast Food"],"avgRating":4,"totalRatings":"3.2K+","costForTwo":"₹200 for two","areaName":"Andheri W","distanceKm":2.8,"deliveryTimeMinutes":35,"deliveryTimeRange":"30-35 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2026/7/19/7e9ddca5-e869-481e-bf9d-d7d91776f68c_2e838396-9343-4c67-b0df-932978e29217.jpeg","availabilityStatus":"OPEN"},{"id":"608592","name":"Pizza Hut (Ad)","cuisines":["Pizzas"],"avgRating":4.1,"totalRatings":"3.8K+","costForTwo":"₹350 for two","areaName":"Jogeshwari West","distanceKm":2.1,"deliveryTimeMinutes":28,"deliveryTimeRange":"25-30 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2025/5/7/e4a3d9a3-9997-4b73-accc-b029abeb1cc9_83eb91d8-7d3d-4463-8e7e-9188ba95bcf7.jpg_compressed","availabilityStatus":"OPEN"},{"id":"391273","name":"Hundo Pizza (Ad)","cuisines":["Pizzas","Italian","Pastas","Fast Food","Healthy Food","Beverages"],"avgRating":4.5,"totalRatings":"5.4K+","costForTwo":"₹600 for two","areaName":"Oshiwara","distanceKm":2.8,"deliveryTimeMinutes":39,"deliveryTimeRange":"35-45 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2024/10/3/f27c864a-9806-47c1-8c48-f7a834a6692c_0748523f-061b-46be-b7d0-7a9349ba6564.jpg","availabilityStatus":"OPEN"},{"id":"15676","name":"PizzaExpress (Ad)","cuisines":["Pizzas","Italian"],"avgRating":4.1,"totalRatings":"7.7K+","costForTwo":"₹600 for two","areaName":"Veera Desai","distanceKm":1.9,"deliveryTimeMinutes":31,"deliveryTimeRange":"25-30 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2025/10/23/6f1eebbe-fb99-434d-ab9c-d907eb6954f2_a1c12f6f-d866-4bd3-903e-f1defac6b338.jpg","availabilityStatus":"OPEN"},{"id":"324351","name":"Tossin Pizza (Ad)","cuisines":["Pizzas","Italian","Beverages","Desserts"],"avgRating":4.2,"totalRatings":"3.3K+","costForTwo":"₹600 for two","areaName":"Andheri West","distanceKm":2,"deliveryTimeMinutes":30,"deliveryTimeRange":"25-35 MINS","imageUrl":"https://media-assets.swiggy.com/swiggy/image/upload/9499cbc7e9ff6db71117a36f1820a08e","availabilityStatus":"OPEN"}]};

const biryaniDishes = `Found 10 menu items for "biryani":
1. Chicken Biryani [500 gm] (Boneless) - ₹577 | Non-veg | 4.6★ | ITC Master Chef Creations (restaurantId: 1162876) (ID: 178300075)
2. Chicken Tikka Biryani (4 Pieces) - ₹498 | Non-veg | 4.1★ | Persian Darbar (restaurantId: 956552) (ID: 198718064) [has addons]
3. Chicken Tikka Kepsa Biryani (430 Gms) - ₹379 | Non-veg | 4.0★ | House of Biryan- Biryani, Kepsa and More (HOB) (restaurantId: 815277) (ID: 184410195) [has addons]
4. Chicken Biryani Combo - ₹295 | Non-veg | 3.6★ | Persian Darbar (restaurantId: 956552) (ID: 154681366)
5. Special Chicken Hyderabadi Boneless Biryani - ₹359 | Non-veg | 4.2★ | Bikkgane Biryani (restaurantId: 198178) (ID: 68971208) [has addons]
6. Chicken Biryani - ₹410 | Non-veg | 4.4★ | Cafe Safar  (restaurantId: 35428) (ID: 7110631)
7. Chicken Tikka Biryani (Boneless) - ₹299 | Non-veg | 4.1★ | Cafe Simla (restaurantId: 91435) (ID: 26038273) [has addons]
8. Chicken Tikka Biryani (4 Pieces) - ₹498 | Non-veg | 4.5★ | Persia Darbar (restaurantId: 30193) (ID: 203839508) [has addons]`;

const hobMenu = `Menu for House of Biryan- Biryani, Kepsa and More (HOB) (ID: 815277) [image: https://media-assets.swiggy.com/swiggy/image/upload/RX_THUMBNAIL/IMAGES/VENDOR/2026/8/11/068f7ffb-0de7-49de-aa44-3fd20b034ff3_815277.JPG]
Page 1 - 8 of 8 categories.

## Recommended
  - Paneer Hyderabadi Biryani (430 Gms) - ₹359 | Veg, Bestseller, has addons [image: https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2025/10/13/22716265-e65b-4229-a425-ecc9aa4e380d_78101ab6-ee66-4646-a6d3-b75631541a81.jpg] (ID: 184507530)
  - Afghani Chicken Tikka Biryani (430 Gms) - ₹379 | Non-veg, Bestseller, has addons [image: https://media-assets.swiggy.com/swiggy/image/upload/ihezayqrjjvwfauue8xa] (ID: 184507537)
  - Afghani Chicken Tikka Mini Biryani Bowl - ₹239 | Non-veg, Bestseller, has addons [image: https://media-assets.swiggy.com/swiggy/image/upload/FOOD_CATALOG/IMAGES/CMS/2026/9/15/ace58c37-1e5e-4411-b5f8-9fbd80584a44_05c71972-287e-4dce-ba8e-eb0e583cb68d.png_compressed] (ID: 210861061)
## Mini Biryani Bowls (300gms)
  ### Chicken Biryani
    - Chicken Tikka Kepsa Mini Biryani Bowl - ₹239 | Non-veg, has addons (ID: 210861065)
    - Dum Hyderabadi Murg Mini Biryani Bowl - ₹249 | Non-veg, has addons (ID: 211281642)
    - Smoked Chicken Tikka Mandi Mini Biryani Bowl - ₹219 | Non-veg, has addons (ID: 213612648)
    - Chicken Seekh Mini Biryani Bowl - ₹209 | Non-veg, has addons (ID: 213612642)
    - Hob Signature Murg Mini Biryani Bowl - ₹219 | Non-veg, has addons (ID: 213612644)
  ### Egg Biryani
    - Egg And Potato Mini Biryani Bowl - ₹189 | Non-veg, has addons (ID: 213612650)
  ### Veg Biryani
    - Koyla Smoked Paneer Tikka Mini Biryani Bowl - ₹239 | Veg, has addons (ID: 211281643)
    - Hyderabadi Dum Soya Chaap Mini Biryani Bowl - ₹209 | Veg, has addons (ID: 211285534)
    - Paneer Tikka Kepsa Mini Biryani Bowl - ₹239 | Veg, has addons (ID: 213612652)
    - Hob Subz Mini Biryani Bowl - ₹209 | Veg, has addons (ID: 210861068)
## Value Biryanis (430gms)
  ### Chicken & Egg Biryani
    - Chicken Tikka Kepsa Biryani (430 Gms) - ₹379 | Non-veg, Bestseller, has addons (ID: 184410195)
    - Dum Hyderabadi Murg Biryani Boneless (430 Gms) - ₹379 | Non-veg, Bestseller, has addons (ID: 188448002)
    - Classic Chicken Biryani (430 Gms) [Boneless] - ₹369 | Non-veg, has addons (ID: 184507533)
    - Egg Biryani (430 Gms) - ₹319 | Non-veg, has addons (ID: 186594928)
  ### Veg Biryani
    - Koyla Smoked Paneer Tikka Biryani (430 Gms) - ₹379 | Veg, Bestseller, has addons (ID: 184507527)
    - Aloo Biryani (430 Gms) - ₹269 | Veg, Bestseller, has addons (ID: 184507536)
    - Classic Veg Biryani (430 Gms) - ₹349 | Veg, has addons (ID: 184507529)
  ### Mutton Biryani
    - Mutton Seekh Biryani (430 Gms) - ₹399 | Non-veg, has addons (ID: 188447999)
## Starters - Kebabs, Galautis & More
  ### Appetizers
    - Chicken Baida Roti - ₹260 | Non-veg, has addons (ID: 133218600)
    - Make Your Own Platter (Myop) - ₹299 | Non-veg, has addons (ID: 201148300)
    - Make Your Own Platter (Myop) Veg - ₹299 | Veg, has addons (ID: 201277102)
    - Lasooni Paneer Tikka (6pcs) - ₹335 | Veg, has addons (ID: 217700841)
    - Tandoori Paneer Tikka (6pcs) - ₹335 | Veg, has addons (ID: 217700842)
## Biryani (600gms, 1kg, 2kg)
  ### Chicken And Egg Biryani
    - Afghani Chicken Tikka Biryani [Boneless] - ₹469 | Non-veg, Bestseller, has variants, has addons (ID: 180986508)
    - Classic Chicken Biryani [Boneless] - ₹439 | Non-veg, has variants, has addons (ID: 180986526)
## Meri Wali Biryani (Build Your Own Biryani)
  - Meri Wali Biryani Non-veg - ₹399 | Non-veg, has variants, has addons (ID: 133218660)`;

const lapinozMenu = `Menu for La Pino'z Pizza (ID: 1136931) [image: https://media-assets.swiggy.com/swiggy/image/upload/RX_THUMBNAIL/IMAGES/VENDOR/2025/7/7/088700f5-17e0-4773-9aea-bdfb354714f2_1136931.jpg]
Page 1 - 8 of 8 categories.

## Sides
  ### Garlic Sticks
    - Paneer Tikka Stuffed Garlic Bread - ₹219 | Veg, has addons (ID: 175748958)
    - Garlic Bread Stick - ₹155 | Veg, has addons (ID: 193441351)
    - Cheezo Garlic Bread Stick - ₹155 | Veg, Bestseller (ID: 175748955)
    - Mutton Keema Stuffed Garlic Bread - ₹229 | Non-veg, has addons (ID: 175748960)
  ### Pasta
    - Italiano Pasta Veg - ₹209 | Veg, has addons (ID: 175748964)
    - Italiano Pasta Non-veg - ₹209 | Non-veg, has addons (ID: 175748968)
  ### Dip
    - Cheesey Dip - ₹30 | Veg (ID: 193441354)
    - Peri Peri Dip - ₹30 | Veg (ID: 175748999)
## Personal Pizza Slice
  ### Personal Slice Veg Pizza.
    - Makhani Do Pyaza Personal Giant Slice (22.5 Cm) - ₹164 | Veg, Bestseller, has addons (ID: 175748658)
    - Margherita Pizza Personal Giant Slice (22.5 Cm) - ₹164 | Veg, has addons (ID: 175748656)
    - Paneer 65 Personal Giant Slice (22.5 Cm) - ₹299 | Veg, has addons (ID: 175748676)
  ### Personal Slice Non Veg Pizza.
    - Exotic Tikka Pizza Personal Giant Slice (22.5 Cm) - ₹225 | Non-veg, has addons (ID: 175748684)
    - Texas Bbq'ed Pizza Personal Giant Slice (22.5 Cm) - ₹225 | Non-veg, has addons (ID: 175748685)
    - Chicken 65 Personal Giant Slice (22.5 Cm) - ₹325 | Non-veg, has addons (ID: 175748695)
## Classic Pizzas For Classic Maniacs
  ### Classic Pizzas Veg
    - Onions & Paneer Pizza - ₹165 | Veg, Bestseller (ID: 175748939)
    - Veg Loaded - ₹239 | Veg (ID: 175748935)
  ### Classic Pizzas Non-veg
    - Bbq Chicken - ₹155 | Non-veg, Bestseller (ID: 193441343)
    - Chicken Tikka & Chicken Salami - ₹189 | Non-veg, Bestseller (ID: 193441346)
    - Non Veg Loaded - ₹235 | Non-veg (ID: 175748943)
  ### Classic Pizzas Pack Of 4
    - Non Veg Pack Of 4 - ₹619 | Non-veg (ID: 193441350)
    - Premium Veg Pack Of 4 - ₹549 | Veg (ID: 193441349)`;

const dineoutCafe = `Found 28 restaurant(s) matching "cafe", showing 6. 22 more available, call again with offset=6.
1. Blondie House - American, Bakery | 3.9★ | ₹2000 for two | Andheri West (ID: 1460550)
2. Kefi - Coffee, Bakery | 4.5★ | ₹800 for two | Andheri West (ID: 1259354)
3. Bayleaf Cafe - Italian, Bakery | 4.4★ | ₹1000 for two | Juhu (ID: 659310)
4. Journal - Continental, Italian | 4.6★ | ₹500 for two | Santacruz West (ID: 945107)
5. The Brooks Bistro - Italian, Bakery | 4.7★ | ₹1000 for two | Malad West (ID: 854250)
6. Greenr Cafe - Healthy Food, American | 4.5★ | ₹1200 for two | Oberoi Garden City, Goregaon (ID: 1397902)`;

const kefiSlots = `Found 406 slot(s) across 7 day(s). Availability per date:
Booking params per date (slotId/itemId differ by date AND by deal):
  2026-12-18 [FREE]: slotId=1, itemId="1259354-741436"
  2026-12-18 [PAID ₹25 Pre-Book]: slotId=1, itemId="1259354-980907" - "Flat 20% off on Total Bill"
  2026-12-18 [PAID ₹25 Pre-Book]: slotId=1, itemId="1259354-1493790" - "Flat 15% off on Total Bill"

Slots for 2026-12-18:
  Lunch: 12:00 PM→1797575400, 12:30 PM→1797577200, 01:00 PM→1797579000
  Dinner: 07:00 PM→1797600600, 07:30 PM→1797602400, 08:00 PM→1797604200, 08:30 PM→1797606000, 09:00 PM→1797607800`;


export const FIXTURES = {
  food_restaurants_biryani: t(JSON.stringify(biryaniRestaurants)),
  food_restaurants_pizza: t(JSON.stringify(pizzaRestaurants)),
  food_dishes_biryani: t(biryaniDishes),
  food_menu_815277: t(hobMenu),
  food_menu_1136931: t(lapinozMenu),
  dineout_search_cafe: t(dineoutCafe),
  dineout_slots_1259354: t(kefiSlots),
};
