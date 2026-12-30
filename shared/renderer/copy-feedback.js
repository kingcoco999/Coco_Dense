// Visual feedback is keyed to one copy. A timer can only update the label.
// Only the main process may clear a clipboard it still owns.
window.createCopyFeedback = function createCopyFeedback({beforeClear, report}) {
  const status = document.getElementById("copyFeedback");
  const announcement = document.getElementById("copyAnnouncement");
  const buttons = [...document.querySelectorAll("[data-copy-field]")];
  const drafts = [...document.querySelectorAll("[data-draft-copy]")];
  const initial = new Map([...buttons,...drafts].map(b => [b, b.querySelector("span").textContent]));
  const quickInfo = document.getElementById("quickCopyInfo");
  const clearButton = document.getElementById("clearClipboardNow");
  let request, pulse, countdown, hide, quickButton;
  // This token outlives the detail view. After pasting in another window,
  // the user can still clear the same copy without reselecting an account.
  let latestCopy;
  function track(id) {
    latestCopy = id;
    clearButton.classList.toggle("hidden", !id || !window.vault?.clearCopiedText);
    clearButton.disabled = false;
  }
  clearButton.onclick = async () => {
    const id = latestCopy;
    if (!id || clearButton.disabled) return;
    beforeClear();
    clearButton.disabled = true;
    let cleared;
    try { cleared = await window.vault.clearCopiedText(id); } catch {}
    if (id !== latestCopy) return;
    if (typeof cleared !== "boolean") {
      clearButton.disabled = false;
      report("暂时无法访问剪贴板，请重试");
      return;
    }
    track();
    if (request === id) reset();
    report(cleared ? "剪贴板已清空" : "剪贴板内容已变化，已保留新内容");
  };

  function clearQuick() {
    if (quickButton) {
      const label = quickButton.dataset.quickCopy === "account" ? "账号" : "密码";
      quickButton.classList.remove("armed","copied");
      quickButton.querySelector("span").textContent = quickButton.closest(".row-copies") ? label : "复制" + label;
      quickButton.querySelector("use").setAttribute("href",label === "账号" ? "#i-account" : "#i-key");
      quickButton.title = "复制" + label;
      quickButton.removeAttribute("aria-description");
      quickButton = null;
    }
    quickInfo.textContent = "";
    quickInfo.classList.add("hidden");
  }
  function quickState(button, copied) {
    quickButton = button;
    const label = button.dataset.quickCopy === "account" ? "账号" : "密码";
    const note = copied ? "已复制" + label : "再按一次复制" + label;
    button.title = note;
    button.setAttribute("aria-description", note);
    button.classList.add(copied ? "copied" : "armed");
    button.querySelector("span").textContent = copied ? "已复制" : "确认";
    if (copied) button.querySelector("use").setAttribute("href","#i-check");
    quickInfo.textContent = note;
    quickInfo.classList.remove("hidden");
  }

  function restore(button) {
    button.classList.remove("armed", "copied");
    button.querySelector("span").textContent = initial.get(button);
    button.querySelector("use")?.setAttribute("href","#i-copy");
    button.removeAttribute("aria-description");
  }
  function reset() {
    clearTimeout(hide);
    clearTimeout(pulse);
    clearInterval(countdown);
    request = null;
    clearQuick();
    for (const button of initial.keys()) {
      if (button.matches(".armed,.copied")) restore(button);
    }
    announcement.textContent = status.textContent = "";
    status.classList.add("hidden");
  }
  function note(text) {
    status.textContent = text;
    status.classList.remove("hidden");
  }
  function briefly(text) {
    clearInterval(countdown);
    clearTimeout(hide);
    announcement.textContent = text;
    note(text);
    hide = setTimeout(reset,2200);
  }
  window.vault?.onClipboardStatus?.(({id,cleared}) => {
    if (id === latestCopy) track();
    if (!request || request !== id) return;
    if (cleared) briefly("剪贴板已清空");
    else reset();
  });

  return {
    buttons, drafts, reset, track,
    get quickActive() { return Boolean(quickButton); },
    identify(entry) {
      for (const button of buttons) {
        const who = entry?.alias || entry?.site;
        const label = initial.get(button);
        button.setAttribute("aria-label",who ? "复制「" + who + "」的" + label.slice(2) : label);
        button.disabled = !entry?.[button.dataset.copyField];
      }
    },
    arm(button) {
      reset();
      if (button.dataset.quickCopy) {
        quickState(button,false);
        return clearQuick;
      }
      button.classList.add("armed");
      button.querySelector("span").textContent = button.dataset.draftCopy ? "确认" : "确认复制";
      button.setAttribute("aria-description", "请在三秒内再按一次以确认复制");
      announcement.textContent = "请在三秒内再按一次以确认复制";
      return () => { announcement.textContent = ""; restore(button); };
    },
    begin() {
      reset();
      request = crypto.randomUUID();
      return request;
    },
    finish(id, button, seconds) {
      if (id !== request) return;
      if (button.dataset.quickCopy) {
        quickState(button,true);
        hide = setTimeout(reset,2000);
        return;
      }
      if (button.dataset.draftCopy) {
        button.classList.add("copied");
        button.querySelector("span").textContent = "已复制";
        announcement.textContent = "已" + button.title;
        hide = setTimeout(reset,2000);
        return;
      }
      button.classList.add("copied");
      button.querySelector("span").textContent = "已复制";
      announcement.textContent = "已复制" + initial.get(button).slice(2);
      button.querySelector("use").setAttribute("href","#i-check");
      pulse = setTimeout(() => restore(button),1800);
      if (seconds === 0) {
        briefly("已复制，未启用定时清理");
        return;
      }
      const expires = Date.now() + (seconds > 0 && seconds <= 86400 ? seconds : 30) * 1000;
      function update() {
        const remaining = Math.ceil((expires-Date.now())/1000);
        if (remaining > 0) note("已复制" + initial.get(button).slice(2) + " · " + remaining + " 秒后清空剪贴板");
        else {
          clearInterval(countdown);
          status.classList.add("hidden");
          hide = setTimeout(reset,3000);
        }
      }
      update();
      countdown = setInterval(update,1000);
    },
  };
};
