/** 首頁：讀取 projects.json，畫出學期、專案與筆記，並處理右側說明。沒有使用框架。 */

const STATUS = { running: '運作中', ended: '已結束' };
const drawer = document.querySelector('#drawer');
const projects = new Map();
let opener = null;

/**
 * 建立元素。文字一律以 textContent 放入，設定檔的內容不會被當成 HTML。
 * @param {string} tag 標籤名稱。
 * @param {object} [props] 屬性；class、text、on（事件）與 data 有特別處理，其餘以 setAttribute 設定，null 與 false 會略過。
 * @param {...(Node|null)} children 子元素，null 會略過。
 * @returns {HTMLElement} 元素。
 */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'on') for (const [name, handler] of Object.entries(value)) node.addEventListener(name, handler);
    else if (key === 'data') Object.assign(node.dataset, value);
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

/**
 * 建立在新分頁開啟的連結。
 * @param {string} href 網址。@param {string} text 文字。@param {string} [className] 樣式。
 * @returns {HTMLAnchorElement} 連結。
 */
const external = (href, text, className = null) => el('a', { href, text, class: className, target: '_blank', rel: 'noopener' });

/** 狀態標示。@param {object} project 專案。@returns {HTMLElement} 元素。 */
const status = (project) => el('span', { class: 'status', text: STATUS[project.status], data: { status: project.status } });

/** 開啟說明的標題按鈕。@param {object} project 專案。@returns {HTMLElement} 標題。 */
const title = (project) => el('h3', {}, el('button', { type: 'button', class: 'hit', text: project.name, 'aria-haspopup': 'dialog',
  on: { /** 開啟說明。@param {Event} event 點擊事件。@returns {void} */ click: (event) => openDrawer(project, event.currentTarget) } }));

/** 「開啟專案」按鈕；已結束的專案沒有。@param {object} project 專案。@returns {HTMLElement|null} 按鈕。 */
const launch = (project) => (project.status === 'running' ? external(project.url, '開啟專案', 'button') : null);

/**
 * 最新學期的大圖卡片。
 * @param {object} project 專案。
 * @returns {HTMLElement} 卡片。
 */
function card(project) {
  return el('article', { class: 'card', data: { tint: project.tint } },
    el('div', { class: 'frame' }, el('img', { src: project.image, alt: project.imageAlt, width: 1280, height: 800 })),
    el('div', { class: 'card-text' },
      el('div', { class: 'card-meta' }, el('span', { text: project.course }), status(project)),
      title(project),
      el('p', { class: 'summary', text: project.summary }),
      el('div', { class: 'actions' }, launch(project),
        el('button', { type: 'button', class: 'button soft', text: '專案介紹', 'aria-label': `${project.name}的專案介紹`,
          on: { /** 開啟說明。@param {Event} event 點擊事件。@returns {void} */ click: (event) => openDrawer(project, event.currentTarget) } }),
        project.status === 'running' && project.login ? el('span', { text: '需要登入' }) : null)));
}

/**
 * 較早學期的精簡項目；點擊同樣會開啟說明。
 * @param {object} project 專案。
 * @returns {HTMLElement} 項目。
 */
function row(project) {
  return el('article', { class: 'row', data: { tint: project.tint } },
    el('img', { src: project.image, alt: '', width: 1280, height: 800, loading: 'lazy' }),
    el('div', {}, title(project), el('p', { text: project.course }), el('p', {}, status(project))));
}

/**
 * 筆記。
 * @param {object} note 筆記。
 * @returns {HTMLElement} 項目。
 */
function noteCard(note) {
  return el('article', { class: 'note' },
    el('div', { class: 'note-text' }, el('span', { text: note.source }), el('h3', { text: note.name }), el('p', { text: note.summary })),
    external(note.url, '閱讀筆記', 'button'));
}

/**
 * 一個帶標題的區塊。
 * @param {string} id 錨點。@param {string} name 標題。@param {string|null} detail 補充文字。@param {HTMLElement} body 內容。
 * @returns {HTMLElement} 區塊。
 */
function group(id, name, detail, body) {
  return el('section', { id, class: 'group', 'aria-labelledby': `${id}-title` },
    el('div', { class: 'group-head' }, el('h2', { id: `${id}-title`, text: name }), detail ? el('span', { text: detail }) : null), body);
}

/**
 * 運作步驟：一次展開一步。
 * @param {{name: string, text: string}[]} steps 步驟。
 * @returns {HTMLElement} 清單。
 */
function stepList(steps) {
  const items = steps.map((step, index) => ({
    button: el('button', { type: 'button', class: 'step', text: step.name, 'aria-controls': `step-${index}` }),
    text: el('p', { id: `step-${index}`, text: step.text })
  }));
  /** 展開指定的步驟並收合其他步驟。@param {number} selected 步驟索引。@returns {void} */
  const select = (selected) => items.forEach(({ button, text }, index) => {
    button.setAttribute('aria-expanded', String(index === selected));
    text.hidden = index !== selected;
  });
  items.forEach(({ button }, index) => button.addEventListener('click', () => select(index)));
  select(0);
  return el('ol', { class: 'steps' }, ...items.map(({ button, text }) => el('li', {}, button, text)));
}

/**
 * 開啟右側說明，並把專案代號寫進網址，方便直接分享。
 * @param {object} project 專案。@param {HTMLElement|null} from 觸發的按鈕，關閉後焦點會回到這裡。
 * @returns {void}
 */
function openDrawer(project, from = null) {
  opener = from;
  drawer.dataset.tint = project.tint;
  drawer.replaceChildren(
    el('div', { class: 'drawer-top' },
      el('div', { class: 'drawer-bar' }, el('span', { text: project.course }), el('button', { type: 'button', class: 'close', text: '關閉', on: { click: closeDrawer } })),
      el('h2', { id: 'drawer-title', text: project.name }),
      el('p', { text: project.intro }),
      el('div', { class: 'actions' }, launch(project), project.repo ? external(project.repo, 'GitHub 程式碼', 'button quiet') : null)),
    el('div', { class: 'drawer-body' },
      el('section', {}, el('h3', { text: '怎麼運作' }), stepList(project.steps)),
      el('section', {}, el('h3', { text: '技術概要' }),
        el('dl', { class: 'tech' }, ...project.tech.map((item) => el('div', {}, el('dt', { text: item.name }), el('dd', { text: item.text }))))),
      project.note ? el('section', {}, el('h3', { text: project.note.name }), el('p', { text: project.note.text })) : null));
  if (!drawer.open) drawer.showModal();
  drawer.scrollTop = 0;
  // 先讓瀏覽器計算收合時的位置，再加上 is-open，滑入動畫才會播放。
  drawer.getBoundingClientRect();
  drawer.classList.add('is-open');
  history.replaceState(null, '', `#${project.id}`);
}

/**
 * 收起說明：等滑出動畫結束才真正關閉，並把焦點還給原本的按鈕。
 * @returns {void}
 */
function closeDrawer() {
  if (!drawer.classList.contains('is-open')) return;
  drawer.classList.remove('is-open');
  history.replaceState(null, '', location.pathname);
  const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 340;
  setTimeout(() => {
    // 等待期間又開啟了另一個專案時，不關閉。
    if (drawer.classList.contains('is-open')) return;
    drawer.close();
    opener?.focus({ preventScroll: true });
  }, wait);
}

/**
 * 依網址的 #代號 開啟對應的說明。
 * @returns {void}
 */
function openFromHash() {
  const project = projects.get(location.hash.slice(1));
  if (project) openDrawer(project);
}

/**
 * 畫出整個頁面。
 * @param {{profile: object|null, semesters: object[], notes: object[]}} data projects.json 的內容；semesters 由新到舊，featured 的區塊一律用大圖卡片。
 * @returns {void}
 */
function render({ profile, semesters, notes }) {
  const sections = semesters.map((semester, index) => {
    semester.projects.forEach((project) => projects.set(project.id, project));
    const body = index === 0 || semester.featured
      ? el('div', { class: 'cards keep' }, ...semester.projects.map(card))
      : el('div', { class: 'rows' }, ...semester.projects.map(row));
    return { id: `s-${semester.id}`, name: semester.name, node: group(`s-${semester.id}`, semester.name, semester.period, body) };
  });
  if (notes.length) sections.push({ id: 'notes', name: '筆記', node: group('notes', '筆記', null, el('div', { class: 'cards' }, ...notes.map(noteCard))) });
  document.querySelector('#content').replaceChildren(...sections.map((section) => section.node));

  // 區塊不多時不需要目錄，三個以上才顯示。
  const toc = document.querySelector('#toc');
  toc.hidden = sections.length < 3;
  toc.replaceChildren(...sections.map((section) => el('a', { href: `#${section.id}`, text: section.name })));

  if (profile) {
    const box = document.querySelector('#profile');
    box.replaceChildren(el('p', { text: profile.intro }), el('div', { class: 'links' }, ...profile.links.map((link) => external(link.url, link.name))));
    box.hidden = false;
  }
}

/**
 * 讀取 JSON；失敗時丟出錯誤。
 * @param {string} url 網址。@returns {Promise<any>} 內容。@throws {Error} 回應不是成功狀態。
 */
async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}：${response.status}`);
  return response.json();
}

// Esc：改成先播放滑出動畫。點側欄外面：點到的目標會是 dialog 本身，且座標在側欄左邊。
drawer.addEventListener('cancel', (event) => { event.preventDefault(); closeDrawer(); });
drawer.addEventListener('click', (event) => { if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) closeDrawer(); });
// 瀏覽器自行關閉 dialog 時（例如連按兩次 Esc），一併還原狀態。
drawer.addEventListener('close', () => {
  if (!drawer.classList.contains('is-open')) return;
  drawer.classList.remove('is-open');
  history.replaceState(null, '', location.pathname);
});
addEventListener('hashchange', openFromHash);

try {
  render(await load('/assets/projects.json'));
  openFromHash();
} catch (error) {
  console.error(error);
  document.querySelector('#content').replaceChildren(el('p', { class: 'error', text: '專案清單沒有載入成功，請重新整理頁面' }));
}
// 版本資訊由部署時產生；本機開發沒有這個檔案內容時不顯示。
load('/assets/version.json').then(({ version }) => { if (version) document.querySelector('#version').textContent = `版本：${version}`; }).catch(() => {});
