/* رفيقي — supabase.js | مزامنة اختيارية مع Supabase
 * بدون إعداد: لا يفعل شيئاً، والتطبيق يعمل بالكامل من localStorage.
 * مع الإعداد: يزامن المهام إلى جدول tasks في Supabase (بأفضل جهد،
 * وأي فشل يُتجاهل بهدوء ويبقى localStorage هو مصدر الحقيقة).
 *
 * الإعداد (اختياري، على جهازك فقط — لا ترفعه إلى GitHub):
 * أنشئ ملف public/config.js فيه سطر واحد:
 *   window.RAFIQI_SUPABASE = { url: "https://xxxx.supabase.co", anonKey: "eyJ..." };
 * وملف public/config.js مستثنى في .gitignore.
 * أو اضبط window.RAFIQI_SUPABASE من وحدة تحكم المتصفح.
 */
(function () {
  "use strict";
  var cfg = (typeof window !== "undefined" && window.RAFIQI_SUPABASE) || null;
  var configured = Boolean(cfg && cfg.url && cfg.anonKey);

  /* v8 — مفتاح العزل: كل صف يُزامَن بمفتاح جهاز صاحبه (owner_key في هجرة 0005) */
  function ownerKey(){
    try{ if(window.RafiqiStore && window.RafiqiStore.deviceKey) return window.RafiqiStore.deviceKey(); }catch(e){}
    return "legacy";
  }

  function headers() {
    return {
      "Content-Type": "application/json",
      apikey: cfg.anonKey,
      Authorization: "Bearer " + cfg.anonKey,
    };
  }

  // حفظ مهمة واحدة في Supabase (بأفضل جهد). يرجع true/false ولا يرمي خطأ أبداً.
  async function syncTask(task) {
    if (!configured) return false;
    try {
      var res = await fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/tasks", {
        method: "POST",
        headers: Object.assign(headers(), { Prefer: "resolution=merge-duplicates" }),
        body: JSON.stringify({
          title: task.title,
          age_band: task.band || "adult",
          priority: task.priority || "medium",
          due_at: task.due || null,
          estimated_minutes: task.estMin || null,
          state: task.state || "not_started",
          is_example: Boolean(task.example),
          owner_key: ownerKey(),
        }),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  // مزامنة كل المهام الحالية (تُستدعى بعد حفظ مهمة جديدة، إن وُجد إعداد).
  function syncAll() {
    if (!configured || !window.RafiqiStore) return Promise.resolve(false);
    var tasks = (window.RafiqiStore.state() || {}).tasks || [];
    return Promise.all(tasks.map(syncTask)).then(function (results) {
      return results.some(Boolean);
    }).catch(function () { return false; });
  }

  // إدخال صفوف في أي جدول (بأفضل جهد). يرجع true/false ولا يرمي خطأ أبداً.
  async function insertRows(table, rows) {
    if (!configured || !rows || !rows.length) return false;
    try {
      var res = await fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/" + table, {
        method: "POST",
        headers: Object.assign(headers(), { Prefer: "resolution=merge-duplicates" }),
        body: JSON.stringify(rows),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  // v6 — مزامنة قاعدة البيانات المركزية (registry.js) مع Supabase:
  // المستخدمون إلى registry_users، الأحداث غير المُزامَنة إلى registry_events،
  // والتقدم اليومي إلى registry_daily. تُستدعى بعد كل حدث (بصمت، وبأفضل جهد).
  // تُمنع المزامنة المتزامنة المتكررة بعلامة بسيطة.
  var _syncing = false;
  async function syncRegistry() {
    if (!configured || _syncing || !window.RafiqiRegistry) return false;
    _syncing = true;
    try {
      var reg = window.RafiqiRegistry;
      var me = reg.currentUser();
      await insertRows("registry_users", [{
        id: me.id, name: me.name, age_band: me.band,
        created_at: me.createdAt, last_login: me.lastLogin,
        owner_key: ownerKey(),
      }]);
      var pending = reg.pendingEvents();
      if (pending.length) {
        var ok = await insertRows("registry_events", pending.map(function (e) {
          return { id: e.id, user_id: e.userId, category: e.category, action: e.action, detail: e.detail || "", created_at: e.at, owner_key: ownerKey() };
        }));
        if (ok) reg.markSynced(pending.map(function (e) { return e.id; }));
      }
      var daily = reg.getDaily({ userId: me.id });
      if (daily.length) {
        await insertRows("registry_daily", daily.map(function (r) {
          return { user_id: r.userId, date: r.date, events_count: r.eventsCount, tasks_done: r.tasksDone, focus_minutes: r.focusMinutes, usage_minutes: r.usageMinutes, owner_key: ownerKey() };
        }));
      }
      return true;
    } catch (e) {
      return false;
    } finally {
      _syncing = false;
    }
  }

  window.RafiqiSupabase = {
    configured: configured,
    syncTask: syncTask,
    syncAll: syncAll,
    insertRows: insertRows,
    syncRegistry: syncRegistry,
  };
})();
