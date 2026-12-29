-- Assign the local demo images to one product in each sample category.
-- Run after the API migration adds products.image_path.
BEGIN;

UPDATE products
SET image_path = 'images/products/rice-grains.webp'
WHERE sku = 'RIC-001';

UPDATE products
SET image_path = 'images/products/flour-sacks.webp'
WHERE sku = 'FLR-001';

UPDATE products
SET image_path = 'images/products/sunflower-oil.jpg'
WHERE sku = 'OIL-001';

COMMIT;

SELECT sku, name, image_path
FROM products
WHERE sku IN ('RIC-001', 'FLR-001', 'OIL-001')
ORDER BY sku;
