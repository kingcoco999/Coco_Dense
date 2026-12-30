window.createBackupRestore = function createBackupRestore({notify, setupRecovery}) {
  const get = id => document.getElementById(id);
  const dialog = get("importDialog"), receipt = get("restoreReceipt");
  const password = get("importPassword"), key = get("importKey");
  const submit = get("selectImport"), cancel = get("cancelImport");
  const name = get("importFileName"), hint = get("importHint"), error = get("importError");
  const comparison = get("importComparison"), table = comparison.querySelector("tbody");
  let choice, reviewed = false, choosing = false, sequence = 0;
  const open = el => el.showModal ? el.showModal() : el.setAttribute("open", "");
  function hide(el) {
    if (el.open) el.close ? el.close() : el.removeAttribute("open");
  }
  function clearReceipt() {
    hide(receipt);
    get("receiptPath").textContent = get("receiptMessage").textContent = "";
  }
  function reset() {
    sequence++;
    if (choice) window.vault.cancelImport?.(choice.id);
    choice = null;
    reviewed = choosing = false;
    password.value = key.value = name.textContent = error.textContent = hint.textContent = "";
    table.replaceChildren();
    cancel.disabled = submit.disabled = false;
    error.classList.add("hidden");
    comparison.classList.add("hidden");
    get("importCredentials").classList.remove("hidden");
    hide(dialog);
    clearReceipt();
  }
  async function choose() {
    if (choosing || dialog.open) return;
    const token = ++sequence;
    choosing = true;
    try {
      const file = await window.vault.chooseImport();
      if (sequence !== token || file?.canceled) return;
      if (!file?.ok) return notify(file?.error || "无法读取备份");
      choice = file;
      get("importTitle").textContent = "验证加密备份";
      name.textContent = file.fileName;
      hint.textContent = "请使用这份备份的凭据。预览不会修改本机数据。";
      submit.textContent = "验证并预览";
      open(dialog);
      password.focus();
    } catch {
      if (token === sequence) notify("无法打开备份，请重试");
    } finally {
      if (token === sequence) choosing = false;
    }
  }
  function compare({backup, local, addsKey}) {
    reviewed = true;
    get("importTitle").textContent = "核对备份内容";
    get("importCredentials").classList.add("hidden");
    hint.textContent = (choice.exists
      ? "将先备份本机文件，再替换整个保险箱。安全问题会重置，原有云同步会暂停。"
      : "将以此备份创建本机保险箱。原备份文件不会改变。") +
      (addsKey ? "导入后需同时使用你填写的数据钥匙解锁。" : "");
    for (const [key, label] of [["active","记录"],["deleted","回收站"],["folders","分组"],["updatedAt","更新时间"]]) {
      const row = table.insertRow();
      row.insertCell().textContent = label;
      for (const source of [local,backup]) {
        const value = source?.[key];
        row.insertCell().textContent = value == null ? "—" : key === "updatedAt"
          ? new Date(value).toLocaleString("zh-CN",{dateStyle:"short",timeStyle:"short",hour12:false}) : String(value);
      }
    }
    comparison.classList.remove("hidden");
    submit.textContent = choice.exists ? "备份并替换本机" : "导入到本机";
    cancel.focus();
  }
  cancel.onclick = reset;
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    if (!cancel.disabled) reset();
  });
  get("importForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (!choice || submit.disabled || !password.value) return;
    const token = sequence;
    submit.disabled = true;
    cancel.disabled = reviewed;
    error.classList.add("hidden");
    try {
      const action = reviewed ? window.vault.commitImport : window.vault.previewImport;
      const result = await action(choice.id, password.value, key.value.trim());
      if (sequence !== token || !dialog.open) return;
      if (!result?.ok) {
        if (reviewed || result?.expired) {
          reset();
          return notify(result?.error || "导入已取消，请重新选择备份");
        }
        throw new Error(result?.error || "无法验证备份");
      }
      if (!reviewed) return compare(result);
      choice = null;
      reset();
      await window.vault.showVault();
    } catch (e) {
      if (token !== sequence || !dialog.open) return;
      error.textContent = e.message || "导入失败";
      error.classList.remove("hidden");
      password.focus();
    } finally {
      if (sequence === token) submit.disabled = cancel.disabled = false;
    }
  });
  get("closeReceipt").onclick = clearReceipt;
  receipt.addEventListener("cancel", clearReceipt);
  get("setupRecovery").onclick = () => { clearReceipt(); setupRecovery(); };
  return {
    choose, reset,
    get busy() { return choosing || dialog.open || receipt.open; },
    complete({backupPath, syncPaused}, changedPassword = false) {
      get("receiptTitle").textContent = changedPassword ? "主密码已修改" : "已恢复保险箱";
      get("receiptMessage").textContent = (changedPassword ? "下次请使用新主密码。" : "请使用备份的凭据解锁。") +
        "请重新设置安全问题。" + (syncPaused ? "云同步已暂停，请在云同步设置中核对账号与远端路径。" : "");
      get("receiptPath").textContent = backupPath ? "原文件已备份到 " + backupPath : "";
      if (!receipt.open) open(receipt);
    }
  };
};
