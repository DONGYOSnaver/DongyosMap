/* =====================================
   DỘNGYỘS LOGIN SYSTEM
   ===================================== */

   (function () {

    // 테스트 계정
    var VALID_ACCOUNTS = [
      {
        email: "hello@dongyos.com",
        pw: "hello@1234"
      },
      {
        email: "dongyo@dongyos.com",
        pw: "hello@1234"
      }
    ];
  
    var LOGIN_HTML_PATH = "login/login.html";
    var AUTH_KEY = "dongyos_user";
  
    var overlay, modal, form, emailEl, pwEl, rememberEl, errEl;
  
    var lastFocus = null;
    var closeTimer = null;
    var ready = false;
  
  
    /* 로그인 상태 */
  
    function getUser() {
  
      try {
        return localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
      } catch (e) {
        return null;
      }
  
    }
  
    function setUser(email, remember) {
  
      try {
        clearUser();
        if (remember) {
          localStorage.setItem(AUTH_KEY, email);
        } else {
          sessionStorage.setItem(AUTH_KEY, email);
        }
      } catch (e) {}
  
    }
  
    function clearUser() {
  
      try {
        localStorage.removeItem(AUTH_KEY);
        sessionStorage.removeItem(AUTH_KEY);
      } catch (e) {}
  
    }
  
  
    /* 로그인 메뉴 업데이트 */
  
    function renderAuthLink() {
  
      var user = getUser();
  
      var link = document.getElementById("authLink");
  
      if (link) {
        link.textContent = user ? "로그아웃" : "로그인";
      }
  
      document.body.classList.toggle("logged-in", !!user);
  
      document.dispatchEvent(
        new CustomEvent("authchange", {
          detail: {
            user: user
          }
        })
      );
  
    }
  
  
    /* 로그아웃 */
  
    function logout() {
  
      clearUser();
      renderAuthLink();
  
    }
  
  
    /* 로그인 창 열기 */
  
    function openLogin() {
  
      if (!ready) return;
  
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
  
      lastFocus = document.activeElement;
  
      modal.classList.remove("done");
      errEl.textContent = "";
  
      overlay.classList.add("open");
  
      setTimeout(function () {
        emailEl.focus();
      }, 100);
  
    }
  
  
    /* 로그인 창 닫기 */
  
    function closeLogin() {
  
      if (!ready) return;
  
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
  
      overlay.classList.remove("open");
  
      if (lastFocus) {
        lastFocus.focus();
      }
  
    }
  
  
    /* 초기화 */
  
    function init() {
  
      overlay = document.getElementById("loginOverlay");
      modal = document.getElementById("loginModal");
      form = document.getElementById("loginForm");
  
      emailEl = document.getElementById("loginEmail");
      pwEl = document.getElementById("loginPw");
      rememberEl = document.getElementById("loginRemember");
      errEl = document.getElementById("loginError");
  
      if (
        !overlay ||
        !modal ||
        !form ||
        !emailEl ||
        !pwEl ||
        !errEl
      ) {
        console.error("로그인 HTML 요소를 찾을 수 없습니다.");
        return;
      }
  
      ready = true;
  
      document.getElementById("loginClose")
        .addEventListener("click", closeLogin);
  
  
      // 바깥 클릭으로 닫기
      overlay.addEventListener("click", function (e) {
  
        if (e.target === overlay) {
          closeLogin();
        }
  
      });
  
  
      // ESC로 닫기
      document.addEventListener("keydown", function (e) {
  
        if (
          e.key === "Escape" &&
          overlay.classList.contains("open")
        ) {
          closeLogin();
        }
  
      });
  
  
      // 로그인 제출
      form.addEventListener("submit", function (e) {
  
        e.preventDefault();
  
        var email = emailEl.value.trim();
        var pw = pwEl.value;
        var remember = rememberEl ? rememberEl.checked : false;
  
        var isValid = VALID_ACCOUNTS.some(function (acc) {
  
          return acc.email === email && acc.pw === pw;
  
        });
  
  
        if (isValid) {
  
          errEl.textContent = "";
  
          setUser(email, remember);
          renderAuthLink();
  
          document.getElementById("loginWelcome").textContent =
            email.split("@")[0] + "님, 환영합니다!";
  
          modal.classList.add("done");
  
          closeTimer = setTimeout(function () {
  
            closeLogin();
            form.reset();
  
          }, 1600);
  
        } else {
  
          errEl.textContent = "이메일 또는 비밀번호가 올바르지 않습니다.";
  
          pwEl.value = "";
          emailEl.focus();
  
        }
  
      });
  
    }
  
  
    /* 로그인 / 로그아웃 버튼 */
  
    document.addEventListener("click", function (e) {
  
      var btn = e.target.closest(".js-open-login");
  
      if (!btn) return;
  
      e.preventDefault();
  
      if (btn.id === "authLink" && getUser()) {
  
        logout();
        return;
  
      }
  
      openLogin();
  
    });
  
  
    /* 페이지 시작 */
  
    renderAuthLink();
  
  
    /* 로그인 HTML 불러오기 */
  
    fetch(LOGIN_HTML_PATH)
  
      .then(function (res) {
  
        if (!res.ok) {
          throw new Error(
            LOGIN_HTML_PATH +
            " 을(를) 불러오지 못했습니다. (" +
            res.status +
            ")"
          );
        }
  
        return res.text();
  
      })
  
      .then(function (html) {
  
        document.body.insertAdjacentHTML("beforeend", html);
  
        init();
  
      })
  
      .catch(function (err) {
  
        console.error(err);
  
      });
  
  })();