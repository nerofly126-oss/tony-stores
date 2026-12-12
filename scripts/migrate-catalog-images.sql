-- Run this in the Neon SQL Editor for the tonystores production branch.
-- It replaces the four sample product image URLs with their Cloudinary copies.
BEGIN;

UPDATE tony_products
SET image = 'https://res.cloudinary.com/e07wb1mf/image/upload/v1797036678/tony-stores/products/tony-stores/products/studio-wireless-catalog.jpg',
    image_public_id = 'tony-stores/products/tony-stores/products/studio-wireless-catalog',
    images = '[{"url":"https://res.cloudinary.com/e07wb1mf/image/upload/v1797036678/tony-stores/products/tony-stores/products/studio-wireless-catalog.jpg","publicId":"tony-stores/products/tony-stores/products/studio-wireless-catalog"}]'::jsonb,
    updated_at = NOW()
WHERE id = 'studio-wireless';

UPDATE tony_products
SET image = 'https://res.cloudinary.com/e07wb1mf/image/upload/v1797036679/tony-stores/products/tony-stores/products/air-buds-catalog.jpg',
    image_public_id = 'tony-stores/products/tony-stores/products/air-buds-catalog',
    images = '[{"url":"https://res.cloudinary.com/e07wb1mf/image/upload/v1797036679/tony-stores/products/tony-stores/products/air-buds-catalog.jpg","publicId":"tony-stores/products/tony-stores/products/air-buds-catalog"}]'::jsonb,
    updated_at = NOW()
WHERE id = 'air-buds';

UPDATE tony_products
SET image = 'https://res.cloudinary.com/e07wb1mf/image/upload/v1797036680/tony-stores/products/tony-stores/products/minimal-watch-catalog.jpg',
    image_public_id = 'tony-stores/products/tony-stores/products/minimal-watch-catalog',
    images = '[{"url":"https://res.cloudinary.com/e07wb1mf/image/upload/v1797036680/tony-stores/products/tony-stores/products/minimal-watch-catalog.jpg","publicId":"tony-stores/products/tony-stores/products/minimal-watch-catalog"}]'::jsonb,
    updated_at = NOW()
WHERE id = 'minimal-watch';

UPDATE tony_products
SET image = 'https://res.cloudinary.com/e07wb1mf/image/upload/v1797036681/tony-stores/products/tony-stores/products/sound-go-catalog.jpg',
    image_public_id = 'tony-stores/products/tony-stores/products/sound-go-catalog',
    images = '[{"url":"https://res.cloudinary.com/e07wb1mf/image/upload/v1797036681/tony-stores/products/tony-stores/products/sound-go-catalog.jpg","publicId":"tony-stores/products/tony-stores/products/sound-go-catalog"}]'::jsonb,
    updated_at = NOW()
WHERE id = 'sound-go';

COMMIT;

SELECT id, image
FROM tony_products
WHERE id IN ('studio-wireless', 'air-buds', 'minimal-watch', 'sound-go')
ORDER BY id;
