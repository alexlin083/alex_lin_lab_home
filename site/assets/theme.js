/**
 * 深色／淺色切換。這個檔案在 <head> 同步載入，第一次繪製前就決定色系。
 * 規則：看過的人選過就用他的選擇；沒選過就跟隨系統設定。
 */
(() => {
  // 同網域還有 helpdesk 與 mydata-gateway，鍵名加前綴避免互相覆蓋。
  const KEY = 'alex-lin-lab:theme';
  const system = matchMedia('(prefers-color-scheme: dark)');

  /**
   * 讀取使用者選過的色系；瀏覽器停用儲存功能時視為沒選過。
   * @returns {'light'|'dark'|null} 選過的色系。
   */
  const saved = () => {
    try {
      const value = localStorage.getItem(KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch { return null; }
  };

  /**
   * 套用色系，並讓 radio button 的選取狀態一致（頁面尚未載入完時只設定色系）。
   * @param {'light'|'dark'} theme 色系。
   * @returns {void}
   */
  const apply = (theme) => {
    document.documentElement.dataset.theme = theme;
    const radio = document.querySelector(`input[name="theme"][value="${theme}"]`);
    if (radio) radio.checked = true;
  };

  /** 目前應該使用的色系。@returns {'light'|'dark'} 色系。 */
  const current = () => saved() ?? (system.matches ? 'dark' : 'light');

  apply(current());
  system.addEventListener('change', () => apply(current()));
  // 其他分頁切換時同步。
  addEventListener('storage', (event) => { if (event.key === KEY) apply(current()); });
  // 按上一頁回來時，瀏覽器可能還原舊的 radio 狀態，因此重新套用。
  addEventListener('pageshow', () => apply(current()));
  document.addEventListener('DOMContentLoaded', () => {
    apply(current());
    document.querySelector('.theme').addEventListener('change', (event) => {
      try { localStorage.setItem(KEY, event.target.value); } catch { /* 無法儲存時只在這次瀏覽生效 */ }
      apply(event.target.value);
    });
  });
})();
