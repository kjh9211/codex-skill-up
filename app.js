const agents = [
  { name: "GPT", role: "기획", delay: 650, answer: "요청을 목표, 실행 단계, 완료 기준으로 나눠요." },
  { name: "Claude", role: "검토", delay: 950, answer: "전제와 제약을 검토하고 확인이 필요한 부분을 정리해요." },
  { name: "Gemini", role: "대안 탐색", delay: 1200, answer: "다른 접근법을 비교하고 짧게 검증할 방법을 제안해요." },
];

const form = document.querySelector("#workflow");
const prompt = document.querySelector("#prompt");
const strategy = document.querySelector("#strategy");
const status = document.querySelector("#status");
const results = document.querySelector("#results");
const run = document.querySelector("#run");
const agentList = document.querySelector("#agents");

for (const [index, agent] of agents.entries()) {
  const label = document.createElement("label");
  label.className = "agent";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.name = "agent";
  checkbox.value = index;
  checkbox.checked = true;
  const role = document.createElement("small");
  role.textContent = agent.role;
  label.append(checkbox, agent.name, role);
  agentList.append(label);
}

prompt.addEventListener("input", () => prompt.setCustomValidity(""));
document.querySelector("#example").addEventListener("click", () => {
  prompt.value = "신규 사용자 온보딩을 개선할 실험 계획을 세워줘.";
  prompt.setCustomValidity("");
  prompt.focus();
});

function addResult(title, message, isSummary = false) {
  const card = document.createElement("article");
  card.className = isSummary ? "result summary" : "result";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const body = document.createElement("p");
  body.textContent = message;
  card.append(heading, body);
  results.append(card);
  return body;
}

async function simulate(task, previousResult) {
  task.body.textContent = "처리 중…";
  await new Promise((resolve) => setTimeout(resolve, task.agent.delay));
  const answer = task.agent.answer;
  task.body.textContent = previousResult
    ? "예시 응답 · " + answer + "\n전달받은 결과 · " + previousResult
    : "예시 응답 · " + answer;
  return answer;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (run.disabled) return;

  const request = prompt.value.trim();
  if (!request) {
    prompt.setCustomValidity("작업 요청을 입력해 주세요.");
    prompt.reportValidity();
    return;
  }

  const selected = new FormData(form).getAll("agent").map((index) => agents[index]);
  if (!selected.length) {
    status.textContent = "에이전트를 한 개 이상 선택해 주세요";
    agentList.querySelector("input").focus();
    return;
  }

  const sequential = strategy.value === "sequence";
  const controls = Array.from(form.elements);
  controls.forEach((control) => { control.disabled = true; });
  results.classList.remove("empty");
  results.replaceChildren();
  status.textContent = "실행 중";
  try {
    const tasks = selected.map((agent) => ({
      agent,
      body: addResult(agent.name + " · " + agent.role, "대기 중"),
    }));
    const answers = [];
    if (sequential) {
      for (const task of tasks) {
        answers.push(await simulate(task, answers.at(-1)));
      }
    } else {
      answers.push(...await Promise.all(tasks.map((task) => simulate(task))));
    }
    addResult("종합 결과 · 예시", request + "\n\n" + answers.map((answer, index) =>
      (index + 1) + ". " + answer
    ).join("\n"), true);
    status.textContent = "완료";
  } catch {
    status.textContent = "실행 실패";
    addResult("실행 오류", "워크플로우를 다시 실행해 주세요.");
  } finally {
    controls.forEach((control) => { control.disabled = false; });
  }
});
