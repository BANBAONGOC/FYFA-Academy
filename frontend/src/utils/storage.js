const TOKEN_KEY = 'fyfa_token';
const USER_KEY = 'fyfa_user';

const safe = (fn, fallback = null) => {
  try {
    return fn();
  } catch (e) {
    return fallback;
  }
};

// "Ghi nhớ đăng nhập": có => localStorage (giữ sau khi đóng trình duyệt), không => sessionStorage (mất khi đóng tab)
const local = () => safe(() => window.localStorage);
const session = () => safe(() => window.sessionStorage);
/** Kho đang giữ token; chưa đăng nhập thì mặc định localStorage */
const active = () => (safe(() => session()?.getItem(TOKEN_KEY)) && !safe(() => local()?.getItem(TOKEN_KEY)) ? session() : local());

export const storage = {
  getToken: () => safe(() => local()?.getItem(TOKEN_KEY) || session()?.getItem(TOKEN_KEY) || null),
  /** remember = false: chỉ giữ trong phiên hiện tại */
  setToken: (token, remember = true) =>
    safe(() => {
      storage.clear();
      (remember ? local() : session())?.setItem(TOKEN_KEY, token);
    }),
  getUser: () => safe(() => JSON.parse(active()?.getItem(USER_KEY) || 'null')),
  setUser: (user) => safe(() => active()?.setItem(USER_KEY, JSON.stringify(user))),
  clear: () =>
    safe(() => {
      [local(), session()].forEach((s) => {
        s?.removeItem(TOKEN_KEY);
        s?.removeItem(USER_KEY);
      });
    }),
};
