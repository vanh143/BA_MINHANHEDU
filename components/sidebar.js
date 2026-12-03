/* ==========================================================================
   COMPONENT SIDEBAR: Thanh điều hướng bên trái dùng chung cho toàn bộ các trang
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.components = CRM.components || {};

  CRM.components.sidebar = `<aside class="side" id="side">
  <div class="logo">
    <div class="mk">MA</div>
    <b class="tx">Trung tâm Ngữ văn<br>Minh Anh</b>
  </div>

  <div class="menu">
    <div data-module="overview" title="Tổng quan" tabindex="0" role="button">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="7" height="9" rx="1.5"/>
        <rect x="14" y="3" width="7" height="5" rx="1.5"/>
        <rect x="14" y="12" width="7" height="9" rx="1.5"/>
        <rect x="3" y="16" width="7" height="5" rx="1.5"/>
      </svg>
      <span class="tx">Tổng quan</span>
    </div>

    <div data-module="customers" title="Quản lý khách hàng" tabindex="0" role="button">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="8" r="3.5"/>
        <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/>
        <path d="M16 4.5a3.5 3.5 0 0 1 0 7"/>
        <path d="M18.5 14.3c1.8.8 3 2.7 3 5.7"/>
      </svg>
      <span class="tx">Quản lý khách hàng</span>
    </div>

    <div data-module="consult" title="Lịch sử tư vấn" tabindex="0" role="button">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12Z"/>
        <path d="M8.5 10.5h7M8.5 13.5h4.5"/>
      </svg>
      <span class="tx">Lịch sử tư vấn</span>
    </div>

    <div data-module="test" title="Kiểm tra đầu vào" tabindex="0" role="button">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="3.5" width="14" height="17.5" rx="2"/>
        <path d="M9 3.5h6v3H9z"/>
        <path d="m9 13.5 2 2 4-4"/>
      </svg>
      <span class="tx">Kiểm tra đầu vào</span>
    </div>

    <div data-module="students" title="Quản lý học sinh" tabindex="0" role="button">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 20h18"/>
        <path d="M5 16l4.5-5 3.5 3.5L20 7"/>
        <path d="M15 7h5v5"/>
      </svg>
      <span class="tx">Quản lý học sinh</span>
    </div>

    <div data-module="accounts" title="Quản lý tài khoản" tabindex="0" role="button">
      <span class="ic">▣</span>
      <span class="tx">Quản lý tài khoản</span>
    </div>

    <div data-module="config" title="Cấu hình &amp; phân quyền" tabindex="0" role="button">
      <span class="ic">⚙</span>
      <span class="tx">Cấu hình &amp; phân quyền</span>
    </div>

    <div data-module="public" title="Đăng ký online (demo)" tabindex="0" role="button">
      <span class="ic">↗</span>
      <span class="tx">Đăng ký online (demo)</span>
    </div>
  </div>
</aside>`;
})();
