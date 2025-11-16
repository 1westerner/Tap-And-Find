/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gnxazlsztnkvaykrbbzn.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdueGF6bHN6dG5rdmF5a3JiYnpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU5Nzk0NjcsImV4cCI6MjA3MTU1NTQ2N30.ILpAzSeqgf0hVoer-Wc6_Ekcxo5l5L7xIe7FZDE3HNc';

export const supabase = createClient(supabaseUrl, supabaseKey);
