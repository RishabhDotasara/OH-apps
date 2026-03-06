import { createClient } from '@supabase/supabase-js'

// Create a single supabase client for interacting with your database
const supabase = createClient('https://afekuklxwokoebrhftbz.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmZWt1a2x4d29rb2VicmhmdGJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzA5NTYsImV4cCI6MjA4ODM0Njk1Nn0.slHHBN4iyyMw9U4UspUjW5JtWMoX3OBLILbwhHV3io4')