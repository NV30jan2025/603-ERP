require('dotenv').config({ path: 'd:/codes3/sites/603-ERP/.env.local' });
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

sb.from('approval_requests').select('*, user:requester_id(id, full_name, email), steps:approval_steps(*)').then(res => console.log('approval query error:', JSON.stringify(res.error, null, 2))).catch(e => console.error(e));

sb.from('leave_requests').select('*, user:users!leave_requests_user_id_fkey(full_name, email, role), hr_reviewer:users!leave_requests_hr_reviewed_by_fkey(full_name), manager_reviewer:users!leave_requests_manager_reviewed_by_fkey(full_name)').then(res => console.log('leave query error:', JSON.stringify(res.error, null, 2))).catch(e => console.error(e));

sb.from('leave_requests').select('*, user:users(full_name, email, role)').then(res => console.log('leave old query error:', JSON.stringify(res.error, null, 2))).catch(e => console.error(e));
