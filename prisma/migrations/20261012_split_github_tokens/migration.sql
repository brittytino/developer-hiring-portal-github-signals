-- Data-only migration: CandidateProfile.githubToken is now reserved for a personal token the
-- candidate adds on the GitHub Sync page. Sign-in previously copied the OAuth token
-- (prefix "gho_") into it on every login. Move those OAuth tokens to Account.access_token
-- (they are the freshest copy) and clear them from the profile. Personal tokens
-- ("ghp_" / "github_pat_") are left untouched.

UPDATE "Account" a
SET "access_token" = p."githubToken"
FROM "CandidateProfile" p
WHERE p."userId" = a."userId"
  AND a."provider" = 'github'
  AND p."githubToken" LIKE 'gho\_%';

UPDATE "CandidateProfile"
SET "githubToken" = NULL
WHERE "githubToken" LIKE 'gho\_%';
