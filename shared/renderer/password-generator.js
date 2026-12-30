// Keep a candidate separate from the form until the user adopts it.
window.createPasswordGenerator = function createPasswordGenerator({length, adopt, copy, confirmCopy}) {
  const get = id => document.getElementById(id);
  const dialog = get("generatorDialog"), candidate = get("passwordCandidate");
  const toggle = get("showCandidate"), copyButton = get("copyCandidate"), use = get("useCandidate");
  const slider = get("lengthSlider"), numeric = get("lengthNumber"), avoid = get("avoidAmbiguous");
  const checks = [...dialog.querySelectorAll("[data-category]")];
  const groups = {
    upper:"ABCDEFGHIJKLMNOPQRSTUVWXYZ", lower:"abcdefghijklmnopqrstuvwxyz",
    digits:"0123456789", symbols:"!@#$%^&*_-+=",
  };
  let pin = false, passwordLength, pinLength;
  let armedUntil = 0, timer, revision = 0;

  function resetCopy() {
    clearTimeout(timer);
    armedUntil = 0;
    ++revision;
    copyButton.textContent = "复制";
    copyButton.classList.remove("armed","copied");
    copyButton.disabled = !candidate.value;
    get("candidateFeedback").textContent = "";
  }

  function mask(visible = false) {
    candidate.type = visible ? "text" : "password";
    toggle.textContent = visible ? "隐藏" : "显示";
    toggle.setAttribute("aria-pressed", String(visible));
    if (!visible) resetCopy();
  }

  function randomIndex(size) {
    const value = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / size) * size;
    do { crypto.getRandomValues(value); } while (value[0] >= limit);
    return value[0] % size;
  }

  function regenerate() {
    const selected = pin ? [groups.digits] : checks.filter(check => check.checked)
      .map(check => groups[check.dataset.category])
      .map(group => avoid.checked ? group.replace(/[0Oo1Il]/g,"") : group);
    const count = numeric.valueAsNumber;
    const error = !selected.length ? "请至少选择一类字符" :
      !Number.isInteger(count) || count < Number(numeric.min) || count > Number(numeric.max)
        ? "请输入 " + numeric.min + " 到 " + numeric.max + " 之间的整数" : "";
    get("candidateError").textContent = error;
    get("candidateError").classList.toggle("hidden",!error);
    candidate.value = "";
    use.disabled = toggle.disabled = Boolean(error);
    if (!error) {
      const alphabet = selected.join("");
      const draw = chars => chars[randomIndex(chars.length)];
      // Include all requested character types, in a different order each time.
      const chars = selected.map(draw);
      while (chars.length < count) chars.push(draw(alphabet));
      for (let i = chars.length-1; i > 0; --i) {
        const j = randomIndex(i+1);
        [chars[i],chars[j]] = [chars[j],chars[i]];
      }
      candidate.value = chars.join("");
      if (pin) pinLength = count;
      else passwordLength = count;
      slider.value = String(count);
    }
    mask();
  }

  function mode(usePin) {
    pin = usePin;
    get("randomPin").setAttribute("aria-pressed",String(pin));
    get("randomPassword").setAttribute("aria-pressed",String(!pin));
    get("generatorClasses").classList.toggle("hidden",pin);
    numeric.min = slider.min = pin ? "4" : "8";
    numeric.max = slider.max = pin ? "12" : "64";
    numeric.value = String(pin ? pinLength : passwordLength);
    regenerate();
  }

  function close() {
    candidate.value = "";
    mask();
    if (dialog.open) dialog.close ? dialog.close() : dialog.removeAttribute("open");
  }

  get("randomPassword").onclick = () => { if (pin) mode(false); };
  get("randomPin").onclick = () => { if (!pin) mode(true); };
  for (const check of [...checks,avoid]) check.onchange = regenerate;
  slider.oninput = () => { numeric.value = slider.value; regenerate(); };
  numeric.oninput = regenerate;
  toggle.onclick = () => mask(candidate.type === "password");
  dialog.addEventListener("cancel", close);
  get("regenerateCandidate").onclick = regenerate;
  get("cancelCandidate").onclick = close;
  use.onclick = () => {
    if (!dialog.open || !candidate.value) return;
    const chosen = candidate.value;
    close();
    adopt(chosen);
  };
  copyButton.onclick = async () => {
    if (!dialog.open || !candidate.value || copyButton.disabled) return;
    if (confirmCopy() && Date.now() >= armedUntil) {
      resetCopy();
      armedUntil = Date.now()+3000;
      copyButton.textContent = "确认";
      copyButton.classList.add("armed");
      get("candidateFeedback").textContent = "请在三秒内再次点击以复制候选密码";
      timer = setTimeout(resetCopy,3000);
      return;
    }
    resetCopy();
    const current = revision;
    copyButton.disabled = true;
    const ok = await copy(candidate.value);
    if (current !== revision || !dialog.open) return;
    copyButton.disabled = false;
    copyButton.classList.toggle("copied",ok);
    copyButton.textContent = ok ? "已复制" : "重试";
    get("candidateFeedback").textContent = ok ? "候选密码已复制，尚未替换草稿" : "复制失败";
    timer = setTimeout(resetCopy,2000);
  };

  return {
    open() {
      if (dialog.open) return;
      passwordLength = Math.min(64,Math.max(8,Math.round(length()) || 18));
      pinLength = 6;
      for (const check of [...checks,avoid]) check.checked = true;
      mode(false);
      dialog.showModal ? dialog.showModal() : dialog.setAttribute("open","");
      get("regenerateCandidate").focus();
    },
    close,
    mask,
  };
};
