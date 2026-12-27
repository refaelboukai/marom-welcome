# Architecture rules
- Intake Russian translations are static and activated only by the designated intake record ID (the shared entry page, which has no record yet, by the lang=ru parameter that only that record's links carry); the shared bilingual presenter changes display text only, preserving question IDs, answer values, persistence and scoring.
- Personal QoL rounds reuse staff self-report scoring and exports; name-only entry can only create rounds, completed rounds are immutable, and history is available solely through an edge function with a secret-backed admin code to prevent disclosure by name.
- Keep personal QoL items, explanations and recommendations in a separate profile reused by the questionnaire and exports; completed rounds before the profile revision date retain their original staff profile so changed wording does not reinterpret historical answers.

- Extract narrative Excel uploads locally with the shared spreadsheet reader before the existing student-summary review/save flow; preserve all sheets and row boundaries to retain student context.

- Use shared DocumentActions and DocumentOutputOptions for digital-form exports; print the document HTML in an isolated window so navigation and administration controls never appear on paper.

- Keep the staff quality-of-life domain definitions, questionnaire items, and result calculations together in the dedicated staff questionnaire data module so the form and PDF use the same domain mapping.
- Keep student-focused QoL content in its own data module and reuse the questionnaire view and scoring engine so self-report and observer wording remain separate without diverging UI/PDF calculations.
- Public observer QoL forms accept a freely entered student name and keep answers in memory only; never load a student roster on these public links to avoid disclosing student identities.
- Parent coach chat data is reachable only through the parent-coach edge function (tables have RLS with no client policies); name-only entry issues a unique participant token and must never look up another participant's history by name.
- Validate parent coach entry with the function-local login-input module so code-free entry and required names can be tested without exposing chat data.
- Bulk narrative uploads never send a whole file in one request: workbooks with a student column are grouped per student on the device (contact-detail sheets excluded, ID/phone numbers stripped) and summarised a few students per call; free text is split into parts. One oversized request times out.
- Placement review (updated class picture and move/swap suggestions) only proposes; a class change is saved solely on the admin's per-suggestion approval, so student placements never change unattended.
- New model calls in edge functions go through supabase/functions/_shared/gateway-json.ts (gateway SDK, streamed to the end, strict JSON schema) so errors and output shape are handled in one place.
- The downloadable placement report is requested in parts (two whole-school calls plus one call per class) and age/grade fit of a proposed move is computed in the app from the teacher's grades, never taken from the model, so the "not age-matched" mark is reliable and no single request times out.
