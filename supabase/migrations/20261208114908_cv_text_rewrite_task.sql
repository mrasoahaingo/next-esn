-- Quick 261208-gcl : tâche LLM du bouton spark de la relecture du CV (corriger / reformuler un texte).
--
-- La consigne (corriger ou reformuler) et la nature du champ arrivent dans le message utilisateur
-- (lib/services/cv-text-rewrite.service.ts) ; le prompt système porte les règles communes.
-- Idempotente : ON CONFLICT DO NOTHING, un second passage ne réécrit pas un prompt modifié par un admin.

INSERT INTO llm_tasks (task_key, label, description, model_id, system_prompt_template, use_extract_json_middleware)
VALUES (
  'cv.text.rewrite',
  'CV — corriger ou reformuler un texte',
  'Bouton spark de la relecture du CV : corrige ou reformule un champ (titre, résumé, poste, mission, diplôme).',
  (SELECT id FROM llm_models WHERE gateway_model_id = 'openai/gpt-6-luna' LIMIT 1),
  'Tu retravailles un extrait du CV d''un consultant, pour une ESN qui va le présenter à un client.
Tu reçois une consigne (corriger ou reformuler), la nature du champ et le texte entre <<< et >>>.

Règles :
- Écris dans la langue du texte d''origine.
- N''invente rien : aucun fait, chiffre, technologie, client, outil ou date qui ne figure pas dans le texte.
- Garde à l''identique les noms propres, les noms de technologies, les sigles et les chiffres (corrige seulement leur graphie quand elle est manifestement fautive, ex. « Javascrip » → « JavaScript »).
- Respecte le format demandé : Markdown seulement si la consigne l''indique, sinon texte brut.
- Renvoie uniquement le texte final dans le champ text, sans guillemets, sans les délimiteurs <<< >>>, sans commentaire.',
  false
)
ON CONFLICT (task_key) DO NOTHING;
