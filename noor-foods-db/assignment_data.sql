-- Run only after the API's Alembic migration adds products.description.
-- Re-running this script does not duplicate the categories or products.
BEGIN;

INSERT INTO categories (name)
VALUES ('Bakery'), ('Personal care')
ON CONFLICT (name) DO NOTHING;

WITH new_products (
    category_name,
    sku,
    name,
    description,
    supplier_id,
    unit_price,
    stock_quantity,
    attributes
) AS (
    VALUES
        (
            'Bakery',
            'WEB-BAK-001',
            'Noor Bakery whole wheat bread 400 g',
            'Soft whole wheat bread for everyday meals.',
            9,
            220.00::numeric,
            45,
            '{"brand": "Noor Bakery", "size": "400 g"}'::jsonb
        ),
        (
            'Bakery',
            'WEB-BAK-002',
            'Noor Bakery plain buns 6 pack',
            'A pack of six soft plain buns.',
            9,
            180.00::numeric,
            60,
            '{"brand": "Noor Bakery", "size": "6 pack"}'::jsonb
        ),
        (
            'Personal care',
            'WEB-CARE-001',
            'Safai aloe vera hand wash 250 ml',
            'Gentle aloe vera hand wash for everyday use.',
            12,
            290.00::numeric,
            70,
            '{"brand": "Safai", "size": "250 ml"}'::jsonb
        )
)
INSERT INTO products (
    sku,
    name,
    description,
    category_id,
    supplier_id,
    unit_price,
    stock_quantity,
    is_discontinued,
    attributes,
    added_on
)
SELECT
    new_products.sku,
    new_products.name,
    new_products.description,
    category.category_id,
    new_products.supplier_id,
    new_products.unit_price,
    new_products.stock_quantity,
    false,
    new_products.attributes,
    CURRENT_DATE
FROM new_products
JOIN categories AS category
  ON category.name = new_products.category_name
ON CONFLICT (sku) DO NOTHING;

COMMIT;

-- Verify the inserted category and products.
SELECT
    c.category_id,
    c.name AS category,
    p.product_id,
    p.sku,
    p.name AS product,
    p.description,
    p.unit_price,
    p.stock_quantity
FROM categories AS c
LEFT JOIN products AS p ON p.category_id = c.category_id
WHERE c.name IN ('Bakery', 'Personal care')
ORDER BY c.name, p.product_id;
