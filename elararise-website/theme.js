// Turns on the design layer (design.css) before the first paint.
document.documentElement.classList.add("er-ui");
// If motion.js did not finish, drop the space kept for its drawings and show the plain icons instead.
window.addEventListener("load", function () {
  if (!document.documentElement.classList.contains("er-drawn")) document.documentElement.classList.remove("er-ui");
});
// Applies a saved light/dark choice before the page is painted, so there is no flash of the wrong theme.
// Loaded in <head>. With no saved choice the page follows the device setting (CSS prefers-color-scheme).
(function () {
  try {
    var saved = localStorage.getItem("er-theme");
    if (saved === "light" || saved === "dark") document.documentElement.setAttribute("data-theme", saved);
  } catch (e) { /* storage blocked: stay on automatic */ }
})();
