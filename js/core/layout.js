/* ==========================================================================
   CORE LAYOUT: Gắn component sidebar & topbar đồng bộ vào trang hiện tại
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});

  function mountShell() {
    const sideMount = document.getElementById('sidebarMount');
    const topMount = document.getElementById('topbarMount');
    const comps = CRM.components || {};

    if (sideMount && comps.sidebar) sideMount.outerHTML = comps.sidebar;
    if (topMount && comps.topbar) topMount.outerHTML = comps.topbar;
  }

  CRM.layout = { mountShell };
})();
