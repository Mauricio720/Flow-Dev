# Migrating existing project catalogs

The original `0000_catalog.sql` and `0001_auth_access.sql` migrations remain part of the migration history. Repository identity is added in stages so existing project, user, assignment, and session rows stay intact.

1. Set `DATABASE_URL`, GitHub OAuth credentials, and `GITHUB_REPOSITORY_TOKEN_KEY`. Run `pnpm --dir packages/api db:prepare`. This applies the legacy migrations and nullable repository expansion, then stops before enforcing repository identity.
2. Provision a Flow Dev administrator, complete that administrator's personal GitHub repository authorization, and prepare a manifest with one `externalKey` and owner/name reference for every retained project. Repository IDs and node IDs in the manifest are hints only; the command resolves each node through GitHub and rejects any numeric ID mismatch.
3. Run `pnpm --dir packages/api catalog:import -- --file <manifest.json> --user-id <admin-uuid> --backfill`. This replaces the staging set only after every repository has been verified.
4. Run `pnpm --dir packages/api db:migrate`. The final migration checks complete coverage, copies verified identities, and applies `NOT NULL`, uniqueness, validation, and immutable identity rules in one transaction. Any missing mapping leaves the projects table unchanged; fix the manifest and repeat steps 3–4.

Use `catalog:import` without `--backfill` only to import verified projects during normal operation. Never fill the staging table with IDs copied from an unverified source.

# 0073 regression cycles

`0073_regression_cycles.sql` adds the `regression` cycle kind and step role, the `regression` and `regression_execute` session purposes, and nullable `code_tree` on cycles. Existing Review and QA rows keep their values and receive `code_tree = NULL`. The rollback removes only Regression cycles and sessions, drops `code_tree`, and restores the previous checks; it leaves Review and QA rows intact.

# 0060 acceptance criteria

`0060_acceptance_criteria.sql` is additive and has no backfill. It creates `task_acceptance_criteria`, adds the nullable `previous_model`, `previous_effort`, `chosen_model` and `chosen_effort` columns to `task_route_switches`, and adds `basis` (NOT NULL DEFAULT `'tasks'`) and `criteria_id` to `task_review_cycles`. Existing cycles stay with `basis = 'tasks'` and existing route switches keep the four choice columns empty. The number 0060 was reserved because 0058 and 0059 belong to Issues #11 and #20; check for collisions when merging.

To roll back:

1. Stop every active review cycle whose basis is not `tasks`. After the rollback those cycles would be read as task-set reviews and fail the task-set guard:
   `UPDATE task_review_cycles SET state = 'stopped', ended_at = now() WHERE basis IN ('criteria','issue') AND state NOT IN ('approved','accepted','stopped');`
2. Run `0060_acceptance_criteria_rollback.sql`. It drops the cycle constraints and the `criteria_id` foreign key before the columns, then the route switch columns, then the `task_acceptance_criteria` table. Cycles, rounds and route switches are kept; the recorded criteria, the review basis and the model/effort chosen in route switches are lost.

# 0075 work machines

`0075_work_machines.sql` records the owning machine for each task, scopes local checkout paths by machine, and adds the database-clock session signal timestamp. Existing ownership is assigned to the latest successfully opened session with a recorded host. Existing checkout paths are assigned to the latest recorded session host for that user and project, falling back to the most recently signaled machine and then the empty host ID.

To roll back, `0075_work_machines_rollback.sql` keeps the most recently updated checkout for each user and project, restores the previous checkout key, and removes the ownership table and signal timestamp. Ownership information and all but one checkout path per user and project are lost.

Rollout follows the normal sequence: end active sessions, stop both instances, apply the migration once, then update and start both instances. Do not mix old and new versions.


# 0076 comprehension

`0076_comprehension.sql` adds the source keyed experience, queued/running requests, PNG storage and per-user openings. Existing project agent choices stay unchanged; `skill_human` becomes an accepted agent choice. The rollback drops these four tables and deletes any `skill_human` settings because the previous agent constraint cannot represent them. Generated experiences, requests, images, openings and those settings are lost.

# 0077 comprehension stages

`0077_comprehension_stages.sql` is additive and has no backfill. It adds the nullable `stage` (`reading` or `composing`) and `knowledge` columns to `comprehension_requests` and the nullable `identity` column to `comprehension_images`. Experiences stay as they are: version 1 rows are converted when opened and are only rewritten when someone generates them again. The rollback drops the three columns; the reading kept for a retry and the image identities are lost, and experiences, requests and images stay. The previous program cannot read version 2 experiences, so it offers to generate them again.

