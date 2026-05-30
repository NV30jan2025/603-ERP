require('dotenv').config({ path: 'd:/codes3/sites/603-ERP/.env.local' });
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

sb.from('approval_requests').select('*, user:users!approval_requests_requester_id_fkey(id, full_name, email)').then(res => console.log('Fixed query error:', JSON.stringify(res.error, null, 2))).catch(e => console.error(e));

sb.from('approval_requests').select('*, user:users(id, full_name, email)').then(res => console.log('Alternative query error:', JSON.stringify(res.error, null, 2))).catch(e => console.error(e));

sb.from('approval_requests').select('*, user:requester_id(id, full_name, email)').then(res => console.log('Current query error:', JSON.stringify(res.error, null, 2))).catch(e => console.error(e));
