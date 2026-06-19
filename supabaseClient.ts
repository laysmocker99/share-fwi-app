import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://smyokthemyeuzeyidigc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNteW9rdGhlbXlldXpleWlkaWdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4NTQwMDYsImV4cCI6MjA5NzQzMDAwNn0.dJAv0WrkIHy9tyuHb-RSsVZV7P4A5MKcIsANH6KLyCc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
