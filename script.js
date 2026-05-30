const STORAGE_KEY = "cursoLimpezaComputadores";
const TOTAL_STEPS = 5;

const state = {
  studentName: "",
  completedUnits: [],
  finalApproved: false,
  finalScore: 0
};

const savedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
Object.assign(state, savedState);
state.completedUnits = (state.completedUnits || []).map(Number);

const nameForm = document.querySelector("#nameForm");
const studentNameInput = document.querySelector("#studentName");
const navStudentName = document.querySelector("#navStudentName");
const sidebar = document.querySelector("#sidebar");
const sidebarToggle = document.querySelector(".sidebar-toggle");
const progressBar = document.querySelector("#progressBar");
const progressText = document.querySelector("#progressText");
const sidebarNote = document.querySelector("#sidebarNote");
const finalTest = document.querySelector("#finalTest");
const testFeedback = document.querySelector("#testFeedback");
const certificate = document.querySelector("#certificate");
const certificateName = document.querySelector("#certificateName");
const certificateDate = document.querySelector("#certificateDate");
const printCertificate = document.querySelector("#printCertificate");
const toast = document.querySelector("#toast");

let toastTimer;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayPtBr() {
  return new Date().toLocaleDateString("pt-BR");
}

function displayName() {
  return state.studentName.trim() || "Visitante";
}

function isUnitDone(unitNumber) {
  return state.completedUnits.includes(Number(unitNumber));
}

function isModuleUnlocked(moduleNumber) {
  const number = Number(moduleNumber);
  return number === 1 || isUnitDone(number - 1);
}

function nextLockedMessage(moduleNumber) {
  const previous = Number(moduleNumber) - 1;
  return `Unidade bloqueada. Conclua a atividade da Unidade ${previous} para liberar esta etapa.`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function updateStudentName() {
  const name = displayName();
  navStudentName.textContent = name;
  certificateName.textContent = state.finalApproved ? name : "Nome do aluno";
  if (studentNameInput) {
    studentNameInput.value = state.studentName;
  }
}

function completedStepCount() {
  return state.completedUnits.length + (state.finalApproved ? 1 : 0);
}

function updateProgress() {
  const count = completedStepCount();
  progressBar.style.width = `${(count / TOTAL_STEPS) * 100}%`;
  progressText.textContent = `${count} de ${TOTAL_STEPS} etapas concluidas`;
  sidebarNote.textContent = state.finalApproved
    ? "Curso concluido. Seu certificado esta liberado."
    : "Conclua a atividade de cada unidade para liberar a proxima.";
}

function updateCertificate() {
  if (state.finalApproved) {
    certificate.classList.remove("locked");
    certificateName.textContent = displayName();
    certificateDate.textContent = todayPtBr();
    printCertificate.disabled = false;
  } else {
    certificate.classList.add("locked");
    certificateName.textContent = "Nome do aluno";
    certificateDate.textContent = "--/--/----";
    printCertificate.disabled = true;
  }
}

function updateModuleLocks() {
  document.querySelectorAll("[data-module]").forEach((moduleSection) => {
    const moduleNumber = Number(moduleSection.dataset.module);
    const unlocked = isModuleUnlocked(moduleNumber);
    const message = moduleSection.querySelector(".lock-message");

    moduleSection.classList.toggle("is-locked", !unlocked);
    moduleSection.setAttribute("aria-disabled", String(!unlocked));

    if (message) {
      message.textContent = unlocked ? "" : nextLockedMessage(moduleNumber);
    }
  });

  document.querySelectorAll("[data-module-link]").forEach((link) => {
    const moduleNumber = Number(link.dataset.moduleLink);
    const unlocked = isModuleUnlocked(moduleNumber);
    const done = moduleNumber < 5 ? isUnitDone(moduleNumber) : state.finalApproved;
    const badge = link.querySelector(".status-badge");

    link.classList.toggle("locked", !unlocked);
    link.classList.toggle("done", done);
    link.setAttribute("aria-disabled", String(!unlocked));

    if (badge) {
      if (done) {
        badge.textContent = "Concluido";
      } else {
        badge.textContent = unlocked ? "Liberado" : "Bloqueado";
      }
    }
  });
}

function refreshPageState() {
  updateStudentName();
  updateProgress();
  updateCertificate();
  updateModuleLocks();
}

function markActivityAsDone(unitNumber, feedbackElement) {
  if (!state.completedUnits.includes(unitNumber)) {
    state.completedUnits.push(unitNumber);
    state.completedUnits.sort((a, b) => a - b);
  }

  feedbackElement.classList.remove("error");
  feedbackElement.textContent = "Atividade concluida. A proxima unidade foi liberada.";
  saveState();
  refreshPageState();
}

nameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = studentNameInput.value.trim();

  if (!name) {
    studentNameInput.focus();
    return;
  }

  state.studentName = name;
  saveState();
  refreshPageState();
  showToast("Nome salvo. Bons estudos!");
});

sidebarToggle.addEventListener("click", () => {
  const isOpen = sidebar.classList.toggle("open");
  sidebarToggle.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-module-link]");
  if (!link) {
    return;
  }

  const moduleNumber = Number(link.dataset.moduleLink);
  if (!isModuleUnlocked(moduleNumber)) {
    event.preventDefault();
    showToast(nextLockedMessage(moduleNumber));
    return;
  }

  sidebar.classList.remove("open");
  sidebarToggle.setAttribute("aria-expanded", "false");
});

document.querySelectorAll("[data-nav-link]").forEach((link) => {
  link.addEventListener("click", () => {
    if (!link.matches("[data-module-link].locked")) {
      sidebar.classList.remove("open");
      sidebarToggle.setAttribute("aria-expanded", "false");
    }
  });
});

document.querySelectorAll(".activity").forEach((activityForm) => {
  activityForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const unitNumber = Number(activityForm.dataset.unit);
    const selected = activityForm.querySelector("input[type='radio']:checked");
    const feedback = activityForm.querySelector(".feedback");

    if (!isModuleUnlocked(unitNumber)) {
      feedback.classList.add("error");
      feedback.textContent = nextLockedMessage(unitNumber);
      return;
    }

    if (!selected) {
      feedback.classList.add("error");
      feedback.textContent = "Escolha uma resposta antes de concluir.";
      return;
    }

    if (selected.value !== "correct") {
      feedback.classList.add("error");
      feedback.textContent = "Ainda nao. Revise o conteudo da unidade e tente outra vez.";
      return;
    }

    markActivityAsDone(unitNumber, feedback);
  });
});

finalTest.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!isModuleUnlocked(5)) {
    testFeedback.classList.add("error");
    testFeedback.textContent = "Conclua as quatro unidades antes da avaliacao final.";
    showToast("A avaliacao final ainda esta bloqueada.");
    return;
  }

  if (!state.studentName.trim()) {
    testFeedback.classList.add("error");
    testFeedback.textContent = "Digite seu nome no inicio do site antes de concluir o curso.";
    document.querySelector("#inicio").scrollIntoView({ behavior: "smooth" });
    return;
  }

  let score = 0;
  const questions = ["q1", "q2", "q3", "q4"];
  const missingQuestion = questions.find((question) => !finalTest.querySelector(`input[name='${question}']:checked`));

  if (missingQuestion) {
    testFeedback.classList.add("error");
    testFeedback.textContent = "Responda todas as perguntas antes de enviar.";
    return;
  }

  questions.forEach((question) => {
    const selected = finalTest.querySelector(`input[name='${question}']:checked`);
    if (selected.value === "correct") {
      score += 1;
    }
  });

  state.finalScore = score;
  state.finalApproved = score >= 3;
  saveState();
  refreshPageState();

  if (state.finalApproved) {
    testFeedback.classList.remove("error");
    testFeedback.textContent = `Parabens, voce acertou ${score} de 4. Seu certificado foi liberado.`;
    document.querySelector("#certificado").scrollIntoView({ behavior: "smooth" });
  } else {
    testFeedback.classList.add("error");
    testFeedback.textContent = `Voce acertou ${score} de 4. Revise as unidades e tente novamente.`;
  }
});

printCertificate.addEventListener("click", () => {
  if (state.finalApproved) {
    window.print();
  }
});

refreshPageState();
