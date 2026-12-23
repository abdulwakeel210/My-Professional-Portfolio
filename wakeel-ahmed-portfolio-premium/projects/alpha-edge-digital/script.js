// Alpha Edge Digital interactions
document.addEventListener("DOMContentLoaded", () => {
  const loader = document.querySelector(".loader");
  window.addEventListener("load", () => setTimeout(() => loader?.classList.add("done"), 350));
  setTimeout(() => loader?.classList.add("done"), 1800);

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  toggle?.addEventListener("click", () => {
    nav?.classList.toggle("open");
    toggle.setAttribute("aria-expanded", nav?.classList.contains("open") ? "true" : "false");
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add("visible"));

  document.querySelectorAll("#year").forEach(el => el.textContent = new Date().getFullYear());

  const glow = document.querySelector(".cursor-glow");
  if (glow && window.matchMedia("(pointer:fine)").matches) {
    window.addEventListener("mousemove", e => {
      glow.style.left = e.clientX + "px";
      glow.style.top = e.clientY + "px";
    }, { passive: true });
  }

  const form = document.querySelector("#contactForm");
  form?.addEventListener("submit", e => {
    e.preventDefault();
    const data = new FormData(form);
    const name = data.get("name").trim();
    const email = data.get("email").trim();
    const service = data.get("service");
    const message = data.get("message").trim();
    const text = `Hello Alpha Edge Digital!%0A%0AName: ${encodeURIComponent(name)}%0AEmail: ${encodeURIComponent(email)}%0AService: ${encodeURIComponent(service)}%0AProject details: ${encodeURIComponent(message)}`;
    window.open(`https://wa.me/923257916858?text=${text}`, "_blank", "noopener");
  });
});