import { supabase } from './supabase'

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name_es, name_en, sort_order')
    .order('sort_order', { ascending: true })
  if (error) throw error
  return data || []
}
