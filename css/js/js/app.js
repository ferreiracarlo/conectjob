// Vagas iniciais de exemplo (serão substituídas pelo Supabase no próximo passo)
const sampleJobs = [
  {
    id: 1,
    title: "Garçom para Casamento",
    category: "garcom",
    categoryLabel: "Garçom",
    location: "Centro",
    when: "Sábado • 18h às 01h",
    pay: "R$ 160,00",
    urgent: true
  },
  {
    id: 2,
    title: "Motoboy para Turno Noturno",
    category: "motoboy",
    categoryLabel: "Motoboy",
    location: "Vila Paraíba",
    when: "Hoje • 18h30 às 23h30",
    pay: "R$ 110,00 + taxa",
    urgent: true
  },
  {
    id: 3,
    title: "Diarista / Faxina Residencial",
    category: "limpeza",
    categoryLabel: "Faxina",
    location: "Jardim Esperança",
    when: "Amanhã • 08h às 16h",
    pay: "R$ 140,00",
    urgent: false
  },
  {
    id: 4,
    title: "Babá para Evento Familiar",
    category: "baba",
    categoryLabel: "Babá",
    location: "Portal das Colinas",
    when: "Domingo • 12h às 18h",
    pay: "R$ 130,00",
    urgent: false
  }
];

// Splash Screen rápida
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    const splash = document.getElementById("splash-screen");
    if (splash) splash.classList.add("fade-out");
  }, 900);

  renderJobs("todos");
  setupCategoryFilters();
});

// Renderiza os cards de vagas
function renderJobs(filterCategory) {
  const container = document.getElementById("jobs-container");
  const countBadge = document.getElementById("jobs-count");

  const filtered =
    filterCategory === "todos"
      ? sampleJobs
      : sampleJobs.filter((job) => job.category === filterCategory);

  countBadge.textContent = `${filtered.length} ${filtered.length === 1 ? "vaga disponível" : "vagas disponíveis"}`;

  if (filtered.length === 0) {
    container.innerHTML = `<p style="color: var(--text-muted);">Nenhuma vaga nessa categoria no momento.</p>`;
    return;
  }

  container.innerHTML = filtered
    .map(
      (job) => `
      <article class="job-card">
        <div>
          <div class="job-top">
            <span class="job-tag">${job.categoryLabel}</span>
            ${job.urgent ? `<span class="job-urgent"><i class="ph-fill ph-lightning"></i> Última hora</span>` : ""}
          </div>
          <h4 style="margin-top: 10px;">${job.title}</h4>
          <div class="job-details" style="margin-top: 8px;">
            <span><i class="ph ph-map-pin"></i> ${job.location}</span>
            <span><i class="ph ph-clock"></i> ${job.when}</span>
          </div>
        </div>

        <div class="card-footer">
          <span class="price">${job.pay}</span>
          <button class="btn btn-sm btn-secondary" onclick="openAuthModal('login')">Candidatar</button>
        </div>
      </article>
    `
    )
    .join("");
}

// Filtro por categoria
function setupCategoryFilters() {
  const buttons = document.querySelectorAll(".cat-card");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderJobs(btn.dataset.category);
    });
  });
}

// Controle do Modal de Login / Cadastro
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

// Simulação inicial do envio do formulário (próximo passo: conectar ao Supabase)
function handleAuthSubmit(event) {
  event.preventDefault();
  const email = document.getElementById("user-email").value;
  alert(`Pronto! Formulário validado para ${email}. No próximo passo vamos ligar isso ao Supabase!`);
  closeAuthModal();
}