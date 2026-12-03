-- Basic foods from USDA FoodData Central, SR Legacy (April 2018), which is in the public domain.
-- The comment of each row names its entry there. Values are per 100 g of the edible part.
-- Carbohydrates are without fibre, as on European labels; the USDA counts fibre in.
-- To correct or add foods later, write a new migration.
INSERT INTO "foods" ("id", "source", "name", "kcal", "protein_g", "carbs_g", "fat_g", "updated_at") VALUES
  -- 170567: Nuts, almonds
  ('01a23c8b-4722-7372-822b-273251df98b7', 'USDA', 'Almonds', 579, 21.2, 9.1, 49.9, CURRENT_TIMESTAMP),
  -- 171688: Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4722-7f43-9add-f47e7b50b7e5', 'USDA', 'Apple, with skin', 52, 0.26, 11.4, 0.17, CURRENT_TIMESTAMP),
  -- 171697: Apricots, raw
  ('01a23c8b-4722-7893-acdb-fd1b84babff0', 'USDA', 'Apricot', 48, 1.4, 9.1, 0.39, CURRENT_TIMESTAMP),
  -- 173941: Apricots, dried, sulfured, uncooked
  ('01a23c8b-4722-743d-8109-c1d01f489913', 'USDA', 'Apricots, dried', 241, 3.39, 55.3, 0.51, CURRENT_TIMESTAMP),
  -- 171705: Avocados, raw, all commercial varieties
  ('01a23c8b-4722-73da-bd2d-19a70a3d2715', 'USDA', 'Avocado', 160, 2, 1.83, 14.7, CURRENT_TIMESTAMP),
  -- 173944: Bananas, raw
  ('01a23c8b-4722-75a1-8cd6-338177aa67b6', 'USDA', 'Banana', 89, 1.09, 20.2, 0.33, CURRENT_TIMESTAMP),
  -- 168627: Beef, variety meats and by-products, liver, cooked, pan-fried
  ('01a23c8b-4722-7613-9ea7-b68bcaf75c1a', 'USDA', 'Beef liver, cooked', 175, 26.5, 5.16, 4.68, CURRENT_TIMESTAMP),
  -- 168635: Beef, top sirloin, steak, separable lean only, trimmed to 0" fat, choice, cooked, broiled
  ('01a23c8b-4722-7a37-8386-4f9dcc8a0c8f', 'USDA', 'Beef steak, lean, cooked', 188, 30.3, 0, 6.55, CURRENT_TIMESTAMP),
  -- 169146: Beets, cooked, boiled, drained
  ('01a23c8b-4722-7792-8798-e16945d9ae91', 'USDA', 'Beetroot, cooked', 44, 1.68, 7.96, 0.18, CURRENT_TIMESTAMP),
  -- 170427: Peppers, sweet, green, raw
  ('01a23c8b-4722-7629-b785-b4d6c0e2860c', 'USDA', 'Bell pepper, green', 20, 0.86, 2.94, 0.17, CURRENT_TIMESTAMP),
  -- 170108: Peppers, sweet, red, raw
  ('01a23c8b-4722-7085-8055-c16806347323', 'USDA', 'Bell pepper, red', 26, 0.99, 3.93, 0.3, CURRENT_TIMESTAMP),
  -- 171711: Blueberries, raw
  ('01a23c8b-4722-7fb4-bb7e-b5a00f633bda', 'USDA', 'Blueberries', 57, 0.74, 12.1, 0.33, CURRENT_TIMESTAMP),
  -- 172675: Bread, french or vienna (includes sourdough)
  ('01a23c8b-4722-7768-a824-e94a911859b3', 'USDA', 'Bread, baguette', 272, 10.8, 49.7, 2.42, CURRENT_TIMESTAMP),
  -- 174915: Bread, pita, white, enriched
  ('01a23c8b-4722-7eb4-b3da-8dc3e9f96d86', 'USDA', 'Bread, pita', 275, 9.1, 53.5, 1.2, CURRENT_TIMESTAMP),
  -- 172686: Bread, wheat
  ('01a23c8b-4722-76cf-9bb3-b7b30e012f21', 'USDA', 'Bread, wheat', 274, 10.7, 43.5, 4.53, CURRENT_TIMESTAMP),
  -- 172688: Bread, whole-wheat, commercially prepared
  ('01a23c8b-4722-7a2b-8435-4c0484def40b', 'USDA', 'Bread, whole wheat', 252, 12.4, 36.7, 3.5, CURRENT_TIMESTAMP),
  -- 169967: Broccoli, cooked, boiled, drained, without salt
  ('01a23c8b-4722-752b-af0a-5ddc3d773fa3', 'USDA', 'Broccoli, cooked', 35, 2.38, 3.88, 0.41, CURRENT_TIMESTAMP),
  -- 170379: Broccoli, raw
  ('01a23c8b-4722-76f5-b547-8c6b199bf13e', 'USDA', 'Broccoli, raw', 34, 2.82, 4.04, 0.37, CURRENT_TIMESTAMP),
  -- 170287: Bulgur, cooked
  ('01a23c8b-4722-7b9f-9e26-5f7d792ee5a8', 'USDA', 'Bulgur, cooked', 83, 3.08, 14.1, 0.24, CURRENT_TIMESTAMP),
  -- 170688: Bulgur, dry
  ('01a23c8b-4722-74a6-a55c-aa104d23b2f5', 'USDA', 'Bulgur, dry', 342, 12.3, 63.4, 1.33, CURRENT_TIMESTAMP),
  -- 173430: Butter, without salt
  ('01a23c8b-4722-731c-a90e-a15a85ba246a', 'USDA', 'Butter', 717, 0.85, 0.06, 81.1, CURRENT_TIMESTAMP),
  -- 172225: Milk, buttermilk, fluid, whole
  ('01a23c8b-4722-74b3-a7d4-1fd09200a502', 'USDA', 'Buttermilk', 62, 3.21, 4.88, 3.31, CURRENT_TIMESTAMP),
  -- 169975: Cabbage, raw
  ('01a23c8b-4722-7ee2-b9c7-bec9641529c0', 'USDA', 'Cabbage, raw', 25, 1.28, 3.3, 0.1, CURRENT_TIMESTAMP),
  -- 170394: Carrots, cooked, boiled, drained, without salt
  ('01a23c8b-4722-7715-8ea8-26cdbb99bcb5', 'USDA', 'Carrot, cooked', 35, 0.76, 5.22, 0.18, CURRENT_TIMESTAMP),
  -- 170393: Carrots, raw
  ('01a23c8b-4722-7dd2-8cc6-2e824e4bdfdb', 'USDA', 'Carrot, raw', 41, 0.93, 6.78, 0.24, CURRENT_TIMESTAMP),
  -- 170162: Nuts, cashew nuts, raw
  ('01a23c8b-4722-7456-a979-2f3d0f58a52a', 'USDA', 'Cashews', 553, 18.2, 26.9, 43.8, CURRENT_TIMESTAMP),
  -- 170397: Cauliflower, cooked, boiled, drained, without salt
  ('01a23c8b-4722-7e02-96ce-e47992b6f354', 'USDA', 'Cauliflower, cooked', 23, 1.84, 1.81, 0.45, CURRENT_TIMESTAMP),
  -- 173414: Cheese, cheddar (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4722-746d-a3d5-8a3b833453e3', 'USDA', 'Cheddar', 403, 22.9, 3.37, 33.3, CURRENT_TIMESTAMP),
  -- 170554: Seeds, chia seeds, dried
  ('01a23c8b-4722-7776-9aad-b24adf112993', 'USDA', 'Chia seeds', 486, 16.5, 7.7, 30.7, CURRENT_TIMESTAMP),
  -- 171477: Chicken, broilers or fryers, breast, meat only, cooked, roasted
  ('01a23c8b-4722-711f-b61e-a83d97014d11', 'USDA', 'Chicken breast, cooked', 165, 31, 0, 3.57, CURRENT_TIMESTAMP),
  -- 171077: Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw
  ('01a23c8b-4722-7594-865f-b5b58867256e', 'USDA', 'Chicken breast, raw', 120, 22.5, 0, 2.62, CURRENT_TIMESTAMP),
  -- 172388: Chicken, broilers or fryers, thigh, meat only, cooked, roasted
  ('01a23c8b-4722-7f5a-bc7c-51b9ff0f8506', 'USDA', 'Chicken thigh, cooked', 179, 24.8, 0, 8.15, CURRENT_TIMESTAMP),
  -- 173627: Chicken, broilers or fryers, dark meat, thigh, meat only, raw
  ('01a23c8b-4722-731e-8a04-4eaeba488300', 'USDA', 'Chicken thigh, raw', 121, 19.7, 0, 4.12, CURRENT_TIMESTAMP),
  -- 173757: Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt
  ('01a23c8b-4722-7b9b-8d34-bb9a1686375c', 'USDA', 'Chickpeas, cooked', 164, 8.86, 19.8, 2.59, CURRENT_TIMESTAMP),
  -- 173756: Chickpeas (garbanzo beans, bengal gram), mature seeds, raw
  ('01a23c8b-4722-7cdf-886a-6633c23a82a4', 'USDA', 'Chickpeas, dry', 378, 20.5, 50.8, 6.04, CURRENT_TIMESTAMP),
  -- 170497: Peppers, hot chili, green, raw
  ('01a23c8b-4722-7fd4-a030-351ff537f6be', 'USDA', 'Chili pepper, green', 40, 2, 7.96, 0.2, CURRENT_TIMESTAMP),
  -- 171956: Fish, cod, Atlantic, cooked, dry heat
  ('01a23c8b-4722-7853-b189-69ccf0815b15', 'USDA', 'Cod, cooked', 105, 22.8, 0, 0.86, CURRENT_TIMESTAMP),
  -- 171955: Fish, cod, Atlantic, raw
  ('01a23c8b-4722-75b8-8a39-d539ea4333b3', 'USDA', 'Cod, raw', 82, 17.8, 0, 0.67, CURRENT_TIMESTAMP),
  -- 171890: Beverages, coffee, brewed, prepared with tap water
  ('01a23c8b-4722-7d57-bfaa-5bdb16ec226c', 'USDA', 'Coffee, black', 1, 0.12, 0, 0.02, CURRENT_TIMESTAMP),
  -- 174852: Beverages, carbonated, cola, regular
  ('01a23c8b-4722-798c-be95-c2c633985028', 'USDA', 'Cola', 42, 0, 10.4, 0.25, CURRENT_TIMESTAMP),
  -- 169999: Corn, sweet, yellow, cooked, boiled, drained, without salt
  ('01a23c8b-4722-79a3-b544-533311b4f7c1', 'USDA', 'Corn, cooked', 96, 3.41, 18.6, 1.5, CURRENT_TIMESTAMP),
  -- 172182: Cheese, cottage, lowfat, 2% milkfat
  ('01a23c8b-4722-7f09-86fe-85a5f133d2d0', 'USDA', 'Cottage cheese, 2% fat', 81, 10.4, 4.76, 2.27, CURRENT_TIMESTAMP),
  -- 169700: Couscous, cooked
  ('01a23c8b-4722-7ab1-afca-211498134700', 'USDA', 'Couscous, cooked', 112, 3.79, 21.8, 0.16, CURRENT_TIMESTAMP),
  -- 169699: Couscous, dry
  ('01a23c8b-4722-77aa-8476-186527d01218', 'USDA', 'Couscous, dry', 376, 12.8, 72.4, 0.64, CURRENT_TIMESTAMP),
  -- 173418: Cheese, cream
  ('01a23c8b-4722-76c0-b646-2c7efaca2b95', 'USDA', 'Cream cheese', 350, 6.15, 5.52, 34.4, CURRENT_TIMESTAMP),
  -- 170859: Cream, fluid, heavy whipping
  ('01a23c8b-4722-7927-b164-3a2f31aea07f', 'USDA', 'Cream, whipping', 340, 2.84, 2.84, 36.1, CURRENT_TIMESTAMP),
  -- 174987: Croissants, butter
  ('01a23c8b-4722-7922-8cc8-89797a4240d6', 'USDA', 'Croissant', 406, 8.2, 43.2, 21, CURRENT_TIMESTAMP),
  -- 168409: Cucumber, with peel, raw
  ('01a23c8b-4722-7787-96b6-4733cb38f75a', 'USDA', 'Cucumber', 15, 0.65, 3.13, 0.11, CURRENT_TIMESTAMP),
  -- 170273: Chocolate, dark, 70-85% cacao solids
  ('01a23c8b-4723-7536-a816-116cfe5e64ff', 'USDA', 'Dark chocolate, 70 to 85% cocoa', 598, 7.79, 35, 42.6, CURRENT_TIMESTAMP),
  -- 171726: Dates, deglet noor
  ('01a23c8b-4723-71ff-ad1b-492eb3ce4f9a', 'USDA', 'Dates, deglet nour', 282, 2.45, 67, 0.39, CURRENT_TIMESTAMP),
  -- 168191: Dates, medjool
  ('01a23c8b-4723-74c9-a0cc-c519d9798fc5', 'USDA', 'Dates, medjool', 277, 1.81, 68.3, 0.15, CURRENT_TIMESTAMP),
  -- 172183: Egg, white, raw, fresh
  ('01a23c8b-4723-79c1-a7e3-2e190fb68e76', 'USDA', 'Egg white, raw', 52, 10.9, 0.73, 0.17, CURRENT_TIMESTAMP),
  -- 172184: Egg, yolk, raw, fresh
  ('01a23c8b-4723-7db6-ab50-2b1d0b989959', 'USDA', 'Egg yolk, raw', 322, 15.9, 3.59, 26.5, CURRENT_TIMESTAMP),
  -- 173424: Egg, whole, cooked, hard-boiled
  ('01a23c8b-4723-7eb0-af59-350a5d98ca1d', 'USDA', 'Egg, boiled', 155, 12.6, 1.12, 10.6, CURRENT_TIMESTAMP),
  -- 173423: Egg, whole, cooked, fried
  ('01a23c8b-4723-7c4e-91d3-dbb8d421bdd8', 'USDA', 'Egg, fried', 196, 13.6, 0.83, 14.8, CURRENT_TIMESTAMP),
  -- 171287: Egg, whole, raw, fresh
  ('01a23c8b-4723-7dec-abc9-acbf14d8ce2c', 'USDA', 'Egg, raw', 143, 12.6, 0.72, 9.51, CURRENT_TIMESTAMP),
  -- 169229: Eggplant, cooked, boiled, drained, without salt
  ('01a23c8b-4723-7a8e-ab02-15b85847d7ea', 'USDA', 'Eggplant, cooked', 35, 0.83, 6.23, 0.23, CURRENT_TIMESTAMP),
  -- 173753: Broadbeans (fava beans), mature seeds, cooked, boiled, without salt
  ('01a23c8b-4723-7259-b5ca-e1f2e9db8504', 'USDA', 'Fava beans, cooked', 110, 7.6, 14.2, 0.4, CURRENT_TIMESTAMP),
  -- 173420: Cheese, feta
  ('01a23c8b-4723-78d9-a927-5506aa8a3a97', 'USDA', 'Feta', 265, 14.2, 3.88, 21.5, CURRENT_TIMESTAMP),
  -- 173021: Figs, raw
  ('01a23c8b-4723-739d-8a8e-7be2805976bc', 'USDA', 'Fig', 74, 0.75, 16.3, 0.3, CURRENT_TIMESTAMP),
  -- 169414: Seeds, flaxseed
  ('01a23c8b-4723-702a-98d3-953b4e50927e', 'USDA', 'Flax seeds', 534, 18.3, 1.6, 42.2, CURRENT_TIMESTAMP),
  -- 169230: Garlic, raw
  ('01a23c8b-4723-7e63-b000-6602a8ed6cd4', 'USDA', 'Garlic', 149, 6.36, 31, 0.5, CURRENT_TIMESTAMP),
  -- 171241: Cheese, gouda
  ('01a23c8b-4723-7fd9-8827-f0b502fda7fe', 'USDA', 'Gouda', 356, 24.9, 2.22, 27.4, CURRENT_TIMESTAMP),
  -- 174683: Grapes, red or green (European type, such as Thompson seedless), raw
  ('01a23c8b-4723-7f17-902f-defcb5683bf8', 'USDA', 'Grapes', 69, 0.72, 17.2, 0.16, CURRENT_TIMESTAMP),
  -- 170894: Yogurt, Greek, plain, nonfat (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-7a97-8196-91f0219df155', 'USDA', 'Greek yogurt, fat free', 59, 10.2, 3.6, 0.39, CURRENT_TIMESTAMP),
  -- 171304: Yogurt, Greek, plain, whole milk
  ('01a23c8b-4723-78f3-996e-4799027c98af', 'USDA', 'Greek yogurt, whole milk', 97, 9, 3.98, 5, CURRENT_TIMESTAMP),
  -- 169141: Beans, snap, green, cooked, boiled, drained, without salt
  ('01a23c8b-4723-72fe-b49c-cc405cd92486', 'USDA', 'Green beans, cooked', 35, 1.89, 4.68, 0.28, CURRENT_TIMESTAMP),
  -- 169961: Beans, snap, green, raw
  ('01a23c8b-4723-7350-b89d-6f570d83434a', 'USDA', 'Green beans, raw', 31, 1.83, 4.27, 0.22, CURRENT_TIMESTAMP),
  -- 171793: Beef, ground, 90% lean meat / 10% fat, patty, cooked, pan-broiled
  ('01a23c8b-4723-7b81-8c13-954d86a21ffd', 'USDA', 'Ground beef, 10% fat, cooked', 204, 25.2, 0, 10.7, CURRENT_TIMESTAMP),
  -- 174030: Beef, ground, 90% lean meat / 10% fat, raw
  ('01a23c8b-4723-7d01-a521-1c3d9eae9093', 'USDA', 'Ground beef, 10% fat, raw', 176, 20, 0, 10, CURRENT_TIMESTAMP),
  -- 171798: Beef, ground, 80% lean meat / 20% fat, patty, cooked, pan-broiled
  ('01a23c8b-4723-72b1-8fbc-6fa683bd5888', 'USDA', 'Ground beef, 20% fat, cooked', 246, 24, 0, 15.9, CURRENT_TIMESTAMP),
  -- 171790: Beef, ground, 95% lean meat / 5% fat, raw
  ('01a23c8b-4723-719f-8c24-d190d81a49a8', 'USDA', 'Ground beef, 5% fat, raw', 137, 21.4, 0, 5, CURRENT_TIMESTAMP),
  -- 170581: Nuts, hazelnuts or filberts
  ('01a23c8b-4723-7af6-938f-e6be24ac0f2b', 'USDA', 'Hazelnuts', 628, 15, 7, 60.8, CURRENT_TIMESTAMP),
  -- 169640: Honey
  ('01a23c8b-4723-748f-a609-22d2e6907799', 'USDA', 'Honey', 304, 0.3, 82.2, 0, CURRENT_TIMESTAMP),
  -- 174289: Hummus, commercial
  ('01a23c8b-4723-727f-8589-1a3e3ce99857', 'USDA', 'Hummus', 237, 7.78, 9.5, 17.8, CURRENT_TIMESTAMP),
  -- 167575: Ice creams, vanilla
  ('01a23c8b-4723-7f57-845f-4e0c150ca818', 'USDA', 'Ice cream, vanilla', 207, 3.5, 22.9, 11, CURRENT_TIMESTAMP),
  -- 169641: Jams and preserves
  ('01a23c8b-4723-7199-a8c7-ccbf3d666690', 'USDA', 'Jam', 278, 0.37, 67.8, 0.07, CURRENT_TIMESTAMP),
  -- 168556: Catsup
  ('01a23c8b-4723-7be6-9b9e-2d0c7fda7a0d', 'USDA', 'Ketchup', 101, 1.04, 27.1, 0.1, CURRENT_TIMESTAMP),
  -- 175194: Beans, kidney, red, mature seeds, cooked, boiled, without salt
  ('01a23c8b-4723-759c-b4e8-af7401e55295', 'USDA', 'Kidney beans, cooked', 127, 8.67, 15.4, 0.5, CURRENT_TIMESTAMP),
  -- 168153: Kiwifruit, green, raw
  ('01a23c8b-4723-7660-bb29-89d6867e5c58', 'USDA', 'Kiwi', 61, 1.14, 11.7, 0.52, CURRENT_TIMESTAMP),
  -- 174314: Lamb, leg, whole (shank and sirloin), separable lean only, trimmed to 1/4" fat, choice, cooked, roasted
  ('01a23c8b-4723-702d-9ae2-3cf34285837d', 'USDA', 'Lamb leg, lean, cooked', 191, 28.3, 0, 7.74, CURRENT_TIMESTAMP),
  -- 167746: Lemons, raw, without peel
  ('01a23c8b-4723-7615-910e-95623d98c27e', 'USDA', 'Lemon', 29, 1.1, 6.52, 0.3, CURRENT_TIMESTAMP),
  -- 172421: Lentils, mature seeds, cooked, boiled, without salt
  ('01a23c8b-4723-7199-841a-1972bd6e8516', 'USDA', 'Lentils, cooked', 116, 9.02, 12.2, 0.38, CURRENT_TIMESTAMP),
  -- 172420: Lentils, raw
  ('01a23c8b-4723-737d-9859-a0d9a41b3bdb', 'USDA', 'Lentils, dry', 352, 24.6, 52.7, 1.06, CURRENT_TIMESTAMP),
  -- 169247: Lettuce, cos or romaine, raw
  ('01a23c8b-4723-7c9c-b4a7-8aab72f12636', 'USDA', 'Lettuce, romaine', 17, 1.23, 1.19, 0.3, CURRENT_TIMESTAMP),
  -- 169105: Tangerines, (mandarin oranges), raw
  ('01a23c8b-4723-7ffa-b149-d744a040f032', 'USDA', 'Mandarin', 53, 0.81, 11.5, 0.31, CURRENT_TIMESTAMP),
  -- 169910: Mangos, raw
  ('01a23c8b-4723-717b-98cd-d5676c0e4fe1', 'USDA', 'Mango', 60, 0.82, 13.4, 0.38, CURRENT_TIMESTAMP),
  -- 171009: Salad dressing, mayonnaise, regular
  ('01a23c8b-4723-7bc7-be1e-0ff6fbdd2783', 'USDA', 'Mayonnaise', 680, 0.96, 0.57, 74.8, CURRENT_TIMESTAMP),
  -- 169092: Melons, cantaloupe, raw
  ('01a23c8b-4723-7743-baf0-935336aba3da', 'USDA', 'Melon, cantaloupe', 34, 0.84, 7.26, 0.19, CURRENT_TIMESTAMP),
  -- 167587: Candies, milk chocolate
  ('01a23c8b-4723-72a5-933f-284c7649338d', 'USDA', 'Milk chocolate', 535, 7.65, 56, 29.7, CURRENT_TIMESTAMP),
  -- 171267: Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D
  ('01a23c8b-4723-7859-aa99-8c597f380ce7', 'USDA', 'Milk, 2% fat', 50, 3.3, 4.8, 1.98, CURRENT_TIMESTAMP),
  -- 171269: Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)
  ('01a23c8b-4723-73e1-abef-309016153a37', 'USDA', 'Milk, skimmed', 34, 3.37, 4.96, 0.08, CURRENT_TIMESTAMP),
  -- 171265: Milk, whole, 3.25% milkfat, with added vitamin D
  ('01a23c8b-4723-7177-9aa5-ca5dbd1f4ad5', 'USDA', 'Milk, whole', 61, 3.15, 4.8, 3.25, CURRENT_TIMESTAMP),
  -- 170845: Cheese, mozzarella, whole milk
  ('01a23c8b-4723-77fc-92e6-1cd4857fb45d', 'USDA', 'Mozzarella', 299, 22.2, 2.4, 22.1, CURRENT_TIMESTAMP),
  -- 169251: Mushrooms, white, raw
  ('01a23c8b-4723-7dc8-a970-6c5020e6d92a', 'USDA', 'Mushrooms, raw', 22, 3.09, 2.26, 0.34, CURRENT_TIMESTAMP),
  -- 173904: Cereals, oats, regular and quick, not fortified, dry
  ('01a23c8b-4723-77bf-bad5-10b6a92cedbd', 'USDA', 'Oats, rolled, dry', 379, 13.2, 57.6, 6.52, CURRENT_TIMESTAMP),
  -- 174218: Mollusks, octopus, common, raw
  ('01a23c8b-4723-7017-baa7-c04f1861d993', 'USDA', 'Octopus, raw', 82, 14.9, 2.2, 1.04, CURRENT_TIMESTAMP),
  -- 171413: Oil, olive, salad or cooking
  ('01a23c8b-4723-702f-a137-48aed5e55209', 'USDA', 'Olive oil', 884, 0, 0, 100, CURRENT_TIMESTAMP),
  -- 169094: Olives, ripe, canned (small-extra large)
  ('01a23c8b-4723-7ae0-addc-9343d873b761', 'USDA', 'Olives, black', 116, 0.84, 4.44, 10.9, CURRENT_TIMESTAMP),
  -- 170000: Onions, raw
  ('01a23c8b-4723-75bc-93ab-5fb1a2a88aa6', 'USDA', 'Onion', 40, 1.1, 7.64, 0.1, CURRENT_TIMESTAMP),
  -- 169097: Oranges, raw, all commercial varieties
  ('01a23c8b-4723-78ff-9ea9-4b139c464ef4', 'USDA', 'Orange', 47, 0.94, 9.4, 0.12, CURRENT_TIMESTAMP),
  -- 169098: Orange juice, raw (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-710e-9a02-6bd9ede8160f', 'USDA', 'Orange juice, fresh', 45, 0.7, 10.2, 0.2, CURRENT_TIMESTAMP),
  -- 170848: Cheese, parmesan, hard
  ('01a23c8b-4723-7efe-a26a-102f6aa71267', 'USDA', 'Parmesan', 392, 35.8, 3.22, 25, CURRENT_TIMESTAMP),
  -- 169737: Pasta, cooked, enriched, without added salt
  ('01a23c8b-4723-7274-8f71-6e286016dffc', 'USDA', 'Pasta, cooked', 158, 5.8, 29.1, 0.93, CURRENT_TIMESTAMP),
  -- 168927: Pasta, dry, unenriched
  ('01a23c8b-4723-72f2-9cab-cf82b963f878', 'USDA', 'Pasta, dry', 371, 13, 71.5, 1.51, CURRENT_TIMESTAMP),
  -- 168910: Pasta, whole-wheat, cooked (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-7e26-a930-466b15c47a5d', 'USDA', 'Pasta, whole wheat, cooked', 149, 5.99, 26.2, 1.71, CURRENT_TIMESTAMP),
  -- 169738: Pasta, whole-wheat, dry (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-79aa-b922-df656cbffdf0', 'USDA', 'Pasta, whole wheat, dry', 352, 13.9, 64.2, 2.93, CURRENT_TIMESTAMP),
  -- 169928: Peaches, yellow, raw
  ('01a23c8b-4723-78f6-bdc2-01727316cf2c', 'USDA', 'Peach', 39, 0.91, 8.04, 0.25, CURRENT_TIMESTAMP),
  -- 172470: Peanut butter, smooth style, without salt
  ('01a23c8b-4723-7f86-9fa1-2e5c6c638837', 'USDA', 'Peanut butter', 598, 22.2, 17.3, 51.4, CURRENT_TIMESTAMP),
  -- 173806: Peanuts, all types, dry-roasted, without salt
  ('01a23c8b-4723-7fe8-a88f-b76a8b5646b2', 'USDA', 'Peanuts, roasted', 587, 24.4, 12.9, 49.7, CURRENT_TIMESTAMP),
  -- 169118: Pears, raw
  ('01a23c8b-4723-7542-9b28-cd1eacf4654f', 'USDA', 'Pear', 57, 0.36, 12.1, 0.14, CURRENT_TIMESTAMP),
  -- 170420: Peas, green, cooked, boiled, drained, without salt
  ('01a23c8b-4723-76e3-b616-bcd4871dd77f', 'USDA', 'Peas, cooked', 84, 5.36, 10.1, 0.22, CURRENT_TIMESTAMP),
  -- 169124: Pineapple, raw, all varieties
  ('01a23c8b-4723-7590-9f1b-41d01bd3d508', 'USDA', 'Pineapple', 50, 0.54, 11.7, 0.12, CURRENT_TIMESTAMP),
  -- 170184: Nuts, pistachio nuts, raw
  ('01a23c8b-4723-71d6-8853-b9212c3223f9', 'USDA', 'Pistachios', 560, 20.2, 16.6, 45.3, CURRENT_TIMESTAMP),
  -- 169134: Pomegranates, raw
  ('01a23c8b-4723-7da4-8066-a38b1f26dbe9', 'USDA', 'Pomegranate', 83, 1.67, 14.7, 1.17, CURRENT_TIMESTAMP),
  -- 170246: Snacks, popcorn, air-popped (Unsalted)
  ('01a23c8b-4723-7491-a01c-442892a4d37f', 'USDA', 'Popcorn, plain', 382, 12, 62.8, 4.2, CURRENT_TIMESTAMP),
  -- 170093: Potatoes, baked, flesh and skin, without salt
  ('01a23c8b-4723-7f3f-b619-03a1c7db8ee8', 'USDA', 'Potatoes, baked', 93, 2.5, 19, 0.13, CURRENT_TIMESTAMP),
  -- 170440: Potatoes, boiled, cooked without skin, flesh, without salt
  ('01a23c8b-4723-71af-a7ae-fde38775d292', 'USDA', 'Potatoes, boiled', 86, 1.71, 18.2, 0.1, CURRENT_TIMESTAMP),
  -- 170026: Potatoes, flesh and skin, raw
  ('01a23c8b-4723-778e-a89f-f191e7518f39', 'USDA', 'Potatoes, raw', 77, 2.05, 15.4, 0.09, CURRENT_TIMESTAMP),
  -- 168917: Quinoa, cooked
  ('01a23c8b-4723-7228-93b1-d843b6a86468', 'USDA', 'Quinoa, cooked', 120, 4.4, 18.5, 1.92, CURRENT_TIMESTAMP),
  -- 168874: Quinoa, uncooked
  ('01a23c8b-4723-73a3-bf71-1f2d2afc8bf3', 'USDA', 'Quinoa, dry', 368, 14.1, 57.2, 6.07, CURRENT_TIMESTAMP),
  -- 169704: Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-7d60-9c61-1c0be0156552', 'USDA', 'Rice, brown, cooked', 123, 2.74, 24, 0.97, CURRENT_TIMESTAMP),
  -- 169703: Rice, brown, long-grain, raw (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-7d0b-a637-709f6cf9f531', 'USDA', 'Rice, brown, dry', 367, 7.54, 72.6, 3.2, CURRENT_TIMESTAMP),
  -- 168878: Rice, white, long-grain, regular, enriched, cooked
  ('01a23c8b-4723-7c79-ba76-77b0d0a7b042', 'USDA', 'Rice, white, cooked', 130, 2.69, 27.8, 0.28, CURRENT_TIMESTAMP),
  -- 169756: Rice, white, long-grain, regular, raw, unenriched
  ('01a23c8b-4723-7552-9994-20100d71a600', 'USDA', 'Rice, white, dry', 365, 7.13, 78.7, 0.66, CURRENT_TIMESTAMP),
  -- 170851: Cheese, ricotta, whole milk
  ('01a23c8b-4723-7d30-a5f5-e5bfd4c2d961', 'USDA', 'Ricotta', 150, 7.54, 7.27, 10.2, CURRENT_TIMESTAMP),
  -- 175168: Fish, salmon, Atlantic, farmed, cooked, dry heat
  ('01a23c8b-4723-7666-98c8-66998f071de6', 'USDA', 'Salmon, cooked', 206, 22.1, 0, 12.4, CURRENT_TIMESTAMP),
  -- 175167: Fish, salmon, Atlantic, farmed, raw
  ('01a23c8b-4723-747a-a667-b9c3b749200e', 'USDA', 'Salmon, raw', 208, 20.4, 0, 13.4, CURRENT_TIMESTAMP),
  -- 175139: Fish, sardine, Atlantic, canned in oil, drained solids with bone
  ('01a23c8b-4723-7b00-97fc-926ce9d088bb', 'USDA', 'Sardines, canned in oil, drained', 208, 24.6, 0, 11.4, CURRENT_TIMESTAMP),
  -- 168933: Semolina, unenriched
  ('01a23c8b-4723-7f9c-bf39-8b4e0e0c8035', 'USDA', 'Semolina, dry', 360, 12.7, 68.9, 1.05, CURRENT_TIMESTAMP),
  -- 175180: Crustaceans, shrimp, cooked
  ('01a23c8b-4723-75c2-b39e-0647c8bf0ef9', 'USDA', 'Shrimp, cooked', 99, 24, 0.2, 0.28, CURRENT_TIMESTAMP),
  -- 168463: Spinach, cooked, boiled, drained, without salt
  ('01a23c8b-4723-7dd1-bfc5-71e1730e5165', 'USDA', 'Spinach, cooked', 23, 2.97, 1.35, 0.26, CURRENT_TIMESTAMP),
  -- 168462: Spinach, raw
  ('01a23c8b-4723-720a-beaf-e4553fac0046', 'USDA', 'Spinach, raw', 23, 2.86, 1.43, 0.39, CURRENT_TIMESTAMP),
  -- 167762: Strawberries, raw
  ('01a23c8b-4723-7bfe-ad43-cbbda61084ee', 'USDA', 'Strawberries', 32, 0.67, 5.68, 0.3, CURRENT_TIMESTAMP),
  -- 169655: Sugars, granulated
  ('01a23c8b-4723-7816-977c-cfb353f5bc0d', 'USDA', 'Sugar', 387, 0, 100, 0, CURRENT_TIMESTAMP),
  -- 171025: Oil, sunflower, linoleic, (approx. 65%)
  ('01a23c8b-4723-75e9-8f34-571486787dc0', 'USDA', 'Sunflower oil', 884, 0, 0, 100, CURRENT_TIMESTAMP),
  -- 170562: Seeds, sunflower seed kernels, dried
  ('01a23c8b-4723-7bb4-be9e-1203a366f3ba', 'USDA', 'Sunflower seeds', 584, 20.8, 11.4, 51.5, CURRENT_TIMESTAMP),
  -- 168484: Sweet potato, cooked, boiled, without skin
  ('01a23c8b-4723-76f8-8c5d-574b33ccdd83', 'USDA', 'Sweet potato, boiled', 76, 1.37, 15.2, 0.14, CURRENT_TIMESTAMP),
  -- 168482: Sweet potato, raw, unprepared (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-749f-91a0-8b495391408b', 'USDA', 'Sweet potato, raw', 86, 1.57, 17.1, 0.05, CURRENT_TIMESTAMP),
  -- 170189: Seeds, sesame butter, tahini, from roasted and toasted kernels (most common type)
  ('01a23c8b-4723-7ca0-8f67-d2b33e5ecc2a', 'USDA', 'Tahini', 595, 17, 11.9, 53.8, CURRENT_TIMESTAMP),
  -- 172475: Tofu, raw, firm, prepared with calcium sulfate
  ('01a23c8b-4723-7df6-a0a4-47dbda4a9258', 'USDA', 'Tofu, firm', 144, 17.3, 0.48, 8.72, CURRENT_TIMESTAMP),
  -- 170457: Tomatoes, red, ripe, raw, year round average
  ('01a23c8b-4723-7de2-89ff-3c039fb1c90a', 'USDA', 'Tomato', 18, 0.88, 2.69, 0.2, CURRENT_TIMESTAMP),
  -- 170459: Tomato products, canned, paste, without salt added (Includes foods for USDA's Food Distribution Program)
  ('01a23c8b-4723-7241-aa9f-96c523fa5eca', 'USDA', 'Tomato paste', 82, 4.32, 14.8, 0.47, CURRENT_TIMESTAMP),
  -- 173708: Fish, tuna, light, canned in oil, drained solids
  ('01a23c8b-4723-7f10-ac09-f8b5278809e8', 'USDA', 'Tuna, canned in oil, drained', 198, 29.1, 0, 8.21, CURRENT_TIMESTAMP),
  -- 171986: Fish, tuna, light, canned in water, without salt, drained solids
  ('01a23c8b-4723-7af5-bc3d-74bcff1ffc69', 'USDA', 'Tuna, canned in water, drained', 116, 25.5, 0, 0.82, CURRENT_TIMESTAMP),
  -- 171496: Turkey, whole, breast, meat only, cooked, roasted
  ('01a23c8b-4723-7c15-87d5-62c49590a493', 'USDA', 'Turkey breast, cooked', 147, 30.1, 0, 2.08, CURRENT_TIMESTAMP),
  -- 171098: Turkey, whole, breast, meat only, raw
  ('01a23c8b-4723-7b91-b61a-5850fdaec873', 'USDA', 'Turkey breast, raw', 114, 23.7, 0.14, 1.48, CURRENT_TIMESTAMP),
  -- 170187: Nuts, walnuts, english
  ('01a23c8b-4723-79a0-9590-10652c052e63', 'USDA', 'Walnuts', 654, 15.2, 7, 65.2, CURRENT_TIMESTAMP),
  -- 167765: Watermelon, raw
  ('01a23c8b-4723-7900-a88b-72a72a090ce2', 'USDA', 'Watermelon', 30, 0.61, 7.15, 0.15, CURRENT_TIMESTAMP),
  -- 169761: Wheat flour, white, all-purpose, unenriched
  ('01a23c8b-4723-788e-9151-728f3a900835', 'USDA', 'Wheat flour, white', 364, 10.3, 73.6, 0.98, CURRENT_TIMESTAMP),
  -- 175203: Beans, white, mature seeds, cooked, boiled, without salt
  ('01a23c8b-4723-75b6-a3bd-085a36ec7e74', 'USDA', 'White beans, cooked', 139, 9.73, 18.8, 0.35, CURRENT_TIMESTAMP),
  -- 175202: Beans, white, mature seeds, raw
  ('01a23c8b-4723-7f84-8b73-a7bfa0927da7', 'USDA', 'White beans, dry', 333, 23.4, 45.1, 0.85, CURRENT_TIMESTAMP),
  -- 170886: Yogurt, plain, low fat
  ('01a23c8b-4723-7c90-a493-c30ec6740a29', 'USDA', 'Yogurt, plain, low fat', 63, 5.25, 7.04, 1.55, CURRENT_TIMESTAMP),
  -- 171284: Yogurt, plain, whole milk
  ('01a23c8b-4723-7914-a6b2-63fcca316509', 'USDA', 'Yogurt, plain, whole milk', 61, 3.47, 4.66, 3.25, CURRENT_TIMESTAMP),
  -- 169292: Squash, summer, zucchini, includes skin, cooked, boiled, drained, without salt
  ('01a23c8b-4723-7c36-8985-19af6b32fbb2', 'USDA', 'Zucchini, cooked', 15, 1.14, 1.69, 0.36, CURRENT_TIMESTAMP);
