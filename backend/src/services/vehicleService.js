import supabase, { isSupabaseConfigured } from '../config/supabase.js';
import { FALLBACK_VEHICLES } from '../config/fallbackData.js';

export const getVehiclesFromDb = async ({ category, activeOnly = true } = {}) => {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from('vehicles').select('*');
    if (activeOnly) {
      query = query.eq('is_active', true);
    }
    if (category) {
      query = query.eq('category', category.toLowerCase());
    }
    const { data, error } = await query.order('base_fare', { ascending: true });
    if (error) {
      console.error('[Supabase Query Error] vehicles:', error.message);
      throw error;
    }
    return data;
  }

  // Fallback to in-memory vehicle catalog
  let results = [...FALLBACK_VEHICLES];
  if (activeOnly) {
    results = results.filter(v => v.is_active);
  }
  if (category) {
    results = results.filter(v => v.category.toLowerCase() === category.toLowerCase());
  }
  return results.sort((a, b) => a.base_fare - b.base_fare);
};

export const getVehicleByIdFromDb = async (id) => {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Record not found
      throw error;
    }
    return data;
  }

  const match = FALLBACK_VEHICLES.find(v => v.id === id);
  return match || null;
};

