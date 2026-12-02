const PAGE_SIZE = 256;
const NUM_PAGES = 8;
const NUM_FRAMES = 4;
const MAX_VIRTUAL_ADDR = NUM_PAGES * PAGE_SIZE - 1;

const state = {
  page_table: new Array(NUM_PAGES).fill(-1),
  valid: new Array(NUM_PAGES).fill(0),
  frame_table: new Array(NUM_FRAMES).fill(-1),
  next_frame: 0,
  hits: 0,
  page_faults: 0,
  lastTranslation: null,
};

const form = document.getElementById("translate-form");
const addrInput = document.getElementById("virtual-addr");
const addrErrorText = document.getElementById("addr-error-text");
const resetBtn = document.getElementById("reset-btn");
const statTotal = document.getElementById("stat-total");
const statHits = document.getElementById("stat-hits");
const statFaults = document.getElementById("stat-faults");
const outcomeBadge = document.getElementById("outcome-badge");
const translationOutput = document.getElementById("translation-output");
const pageTableBody = document.getElementById("page-table-body");
const frameTableBody = document.getElementById("frame-table-body");

function initMemory() {
  for (let i = 0; i < NUM_PAGES; i++) {
    state.page_table[i] = -1;
    state.valid[i] = 0;
  }

  for (let i = 0; i < NUM_FRAMES; i++) {
    state.frame_table[i] = -1;
  }

  // Pre-load Pages 0 and 2 into Frames 0 and 1, matching main.c
  state.page_table[0] = 0;
  state.valid[0] = 1;
  state.frame_table[0] = 0;

  state.page_table[2] = 1;
  state.valid[2] = 1;
  state.frame_table[1] = 2;

  state.next_frame = 2;
  state.hits = 0;
  state.page_faults = 0;
  state.lastTranslation = null;
}

function translateAddress(virtualAddr) {
  const pageNum = Math.trunc(virtualAddr / PAGE_SIZE);
  const offset = virtualAddr % PAGE_SIZE;

  let frameNum;
  let isHit = false;
  let replacedPage = null;

  if (state.valid[pageNum] === 1) {
    frameNum = state.page_table[pageNum];
    state.hits++;
    isHit = true;
  } else {
    state.page_faults++;
    frameNum = state.next_frame;

    if (state.frame_table[frameNum] !== -1) {
      replacedPage = state.frame_table[frameNum];
      state.valid[replacedPage] = 0;
      state.page_table[replacedPage] = -1;
    }

    state.page_table[pageNum] = frameNum;
    state.valid[pageNum] = 1;
    state.frame_table[frameNum] = pageNum;
    state.next_frame = (state.next_frame + 1) % NUM_FRAMES;
  }

  const physicalAddr = frameNum * PAGE_SIZE + offset;

  state.lastTranslation = {
    virtualAddr,
    pageNum,
    offset,
    frameNum,
    isHit,
    replacedPage,
    physicalAddr,
  };
}

function renderStats() {
  statTotal.textContent = String(state.hits + state.page_faults);
  statHits.textContent = String(state.hits);
  statFaults.textContent = String(state.page_faults);
}

function createStepItem(title, lines) {
  const li = document.createElement("li");
  const strong = document.createElement("strong");
  strong.textContent = title;
  li.append(strong);

  const detail = document.createElement("div");
  detail.className = "step-detail";
  for (const line of lines) {
    const span = document.createElement("span");
    span.className = "step-detail-line";
    span.textContent = line;
    detail.append(span);
  }
  li.append(detail);
  return li;
}

function renderTranslation() {
  const tx = state.lastTranslation;
  translationOutput.replaceChildren();

  if (!tx) {
    outcomeBadge.className = "badge badge-neutral";
    outcomeBadge.textContent = "Ready";

    const p = document.createElement("p");
    p.className = "empty-state";
    p.textContent = `Enter a virtual address (0-${MAX_VIRTUAL_ADDR}) and click Translate to view the address breakdown, page table lookup, and physical address.`;
    translationOutput.append(p);
    return;
  }

  outcomeBadge.className = tx.isHit ? "badge badge-hit" : "badge badge-fault";
  outcomeBadge.textContent = tx.isHit ? "Page Hit" : "Page Fault";

  const step2Lines = [];
  if (tx.isHit) {
    step2Lines.push(`Page Hit! Page ${tx.pageNum} is already in Frame ${tx.frameNum}.`);
  } else {
    step2Lines.push(`PAGE FAULT! Page ${tx.pageNum} is not in physical memory.`);
    if (tx.replacedPage !== null) {
      step2Lines.push(`Memory full -> Replacing Page ${tx.replacedPage} in Frame ${tx.frameNum}.`);
    }
    step2Lines.push(`Loaded Page ${tx.pageNum} into Frame ${tx.frameNum}.`);
  }

  const list = document.createElement("ol");
  list.className = "steps-list";
  list.append(
    createStepItem(`Step 1: Break down Virtual Address ${tx.virtualAddr}`, [
      `Page Number = ${tx.virtualAddr} / ${PAGE_SIZE} = ${tx.pageNum}`,
      `Page Offset = ${tx.virtualAddr} % ${PAGE_SIZE} = ${tx.offset}`,
    ]),
    createStepItem(`Step 2: Look up Page ${tx.pageNum} in Page Table`, step2Lines),
    createStepItem("Step 3: Calculate Physical Address", [
      `Physical Address = (Frame ${tx.frameNum} * ${PAGE_SIZE}) + ${tx.offset} = ${tx.physicalAddr}`,
    ])
  );
  translationOutput.append(list);
}

function renderPageTable() {
  pageTableBody.replaceChildren();
  const activePage = state.lastTranslation?.pageNum ?? null;

  for (let i = 0; i < NUM_PAGES; i++) {
    const tr = document.createElement("tr");
    if (i === activePage) {
      tr.className = "row-active";
    }

    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = String(i);

    const validTd = document.createElement("td");
    validTd.textContent = String(state.valid[i]);

    const frameTd = document.createElement("td");
    frameTd.textContent = state.valid[i] === 1 ? String(state.page_table[i]) : "-";

    const statusTd = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.className = state.valid[i] === 1 ? "badge badge-hit" : "badge badge-neutral";
    statusBadge.textContent = state.valid[i] === 1 ? "In Memory" : "Not in Memory";
    statusTd.append(statusBadge);

    tr.append(th, validTd, frameTd, statusTd);
    pageTableBody.append(tr);
  }
}

function renderFrameTable() {
  frameTableBody.replaceChildren();
  const activeFrame = state.lastTranslation?.frameNum ?? null;

  for (let i = 0; i < NUM_FRAMES; i++) {
    const tr = document.createElement("tr");
    if (i === activeFrame) {
      tr.className = "row-active";
    }

    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = String(i);

    const rangeTd = document.createElement("td");
    const start = i * PAGE_SIZE;
    const end = start + PAGE_SIZE - 1;
    rangeTd.textContent = `${start}-${end}`;

    const pageTd = document.createElement("td");
    pageTd.textContent = state.frame_table[i] !== -1 ? `Page ${state.frame_table[i]}` : "Empty";

    const fifoTd = document.createElement("td");
    if (i === state.next_frame) {
      const fifoBadge = document.createElement("span");
      fifoBadge.className = "badge badge-fifo";
      fifoBadge.textContent = "Next";
      fifoTd.append(fifoBadge);
    } else {
      fifoTd.textContent = "-";
    }

    tr.append(th, rangeTd, pageTd, fifoTd);
    frameTableBody.append(tr);
  }
}

function render() {
  renderStats();
  renderTranslation();
  renderPageTable();
  renderFrameTable();
}

// Validation helpers matching modern-web-guidance (blur/submit validation, clear on input)
function validateAddressInput() {
  const raw = addrInput.value.trim();
  if (raw === "") {
    addrInput.setCustomValidity("Please enter a virtual address between 0 and 2047.");
    return null;
  }
  if (!/^\d+$/.test(raw)) {
    addrInput.setCustomValidity("Invalid address. Please enter a whole number between 0 and 2047.");
    return null;
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_VIRTUAL_ADDR) {
    addrInput.setCustomValidity(`Virtual address must be between 0 and ${MAX_VIRTUAL_ADDR}.`);
    return null;
  }
  addrInput.setCustomValidity("");
  return value;
}

function linkError(el, shown) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
  else el.removeAttribute("aria-describedby");
}

function syncValidationUI(showInvalid) {
  const isInvalid = showInvalid && !addrInput.validity.valid;
  addrInput.classList.toggle("user-invalid-fallback", isInvalid);
  addrInput.setAttribute("aria-invalid", isInvalid ? "true" : "false");
  linkError(addrInput, isInvalid);
  if (isInvalid) {
    addrErrorText.textContent = addrInput.validationMessage;
  }
}

addrInput.addEventListener("input", () => {
  addrInput.setCustomValidity("");
  syncValidationUI(false);
});

addrInput.addEventListener("blur", () => {
  if (addrInput.value.trim() !== "") {
    validateAddressInput();
    syncValidationUI(true);
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = validateAddressInput();
  if (value === null) {
    syncValidationUI(true);
    addrInput.focus();
    return;
  }
  syncValidationUI(false);
  translateAddress(value);
  render();
  addrInput.select();
});

resetBtn.addEventListener("click", () => {
  initMemory();
  addrInput.value = "";
  addrInput.setCustomValidity("");
  syncValidationUI(false);
  render();
});

initMemory();
render();
