-- Insertar credenciales de ejemplo para testing
INSERT INTO public.credentials (
  name, 
  company_name, 
  company_id, 
  badge_claimed_credential_id, 
  total_limit, 
  assigned_user_id, 
  expire_at
) VALUES 
(
  'Certificación React Developer', 
  'TechCorp Inc.', 
  'techcorp-inc', 
  'react-dev-cert-2024', 
  100, 
  'dcc54309-2db6-4200-9819-465eaf0050c1', 
  '2025-12-31'::timestamp
),
(
  'Curso de TypeScript Avanzado', 
  'DevAcademy', 
  'dev-academy', 
  'typescript-advanced-2024', 
  50, 
  'dcc54309-2db6-4200-9819-465eaf0050c1', 
  NULL
),
(
  'Workshop de UI/UX Design', 
  'Design Studio', 
  'design-studio', 
  'uiux-workshop-2024', 
  30, 
  'dc489e4b-5bf4-48d9-bad2-e33044c084f0', 
  '2025-06-30'::timestamp
),
(
  'Certificación Backend Node.js', 
  'Backend Masters', 
  'backend-masters', 
  'nodejs-backend-cert-2024', 
  75, 
  NULL, 
  NULL
);