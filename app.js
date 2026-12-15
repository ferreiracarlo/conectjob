import {
  supabase,
  fetchOpenJobs,
  signUpUser,
  signInUser,
  signOutUser,
  getCurrentProfile,
  uploadAvatar,
  updateWorkerProfile
} from "./supabase.js";

const categoryLabels = {
  garcom: "Garçom",
  cozinha: "Cozinheiro",
  baba: "Babá",
  motoboy: "Motoboy",
  limpeza: "Faxina",
  ajudante: "Ajudante"
};

const fallbackJobs = [
  {
    id: "demo-1",
    title: "Garçom para Casamento",
    category: "garcom",
    location: "Centro",
    schedule_text: "Sábado • 18h às 01h",
    pay_text: "R$ 160,00",
    urgent: true
  },
  {
    id: "demo-2",
    title: "Motoboy para Turno Noturno",
    category: "motoboy",
    location: "Vila Paraíba",
    schedule_text: "Hoje • 18h30 às 23h30",
    pay_text: "R$ 110,00 + taxa",
    urgent: true
  },
  {
    id: "demo-3",
    title: "Diarista / Faxina Residencial",
    category: "limpeza",
    location: "Jardim Esperança",
    schedule_text: "Amanhã • 08h às 16h",
    pay_text: "R$ 140,00",
    urgent: false
  },
  {
    id: "demo-4",
    title: "Babá para Evento Familiar",
    category: "baba",
    location: "Portal das Colinas",
    schedule_text: "Domingo • 12h às 18h",
    pay_text: "R$ 130,00",
    urgent: false
  }
];

let currentCategory = "todos";
let currentProfile = null;
let selectedAvatarFile = null;

window.addEventListener("DOMContentLoaded", async () => {
  setTimeout(() => {
    const splash = document.getElementById("splash-screen");
    if (splash) splash.classList.add("fade-out");
  }, 900);

  setupCategoryFilters();
  await refreshSessionUI();
  await loadAndRenderJobs(currentCategory);

  supabase.auth.onAuthStateChange(async () => {
    await refreshSessionUI();
  });
});

async function refreshSessionUI() {
  currentProfile = await getCurrentProfile();
  const navActions = document.querySelector(".nav-actions");
  const workerDashboard = document.getElementById("worker-dashboard");
  const heroSection = document.getElementById("hero-section");

  if (!navActions) return;

  if (currentProfile) {
    const roleLabel = currentProfile.role === "contratante" ? "Contratante" : "Prestador";
    navActions.innerHTML = `
      <span class="pill-info">${currentProfile.full_name} • ${roleLabel}</span>
      <button class="btn btn-ghost" onclick="handleLogout()">Sair</button>
    `;

    if (heroSection) heroSection.classList.add("hidden");

    if (currentProfile.role === "prestador" && workerDashboard) {
      workerDashboard.classList.remove("hidden");
      populateWorkerProfileForm(currentProfile);
    }
  } else {
    navActions.innerHTML = `
      <button class="btn btn-ghost" onclick="openAuthModal('login')">Entrar</button>
      <button class="btn btn-primary" onclick="openAuthModal('register')">Criar Conta</button>
    `;

    if (heroSection) heroSection.classList.remove("hidden");
    if (workerDashboard) workerDashboard.classList.add("hidden");
  }
}

function populateWorkerProfileForm(profile) {
  document.getElementById("prof-name").value = profile.full_name || "";
  document.getElementById("prof-area").value = profile.work_area || "";
  document.getElementById("prof-whatsapp").value = profile.whatsapp || "";
  document.getElementById("prof-address").value = profile.address || "";
  document.getElementById("prof-availability").value = profile.availability || "";
  document.getElementById("prof-bio").value = profile.bio || "";

  const avatarImg = document.getElementById("profile-avatar-preview");
  if (profile.avatar_url) {
    avatarImg.src = profile.avatar_url;
  } else {
    const encodedName = encodeURIComponent(profile.full_name || "ConectJob");
    avatarImg.src = `https://ui-avatars.com/api/?name=${encodedName}&background=10b981&color=052e16&size=200`;
  }
}

function previewAvatarFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    alert("A foto deve ter no máximo 2 MB.");
    event.target.value = "";
    return;
  }

  selectedAvatarFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("profile-avatar-preview").src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function handleSaveWorkerProfile(event) {
  event.preventDefault();
  if (!currentProfile) return;

  const saveBtn = document.getElementById("save-profile-btn");
  const statusEl = document.getElementById("profile-save-status");

  saveBtn.disabled = true;
  saveBtn.innerHTML = `<i class="ph ph-spinner"></i> Salvando...`;
  statusEl.textContent = "";

  try {
    let avatarUrl = currentProfile.avatar_url || null;

    if (selectedAvatarFile) {
      avatarUrl = await uploadAvatar(currentProfile.id, selectedAvatarFile);
      selectedAvatarFile = null;
    }

    const updates = {
      full_name: document.getElementById("prof-name").value.trim(),
      work_area: document.getElementById("prof-area").value,
      whatsapp: document.getElementById("prof-whatsapp").value.trim(),
      address: document.getElementById("prof-address").value.trim(),
      availability: document.getElementById("prof-availability").value.trim(),
      bio: document.getElementById("prof-bio").value.trim(),
      avatar_url: avatarUrl
    };

    const updated = await updateWorkerProfile(currentProfile.id, updates);
    currentProfile = { ...currentProfile, ...updated };

    await refreshSessionUI();
    statusEl.textContent = "Perfil atualizado com sucesso!";
    setTimeout(() => {
      statusEl.textContent = "";
    }, 4000);
  } catch (err) {
    alert(`Erro ao salvar perfil: ${err.message}`);
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerHTML = `<i class="ph-bold ph-floppy-disk"></i> Salvar Meu Perfil`;
  }
}

async function loadAndRenderJobs(filterCategory) {
  const container = document.getElementById("jobs-container");
  const countBadge = document.getElementById("jobs-count");

  container.innerHTML = `<p style="color: var(--text-muted);">Carregando vagas...</p>`;

  try {
    const dbJobs = await fetchOpenJobs(filterCategory);

    if (dbJobs.length === 0 && filterCategory === "todos") {
      renderJobsList(fallbackJobs, container, countBadge, true);
      return;
    }

    renderJobsList(dbJobs, container, countBadge, false);
  } catch (err) {
    console.warn("Usando vagas de exemplo:", err.message);
    const filteredFallback =
      filterCategory === "todos"
        ? fallbackJobs
        : fallbackJobs.filter((job) => job.category === filterCategory);
    renderJobsList(filteredFallback, container, countBadge, true);
  }
}

function renderJobsList(jobs, container, countBadge, isDemo) {
  countBadge.textContent = `${jobs.length} ${jobs.length === 1 ? "vaga disponível" : "vagas disponíveis"}${isDemo ? " (exemplo)" : ""}`;

  if (jobs.length === 0) {
    container.innerHTML = `<p style="color: var(--text-muted);">Nenhuma vaga nessa categoria no momento.</p>`;
    return;
  }

  container.innerHTML = jobs
    .map((job) => {
      const label = categoryLabels[job.category] || job.category;
      const actionHandler = isDemo
        ? `openAuthModal('login')`
        : `handleApplyJob('${job.id}')`;

      return `
        <article class="job-card">
          <div>
            <div class="job-top">
              <span class="job-tag">${label}</span>
              ${job.urgent ? `<span class="job-urgent"><i class="ph-fill ph-lightning"></i> Última hora</span>` : ""}
            </div>
            <h4 style="margin-top: 10px;">${job.title}</h4>
            <div class="job-details" style="margin-top: 8px;">
              <span><i class="ph ph-map-pin"></i> ${job.location}</span>
              <span><i class="ph ph-clock"></i> ${job.schedule_text}</span>
            </div>
          </div>

          <div class="card-footer">
            <span class="price">${job.pay_text}</span>
            <button class="btn btn-sm btn-secondary" onclick="${actionHandler}">Candidatar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function setupCategoryFilters() {
  const buttons = document.querySelectorAll(".cat-card");
  buttons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentCategory = btn.dataset.category;
      await loadAndRenderJobs(currentCategory);
    });
  });
}

function openAuthModal(mode = "login", defaultRole = "prestador") {
  const modal = document.getElementById("auth-modal");
  modal.classList.remove("hidden");
  switchAuthTab(mode);

  if (mode === "register") {
    const radio = document.querySelector(`input[name="role"][value="${defaultRole}"]`);
    if (radio) radio.checked = true;
  }
}

function closeAuthModal() {
  document.getElementById("auth-modal").classList.add("hidden");
}

function switchAuthTab(mode) {
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const registerFields = document.getElementById("register-fields");
  const submitBtn = document.getElementById("auth-submit-btn");

  if (mode === "register") {
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    registerFields.classList.remove("hidden");
    submitBtn.textContent = "Criar minha conta";
  } else {
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    registerFields.classList.add("hidden");
    submitBtn.textContent = "Entrar no ConectJob";
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();

  const isRegister = !document.getElementById("register-fields").classList.contains("hidden");
  const email = document.getElementById("user-email").value.trim();
  const password = document.getElementById("user-password").value;
  const submitBtn = document.getElementById("auth-submit-btn");

  submitBtn.disabled = true;
  submitBtn.textContent = "Aguarde...";

  try {
    if (isRegister) {
      const name = document.getElementById("user-name").value.trim();
      const role = document.querySelector('input[name="role"]:checked')?.value || "prestador";

      if (!name) {
        alert("Informe seu nome completo.");
        return;
      }

      const data = await signUpUser({ name, email, password, role });
      closeAuthModal();
      event.target.reset();

      if (data.session) {
        await refreshSessionUI();
      } else {
        alert("Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.");
      }
    } else {
      await signInUser({ email, password });
      closeAuthModal();
      event.target.reset();
      await refreshSessionUI();
      await loadAndRenderJobs(currentCategory);
    }
  } catch (err) {
    alert(`Erro na autenticação: ${err.message}`);
  } finally {
    submitBtn.disabled = false;
    switchAuthTab(isRegister ? "register" : "login");
  }
}

async function handleLogout() {
  try {
    await signOutUser();
    currentProfile = null;
    await refreshSessionUI();
  } catch (err) {
    alert(`Erro ao sair: ${err.message}`);
  }
}

async function handleApplyJob(jobId) {
  if (!currentProfile) {
    openAuthModal("login", "prestador");
    return;
  }

  if (currentProfile.role !== "prestador") {
    alert("Apenas perfis de Prestador podem se candidatar às vagas.");
    return;
  }

  try {
    const { error } = await supabase.from("applications").insert({
      job_id: jobId,
      worker_id: currentProfile.id,
      status: "pending"
    });

    if (error) {
      if (error.code === "23505") {
        alert("Você já se candidatou a esta vaga.");
      } else {
        throw error;
      }
      return;
    }

    alert("Candidatura enviada com sucesso!");
  } catch (err) {
    alert(`Não foi possível candidatar-se: ${err.message}`);
  }
}

window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.switchAuthTab = switchAuthTab;
window.handleAuthSubmit = handleAuthSubmit;
window.handleLogout = handleLogout;
window.handleApplyJob = handleApplyJob;
window.previewAvatarFile = previewAvatarFile;
window.handleSaveWorkerProfile = handleSaveWorkerProfile;