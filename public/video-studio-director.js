(() => {
  'use strict';
  const KEY = 'nasrinai.videoStudio.director.v1';
  const PROMPT_KEY = 'nasrinai.videoStudio.promptLibrary.v1';
  const $ = (id) => document.getElementById(id);
  const clampText = (value, max = 2000) => String(value || '').trim().slice(0, max);
  const uid = () => (globalThis.crypto && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID() : 'shot-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const presets = {
    drama: { label: 'Short drama', beats: [
      ['The hook', 'Open on a striking visual or a character facing an urgent choice.'],
      ['The setup', 'Establish the character, location, and what they stand to lose.'],
      ['The turn', 'Reveal new information that changes the meaning of the opening.'],
      ['The confrontation', 'Build tension through a decisive action or emotional exchange.'],
      ['The cliffhanger', 'End on a surprising reveal or unresolved question.']
    ]},
    music: { label: 'Music video', beats: [
      ['Opening image', 'Introduce the visual world with a memorable establishing shot.'],
      ['First verse', 'Use intimate character details and movement that fit the lyrical mood.'],
      ['Build', 'Increase visual scale and motion as the music builds.'],
      ['Chorus', 'Deliver the strongest performance image and visual motif.'],
      ['Bridge', 'Change location, framing, or visual texture to create contrast.'],
      ['Final refrain', 'Return to the central motif with a new emotional meaning.']
    ]},
    product: { label: 'Product advertisement', beats: [
      ['The hook', 'Show a compelling problem, desire, or unexpected visual.'],
      ['Product reveal', 'Reveal the product clearly in a clean hero composition.'],
      ['Detail', 'Show a tactile close-up that communicates material and quality.'],
      ['Benefit', 'Show the product being used in a believable real-world moment.'],
      ['Call to action', 'Finish with a composed hero shot and room for a CTA overlay.']
    ]},
    social: { label: 'Social short', beats: [
      ['Stop the scroll', 'Start with a surprising image or a direct visual question.'],
      ['Promise', 'Show what the viewer will learn, feel, or see.'],
      ['Payoff', 'Deliver the key moment with clear visual progression.'],
      ['Proof', 'Show a concrete result, reaction, or before-and-after.'],
      ['CTA', 'End with a clean composition that leaves space for a short CTA.']
    ]}
  };
  const state = { workflow: 'drama', shots: [], prompts: [] };
  const continuityFields = [
    ['characters', 'directorCharacters', 'Characters'],
    ['locations', 'directorLocations', 'Locations'],
    ['props', 'directorProps', 'Props'],
    ['continuity', 'directorContinuity', 'Continuity rules']
  ];
  const maxPromptLength = 2000;
  const continuityHeading = '\n\nContinuity bible:\n';
  const projectName = () => clampText($('directorProjectName')?.value, 80) || 'Untitled video';
  const readContinuity = () => Object.fromEntries(continuityFields.map(([key, id]) => [key, clampText($(id)?.value, 800)]));
  const withoutContinuity = (prompt) => prompt.split(continuityHeading, 1)[0].trimEnd();
  function loadJson(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value == null ? fallback : value; }
    catch (_) { return fallback; }
  }
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        version: 1, workflow: state.workflow, shots: state.shots,
        projectName: projectName(), brief: clampText($('directorBrief')?.value, 1200),
        style: clampText($('directorStyle')?.value, 180), ratio: $('directorRatio')?.value || '9:16',
        duration: Number($('directorDuration')?.value) || 30,
        ...readContinuity(), updatedAt: new Date().toISOString()
      }));
      localStorage.setItem(PROMPT_KEY, JSON.stringify(state.prompts));
      const status = $('directorSaveState');
      if (status) status.textContent = 'Director plan saved on this device';
    } catch (_) {
      const status = $('directorSaveState');
      if (status) status.textContent = 'Could not save locally — check browser storage';
    }
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function setStatus(message) { const node = $('directorStatus'); if (node) node.textContent = message; }
  function makeShotList() {
    const brief = clampText($('directorBrief')?.value, 1200);
    if (!brief) { setStatus('Add a project idea first so the shot plan has a clear direction.'); $('directorBrief')?.focus(); return; }
    const preset = presets[state.workflow] || presets.drama;
    const style = clampText($('directorStyle')?.value, 180) || 'cinematic, natural lighting, intentional camera movement';
    const ratio = $('directorRatio')?.value || '9:16';
    const duration = Math.max(5, Math.min(60, Number($('directorDuration')?.value) || 30));
    const each = Math.max(1, Math.floor(duration / preset.beats.length));
    state.shots = preset.beats.map((beat, index) => ({
      id: uid(), number: index + 1, title: beat[0],
      seconds: index === preset.beats.length - 1 ? Math.max(1, duration - each * (preset.beats.length - 1)) : each,
      prompt: beat[1] + ' Project brief: ' + brief + '. Visual direction: ' + style + '. Shot ' + (index + 1) + ' of ' + preset.beats.length + '. Compose for ' + ratio + '. Maintain consistent characters, wardrobe, props, lighting logic, and visual style. No unintended text, logos, or watermarks.',
      locked: false
    }));
    applyContinuity(false);
    setStatus('Created ' + state.shots.length + ' editable shot prompts. Review each before generating footage.');
  }
  function applyContinuity(announce = true) {
    if (!state.shots.length) {
      if (announce) setStatus('Create a shot plan before applying continuity notes.');
      return;
    }
    const notes = readContinuity();
    const entries = continuityFields.filter(([key]) => notes[key]).map(([key, , label]) => [label, notes[key]]);
    const headingsSize = entries.reduce((size, [label]) => size + label.length + 3, continuityHeading.length);
    const noteLimit = entries.length ? Math.floor((maxPromptLength / 2 - headingsSize) / entries.length) : 0;
    const shortened = entries.some(([, note]) => note.length > noteLimit);
    const suffix = entries.length
      ? continuityHeading + entries.map(([label, note]) => label + ': ' + note.slice(0, noteLimit).trimEnd()).join('\n')
      : '';
    state.shots = state.shots.map((shot) => {
      const basePrompt = typeof shot.basePrompt === 'string' ? shot.basePrompt : withoutContinuity(shot.prompt);
      const prompt = basePrompt.slice(0, maxPromptLength - suffix.length).trimEnd() + suffix;
      return { ...shot, basePrompt, prompt };
    });
    renderShots();
    persist();
    if (announce) setStatus(shortened
      ? 'Added shortened notes from each continuity field. Export the plan to keep the full notes.'
      : suffix ? 'Continuity notes applied to every shot prompt.' : 'Continuity notes cleared from the shot prompts.');
  }
  function renderShots() {
    const root = $('directorShots'); if (!root) return; root.replaceChildren();
    if (!state.shots.length) {
      root.append(el('div', 'director-empty', 'Your shot plan will appear here. Generate a plan from a brief, then edit each shot before sending it to the video generator.'));
      return;
    }
    state.shots.forEach((shot, index) => {
      const card = el('article', 'director-shot');
      const head = el('div', 'director-shot-head');
      const label = el('div');
      label.append(el('strong', '', String(index + 1).padStart(2, '0') + ' · ' + shot.title));
      label.append(el('div', 'director-shot-meta', shot.seconds + 's planned · editable prompt'));
      head.append(label);
      const remove = el('button', 'director-btn', 'Remove shot');
      remove.type = 'button'; remove.dataset.action = 'remove-shot'; remove.dataset.id = shot.id; head.append(remove); card.append(head);
      const textarea = el('textarea'); textarea.value = shot.prompt; textarea.maxLength = 2000;
      textarea.setAttribute('aria-label', 'Prompt for shot ' + (index + 1) + ': ' + shot.title);
      textarea.dataset.action = 'edit-shot'; textarea.dataset.id = shot.id; card.append(textarea);
      const actions = el('div', 'director-shot-actions');
      const use = el('button', 'director-btn primary', 'Use in video generator');
      use.type = 'button'; use.dataset.action = 'use-shot'; use.dataset.id = shot.id;
      const save = el('button', 'director-btn', 'Save to prompt library');
      save.type = 'button'; save.dataset.action = 'save-shot'; save.dataset.id = shot.id;
      actions.append(use, save); card.append(actions); root.append(card);
    });
  }
  function renderLibrary() {
    const root = $('directorLibraryList'); if (!root) return; root.replaceChildren();
    if (!state.prompts.length) {
      root.append(el('div', 'director-empty', 'No saved prompts yet. Save a shot prompt to reuse it in future projects on this device.')); return;
    }
    state.prompts.forEach((item) => {
      const row = el('div', 'director-prompt-row'); row.append(el('span', '', item.name));
      const actions = el('div', 'director-shot-actions');
      const use = el('button', 'director-btn', 'Use'); use.type = 'button'; use.dataset.action = 'use-library'; use.dataset.id = item.id;
      const remove = el('button', 'director-btn', 'Delete'); remove.type = 'button'; remove.dataset.action = 'delete-library'; remove.dataset.id = item.id;
      actions.append(use, remove); row.append(actions); root.append(row);
    });
  }
  function usePrompt(prompt) {
    const input = $('prompt');
    if (!input) { setStatus('The existing video prompt field was not found; refresh Video Studio and try again.'); return; }
    input.value = clampText(prompt, 2000);
    input.dispatchEvent(new Event('input', { bubbles: true })); input.focus();
    setStatus('Prompt copied into the existing video generator. Review it and press Generate scene when ready.');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    input.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'center' });
  }
  function downloadShotPlan() {
    if (!state.shots.length) { setStatus('Create a shot plan before exporting it.'); return; }
    const payload = {
      schemaVersion: 1, projectName: projectName(),
      workflow: state.workflow, format: $('directorRatio')?.value || '9:16',
      brief: clampText($('directorBrief')?.value, 1200),
      continuityBible: readContinuity(),
      shots: state.shots.map((shot, index) => ({ order: index + 1, title: shot.title, durationSeconds: shot.seconds, prompt: clampText(shot.prompt, 2000) })),
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = el('a'); link.href = url;
    link.download = 'nasrinai-shot-plan.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Shot plan exported as JSON. This exports the plan, not a rendered video.');
  }
  function injectPanel() {
    if ($('directorWorkflow')) return;
    const host = $('createPanel'); if (!host) return;
    const section = el('section', 'director-workflow'); section.id = 'directorWorkflow';
    section.setAttribute('aria-labelledby', 'directorTitle');
    section.innerHTML = [
      '<div class="director-head"><div><h2 id="directorTitle">Director &amp; Shot Planner</h2><p>Turn a creative brief into an editable sequence of shot prompts. Review every shot, then send prompts to the existing video generator one at a time.</p></div><div id="directorSaveState" class="director-status" role="status">Saved on this device</div></div>',
      '<div class="director-grid"><div><div class="director-field"><label for="directorProjectName">PROJECT NAME</label><input id="directorProjectName" maxlength="80"></div><div class="director-field"><label for="directorBrief">PROJECT IDEA / BRIEF</label><textarea id="directorBrief" maxlength="1200" rows="4" placeholder="A young chef tries to save her family restaurant before sunrise…"></textarea></div><div class="director-field"><label for="directorStyle">VISUAL DIRECTION</label><input id="directorStyle" maxlength="180" value="cinematic composition, natural light, expressive close-ups, consistent visual continuity"></div></div>',
      '<div><div class="director-field"><label for="directorWorkflowType">WORKFLOW</label><select id="directorWorkflowType"><option value="drama">Short drama</option><option value="music">Music video</option><option value="product">Product advertisement</option><option value="social">Social short</option></select></div><div class="director-field"><label for="directorRatio">ASPECT RATIO</label><select id="directorRatio"><option value="9:16">Portrait · 9:16</option><option value="16:9">Landscape · 16:9</option><option value="1:1">Square · 1:1</option></select></div><div class="director-field"><label for="directorDuration">TARGET LENGTH</label><select id="directorDuration"><option value="15">15 seconds</option><option value="30" selected>30 seconds</option><option value="45">45 seconds</option><option value="60">60 seconds</option></select></div></div></div>',
      '<div class="director-actions"><button id="directorGeneratePlan" class="director-btn primary" type="button">Create shot plan</button><button id="directorExportPlan" class="director-btn" type="button">Export shot plan JSON</button><button id="directorClearPlan" class="director-btn" type="button">Clear plan</button></div>',
      '<div id="directorContinuityPanel" class="director-library"><h3>Character &amp; visual continuity bible</h3><p class="director-shot-meta">Describe recurring characters, locations, props, and visual rules. These notes are applied to every planned shot prompt; they do not generate reference images.</p><div class="director-grid"><div class="director-field"><label for="directorCharacters">CHARACTERS</label><textarea id="directorCharacters" maxlength="800" rows="3" placeholder="Mara: short dark hair, amber jacket, silver pendant…"></textarea></div><div class="director-field"><label for="directorLocations">LOCATIONS</label><textarea id="directorLocations" maxlength="800" rows="3" placeholder="Family restaurant: green tile, warm tungsten practicals…"></textarea></div><div class="director-field"><label for="directorProps">IMPORTANT PROPS</label><textarea id="directorProps" maxlength="800" rows="3" placeholder="Brass key, chipped blue mug, handwritten receipt…"></textarea></div><div class="director-field"><label for="directorContinuity">CONTINUITY RULES</label><textarea id="directorContinuity" maxlength="800" rows="3" placeholder="Keep wardrobe, time of day, screen direction, and prop placement consistent…"></textarea></div></div><div class="director-actions"><button id="directorApplyContinuity" class="director-btn" type="button">Apply continuity to all shots</button></div></div><div id="directorShots" class="director-shots" aria-live="polite"></div><div class="director-library"><h3>Prompt library</h3><p class="director-shot-meta">Save and reuse prompts on this device. No API keys or authentication tokens are stored here.</p>',
      '<div class="director-actions"><input id="directorPromptName" maxlength="80" aria-label="Name for a saved prompt" placeholder="Prompt name, e.g. dramatic close-up"><button id="directorSaveCurrentPrompt" class="director-btn" type="button">Save current generator prompt</button></div><div id="directorLibraryList" class="director-library-list"></div></div><p id="directorStatus" class="director-status" role="status" aria-live="polite"></p>'
    ].join('');
    host.append(section);
    const restored = loadJson(KEY, {});
    if (restored && restored.version === 1) {
      if (Object.hasOwn(presets, restored.workflow)) state.workflow = restored.workflow;
      if (Array.isArray(restored.shots)) state.shots = restored.shots.filter(s => s && typeof s.id === 'string' && typeof s.prompt === 'string').slice(0, 40);
    }
    const savedPrompts = loadJson(PROMPT_KEY, []);
    state.prompts = (Array.isArray(savedPrompts) ? savedPrompts : []).filter(p => p && typeof p.id === 'string' && typeof p.prompt === 'string').slice(0, 100);
    $('directorWorkflowType').value = state.workflow;
    $('directorProjectName').value = clampText(restored.projectName || $('projectName')?.value, 80);
    $('directorBrief').value = clampText(restored.brief, 1200);
    if (restored.style) $('directorStyle').value = clampText(restored.style, 180);
    if (restored.ratio) $('directorRatio').value = restored.ratio;
    if (restored.duration) $('directorDuration').value = String(restored.duration);
    for (const [key, id] of continuityFields) $(id).value = clampText(restored[key], 800);
    renderShots(); renderLibrary();
    $('directorWorkflowType').addEventListener('change', () => { state.workflow = $('directorWorkflowType').value; persist(); });
    ['directorProjectName', 'directorBrief', 'directorStyle', 'directorRatio', 'directorDuration', 'directorCharacters', 'directorLocations', 'directorProps', 'directorContinuity'].forEach(id => {
      $(id).addEventListener('input', persist); $(id).addEventListener('change', persist);
    });
    $('directorGeneratePlan').addEventListener('click', makeShotList);
    $('directorApplyContinuity').addEventListener('click', () => applyContinuity(true));
    $('directorExportPlan').addEventListener('click', downloadShotPlan);
    $('directorClearPlan').addEventListener('click', () => { state.shots = []; renderShots(); persist(); setStatus('Shot plan cleared. Your prompt library is unchanged.'); });
    $('directorShots').addEventListener('input', (event) => {
      const target = event.target.closest('[data-action="edit-shot"]'); if (!target) return;
      const shot = state.shots.find(s => s.id === target.dataset.id);
      if (shot) {
        shot.prompt = clampText(target.value, maxPromptLength);
        shot.basePrompt = withoutContinuity(shot.prompt);
        persist();
      }
    });
    $('directorShots').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]'); if (!button) return;
      const shot = state.shots.find(s => s.id === button.dataset.id);
      switch (button.dataset.action) {
        case 'use-shot': if (shot) usePrompt(shot.prompt); break;
        case 'save-shot':
          if (shot) { state.prompts.unshift({ id: uid(), name: clampText(shot.title, 80) || 'Saved shot prompt', prompt: shot.prompt }); state.prompts = state.prompts.slice(0, 100); renderLibrary(); persist(); setStatus('Shot prompt saved to your local prompt library.'); }
          break;
        case 'remove-shot':
          state.shots = state.shots.filter(s => s.id !== button.dataset.id); renderShots(); persist(); setStatus('Shot removed from the plan.'); break;
      }
    });
    $('directorSaveCurrentPrompt').addEventListener('click', () => {
      const prompt = clampText($('prompt')?.value, 2000);
      if (!prompt) { setStatus('Enter a prompt in the existing video generator first.'); return; }
      const name = clampText($('directorPromptName').value, 80) || 'Saved video prompt';
      state.prompts.unshift({ id: uid(), name, prompt }); state.prompts = state.prompts.slice(0, 100);
      $('directorPromptName').value = ''; renderLibrary(); persist(); setStatus('Current video prompt saved to your local prompt library.');
    });
    $('directorLibraryList').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]'); if (!button) return;
      const item = state.prompts.find(p => p.id === button.dataset.id);
      if (button.dataset.action === 'use-library' && item) usePrompt(item.prompt);
      if (button.dataset.action === 'delete-library') { state.prompts = state.prompts.filter(p => p.id !== button.dataset.id); renderLibrary(); persist(); setStatus('Prompt removed from your local library.'); }
    });
    persist();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectPanel, { once: true });
  else injectPanel();
})();
