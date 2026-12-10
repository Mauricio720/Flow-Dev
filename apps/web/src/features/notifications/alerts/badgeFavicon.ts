const BADGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#14161b"/><path d="M10 7h12v4h-8v4h6v4h-6v7h-4z" fill="#ffffff"/><circle cx="24" cy="24" r="8" fill="#d24e17" stroke="#ffffff" stroke-width="2"/></svg>`;
export const BADGE_FAVICON_HREF = `data:image/svg+xml,${encodeURIComponent(BADGE_SVG)}`;
const BADGE_TYPE = "image/svg+xml";
const ICON_LINKS = 'link[rel~="icon"]';
const ADDED_MARK = "alertAdded";

export function applyBadgeFavicon() {
  const links = [...document.querySelectorAll<HTMLLinkElement>(ICON_LINKS)];
  if (links.length === 0) return addBadgeLink();
  links.filter((link) => link.getAttribute("href") !== BADGE_FAVICON_HREF).forEach(badgeLink);
}

export function restoreFavicon() {
  document.querySelectorAll<HTMLLinkElement>(ICON_LINKS).forEach(restoreLink);
}

function addBadgeLink() {
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = BADGE_TYPE;
  link.href = BADGE_FAVICON_HREF;
  link.dataset[ADDED_MARK] = "true";
  document.head.appendChild(link);
}

function badgeLink(link: HTMLLinkElement) {
  link.dataset.originalHref = link.getAttribute("href") ?? "";
  link.dataset.originalType = link.type;
  link.type = BADGE_TYPE;
  link.setAttribute("href", BADGE_FAVICON_HREF);
}

function restoreLink(link: HTMLLinkElement) {
  if (link.dataset[ADDED_MARK]) return link.remove();
  if (link.dataset.originalHref === undefined) return;
  link.setAttribute("href", link.dataset.originalHref);
  link.type = link.dataset.originalType ?? "";
  delete link.dataset.originalHref;
  delete link.dataset.originalType;
}
