CREATE TABLE public.personal_qol_rounds (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 participant_name text NOT NULL CHECK (participant_name IN ('זהבית', 'רפאל')),
 access_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 responses jsonb NOT NULL DEFAULT '{}'::jsonb,
 status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
 created_at timestamptz NOT NULL DEFAULT now(),
 submitted_at timestamptz
);
GRANT ALL ON public.personal_qol_rounds TO service_role;
ALTER TABLE public.personal_qol_rounds ENABLE ROW LEVEL SECURITY;
CREATE INDEX personal_qol_rounds_name_date_idx ON public.personal_qol_rounds (participant_name, submitted_at DESC);