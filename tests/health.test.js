const test = require("node:test");
const assert = require("node:assert/strict");
const {inspect,stamp} = require("../shared/renderer/vault-health");

test("health counts exact reuse, unicode code points, 365 days and estimated legacy dates", () => {
  const now = Date.parse("2026-06-01T00:00:00Z");
  const old = "2025-06-01T00:00:00Z";
  const p = "  secret-value  ";
  const report = inspect([
    {id:1,password:p,passwordChangedAt:old},
    {id:2,password:"🔑".repeat(12),updatedAt:old},
    {id:3,password:p.trim(),passwordChangedAt:"2025-06-01T00:00:00.001Z",updatedAt:old},
    {id:4,password:"🌧".repeat(10)+"x"},
    {id:5,password:"🌧".repeat(11)+"x"},
    {id:6,password:p,deletedAt:old},
    {id:7,password:""},
    {id:8,password:p,updatedAt:"invalid",createdAt:old},
    {id:9,password:p,passwordChangedAt:old,passwordChangedAtEstimated:true}
  ], now);
  assert.deepEqual(report,{checked:7,weak:[2,4],reused:[1,8,9],reuseGroups:[[1,8,9]],old:[1,2,8,9],estimated:3});
  assert(!JSON.stringify(report).includes(p));
});

test("reuse groups contain ids only, biggest first, without trimmed matches or deleted rows", () => {
  const values=["sample one","sample two","sample one","sample two","sample two","sample two ","sample one"];
  const report=inspect(values.map((password,id)=>({id,password,deletedAt:id===6?"2026-01-01":""})));
  assert.deepEqual(report.reuseGroups,[[1,3,4],[0,2]]);
  assert.equal(report.reused.length,5);
  assert(!JSON.stringify(report).includes("sample"));
});

test("only a changed password resets its age, legacy edits preserve the estimate", () => {
  const old = {password:"example",updatedAt:"2020-01-01"};
  const e = {...old,updatedAt:"2026-01-01"};
  stamp(e,old,e.updatedAt);
  assert.equal(e.passwordChangedAt,old.updatedAt);
  assert.equal(e.passwordChangedAtEstimated,true);
  const changed = {...e,password:" example "};
  stamp(changed,e,"2026-01-02");
  assert.equal(changed.passwordChangedAt,"2026-01-02");
  assert(!Object.hasOwn(changed,"passwordChangedAtEstimated"));
  const cleared = {...changed,password:""};
  stamp(cleared,changed,"2026-01-03");
  assert(!Object.hasOwn(cleared,"passwordChangedAt"));
});
