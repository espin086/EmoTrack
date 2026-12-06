(() => {
  const key = "emotrack-theme";
  let theme = "dark";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark") theme = saved;
  } catch {
    /* Private browsing may disable storage. */
  }
  function apply(value) {
    theme = value;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content =
      theme === "dark" ? "#0a0e16" : "#f2f5fa";
    const button = document.getElementById("theme-toggle");
    if (button) {
      const label = `Switch to ${theme === "dark" ? "light" : "dark"} mode`;
      button.setAttribute("aria-label", label);
      button.title = label;
      document.getElementById("theme-label").textContent =
        theme === "dark" ? "Light" : "Dark";
    }
  }
  apply(theme);
  document.addEventListener("DOMContentLoaded", () => {
    apply(theme);
    document.getElementById("theme-toggle").addEventListener("click", () => {
      apply(theme === "dark" ? "light" : "dark");
      try {
        localStorage.setItem(key, theme);
      } catch {
        /* Theme still works for this visit. */
      }
    });
  });
  window.addEventListener("storage", (event) => {
    if (event.key === key) apply(event.newValue === "light" ? "light" : "dark");
  });
})();
