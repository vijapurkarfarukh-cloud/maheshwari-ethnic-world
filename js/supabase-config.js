/* ==========================================================================
   Supabase connection for order storage.
   The URL and publishable (anon) key are PUBLIC by design: Row Level Security
   in the database only lets visitors insert new orders. Reading and updating
   orders requires an admin login (see admin.html and README).
   ========================================================================== */

window.SUPABASE_CONFIG = {
  URL: "https://vzhdhqkmpezyvqzfkwfq.supabase.co",
  ANON_KEY: "sb_publishable_n_C5DXC7BO43Fbu1xCez7w_lA3ACHo5"
};
