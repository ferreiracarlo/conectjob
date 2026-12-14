import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://rqvpsdlhaosjmljeoppf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_j4GFaVo7KsA9cXpCy5rlgQ_D2iD6oDI";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Busca vagas abertas no banco
export async function fetchOpenJobs(category = "todos") {
  let query = supabase
    .from("jobs")
    .select("*")
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (category && category !== "todos") {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return data ?? [];
}

// Cadastro com perfil (prestador ou contratante)
export async function signUpUser({ name, email, password, role }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
        role
      }
    }
  });

  if (error) throw error;
  return data;
}

// Login
export async function signInUser({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;
  return data;
}

// Logout
export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Busca perfil completo do usuário logado
export async function getCurrentProfile() {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError) {
    console.error("Erro ao buscar perfil:", profileError.message);
    return null;
  }

  return { ...user, ...profile };
}