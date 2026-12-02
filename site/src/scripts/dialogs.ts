// The contact sheet and the phone menu: native <dialog>s. Everything here degrades to plain
// links without JavaScript ("Talk to us" is a WhatsApp link that opens the sheet instead).

const open = (d: HTMLDialogElement | null) => {
  if (d && typeof d.showModal === "function" && !d.open) d.showModal();
};

export function initDialogs(doc: Document = document, win: Window = window): void {
  const contact = doc.querySelector<HTMLDialogElement>("[data-contact]");
  const menu = doc.querySelector<HTMLDialogElement>("[data-menu]");

  /** The menu's way out: its short fade (styles/motion.css), then shut. At once when there is none. */
  const closeMenu = () => {
    if (!menu?.open || menu.hasAttribute("data-closing")) return;
    menu.setAttribute("data-closing", "");
    const done = () => {
      menu.removeAttribute("data-closing");
      if (menu.open) menu.close();
    };
    const fade = typeof menu.getAnimations === "function" ? menu.getAnimations()[0] : undefined;
    if (fade) fade.finished.then(done, done);
    else done();
  };

  doc.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    if (target?.closest("[data-open-contact]") && contact) {
      e.preventDefault();
      if (menu?.open) menu.close();
      open(contact);
    } else if (target?.closest("[data-open-menu]") && menu) {
      e.preventDefault();
      open(menu);
    }
  });
  // A click on the backdrop closes a sheet.
  for (const d of [contact, menu]) d?.addEventListener("click", (e) => void (e.target === d && d.close()));
  menu?.addEventListener("click", (e) => {
    const target = e.target as Element;
    if (target.closest("[data-close-menu]")) closeMenu();
    else if (target.closest("a")) menu.close(); // following a link: the next page must not open on it
  });
  // Escape (and Android's back) fades it out too; the dialog hands focus back to the menu button.
  menu?.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeMenu();
  });
  // Never back with the menu open: a page restored from the back/forward cache, a # change.
  for (const type of ["pageshow", "hashchange"]) win.addEventListener(type, () => void (menu?.open && menu.close()));

  // Features opens onto its areas; shut, they are inert (out of the tab order and unheard).
  const more = menu?.querySelector<HTMLButtonElement>("[data-menu-more]");
  const areas = more ? doc.getElementById(more.getAttribute("aria-controls") ?? "") : null;
  more?.addEventListener("click", () => {
    const expand = more.getAttribute("aria-expanded") !== "true";
    more.setAttribute("aria-expanded", String(expand));
    if (areas) areas.inert = !expand;
  });
}
