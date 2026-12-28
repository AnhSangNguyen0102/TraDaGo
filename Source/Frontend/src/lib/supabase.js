import { createClient } from '@supabase/supabase-js';

// Lấy cấu hình Supabase từ biến môi trường
export const supabaseUrl = (process.env.REACT_APP_SUPABASE_URL || '').trim();
export const supabaseAnonKey = (process.env.REACT_APP_SUPABASE_ANON_KEY || '').trim();

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    'Thiếu cấu hình Supabase. Vui lòng thiết lập REACT_APP_SUPABASE_URL và REACT_APP_SUPABASE_ANON_KEY trong file .env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
