/*
 * Appears in the admin chunk and nowhere else. scripts/size-budget.mjs looks for it to prove that nothing from
 * src/admin reached a file the public site downloads (and that the check is not looking at an empty target).
 */
export const ADMIN_MARKER = 'aura-admin-chunk-marker'
