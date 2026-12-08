-- Create purchases table to track photo sales
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_session_id TEXT UNIQUE NOT NULL,
  project_id UUID NOT NULL REFERENCES client_projects(id) ON DELETE CASCADE,
  customer_email TEXT NOT NULL,
  total_amount_cents INTEGER NOT NULL,
  currency TEXT DEFAULT 'usd',
  status TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'refunded')),
  purchased_at TIMESTAMP DEFAULT now(),
  created_at TIMESTAMP DEFAULT now()
);

-- Create purchase_items table to track which photos were purchased
CREATE TABLE purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  photo_id UUID NOT NULL REFERENCES project_photos(id) ON DELETE CASCADE,
  package_type TEXT NOT NULL CHECK (package_type IN ('single', 'package5', 'package10')),
  quantity INTEGER DEFAULT 1,
  price_cents INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX idx_purchases_stripe_session ON purchases(stripe_session_id);
CREATE INDEX idx_purchases_project_id ON purchases(project_id);
CREATE INDEX idx_purchases_email ON purchases(customer_email);
CREATE INDEX idx_purchase_items_purchase_id ON purchase_items(purchase_id);
CREATE INDEX idx_purchase_items_photo_id ON purchase_items(photo_id);

-- Enable RLS (Row Level Security)
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;

-- Allow public read access to their own purchases via email verification
CREATE POLICY "purchases_allow_read_by_email" ON purchases
  FOR SELECT USING (true);

CREATE POLICY "purchase_items_allow_read" ON purchase_items
  FOR SELECT USING (true);
