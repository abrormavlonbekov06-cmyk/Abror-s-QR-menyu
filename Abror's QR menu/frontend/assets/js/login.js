let tempUser = null;
let tempToken = null;
let tempRefreshToken = null;

const loginForm = document.getElementById("loginForm");
const changePasswordForm = document.getElementById("changePasswordForm");

if (loginForm) {
  loginForm.onsubmit = async e => {
    e.preventDefault();
    const loginBtn = document.getElementById("loginBtn");
    loginBtn.disabled = true;
    loginBtn.textContent = "Kirilmoqda...";

    try {
      const fd = new FormData(loginForm);
      const creds = Object.fromEntries(fd);
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(creds)
      });

      if (data.user && data.user.must_change_password) {
        tempUser = data.user;
        tempToken = data.token;
        tempRefreshToken = data.refreshToken;
        localStorage.setItem('token', data.token);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));

        loginForm.style.display = "none";
        const subtitle = document.getElementById("loginSubtitle");
        if (subtitle) subtitle.textContent = "Xavfsizlik uchun parolingizni yangilang.";
        if (changePasswordForm) {
          changePasswordForm.style.display = "grid";
          changePasswordForm._enteredPassword = creds.password;
        }
        toast("Iltimos, yangi parol o'rnating");
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      location.href = '/pages/dashboard.html';
    } catch (err) {
      toast(err.message || "Kirishda xatolik");
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "Kirish";
    }
  };
}

if (changePasswordForm) {
  changePasswordForm.onsubmit = async e => {
    e.preventDefault();
    const newPw = changePasswordForm.newPassword.value;
    const confirmPw = changePasswordForm.confirmPassword.value;

    if (newPw !== confirmPw) {
      return toast("Yangi parollar bir-biriga mos kelmadi");
    }
    if (newPw.length < 8) {
      return toast("Parol kamida 8 ta belgidan iborat bo'lishi kerak");
    }
    if (!/[a-zA-Z]/.test(newPw) || !/[0-9]/.test(newPw)) {
      return toast("Parolda kamida 1 ta harf va 1 ta raqam bo'lishi kerak");
    }

    const changePwBtn = document.getElementById("changePwBtn");
    changePwBtn.disabled = true;
    changePwBtn.textContent = "Saqlanmoqda...";

    try {
      await api('/api/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({
          oldPassword: changePasswordForm._enteredPassword,
          newPassword: newPw
        })
      });

      const fresh = await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:tempUser.email,password:newPw})},false);
      localStorage.setItem('token',fresh.token);localStorage.setItem('refreshToken',fresh.refreshToken);localStorage.setItem('user',JSON.stringify(fresh.user));
      changePasswordForm._enteredPassword = null;
      toast("Parol saqlandi");
      setTimeout(() => {
        location.href = '/pages/dashboard.html';
      }, 1000);
    } catch (err) {
      toast(err.message || "Parolni o'zgartirishda xatolik");
      changePwBtn.disabled = false;
      changePwBtn.textContent = "Parolni saqlash va kirish";
    }
  };
}
