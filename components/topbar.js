/* ==========================================================================
   COMPONENT TOPBAR: Thanh header, chuyển vai trò & menu tài khoản dùng chung
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.components = CRM.components || {};

  CRM.components.topbar = `<div class="top">
  <button class="tg" id="tg" aria-label="Thu gọn / mở rộng menu" aria-expanded="true">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16"/>
    </svg>
  </button>
  <div class="crumb" id="crumb"></div>
  <div class="sp"></div>

  <div class="role">
    Xem với vai trò
    <div class="seg" role="group" aria-label="Vai trò">
      <button id="rC" class="on">CSKH</button>
      <button id="rQ">Quản lý</button>
      <button id="rG">GV</button>
      <button id="rA">Admin</button>
    </div>
  </div>

  <div class="user-menu" id="userMenu">
    <button type="button" class="user-btn" id="uMenuBtn" aria-haspopup="menu" aria-expanded="false" aria-label="Tài khoản">
      <div class="u-info">
        <b id="uName"></b><br>
        <span id="uRole" style="color:var(--mute)"></span>
      </div>
      <div class="av" id="uAv"></div>
      <svg class="u-chev" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 9 6 6 6-6"/>
      </svg>
    </button>

    <div class="u-drop" id="uDrop" role="menu" hidden>
      <div class="u-drop-head">
        <div class="av" id="umAv"></div>
        <div class="u-drop-meta">
          <b id="umName"></b>
          <span id="umRole"></span>
          <small id="umId">Đang đăng nhập</small>
        </div>
      </div>
      <button type="button" class="u-drop-item" id="uProfile" role="menuitem">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4"/>
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>
        </svg>
        <span>Thông tin cá nhân</span>
      </button>
      <button type="button" class="u-drop-item" id="uChangePw" role="menuitem">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2"/>
          <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
          <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/>
        </svg>
        <span>Đổi mật khẩu</span>
      </button>
      <div class="u-drop-sep" role="separator"></div>
      <button type="button" class="u-drop-item logout" id="uLogout" role="menuitem">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/>
          <path d="M10 16l-4-4 4-4"/>
          <path d="M6 12h10"/>
        </svg>
        <span>Đăng xuất</span>
      </button>
    </div>
  </div>
</div>`;
})();
