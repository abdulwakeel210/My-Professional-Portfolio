// Footer year
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Mobile navigation: open/close and close after choosing a section.
const menu = document.getElementById("menu");
const navLinks = document.getElementById("navlinks");
if (menu && navLinks) {
  const closeMenu = () => {
    navLinks.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  };
  menu.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(isOpen));
  });
  navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
}

// Reveal sections smoothly as they enter the viewport.
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add("visible"));
}

// The enquiry form prepares the visitor's message in WhatsApp or email.
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  const getEnquiry = () => {
    if (!contactForm.reportValidity()) return null;
    const data = new FormData(contactForm);
    const name = String(data.get("name") || "").trim();
    const senderEmail = String(data.get("email") || "").trim();
    const subject = String(data.get("subject") || "Project Enquiry").trim();
    const message = String(data.get("message") || "").trim();
    const body = `Hello Wakeel,\n\nI would like to discuss a project.\n\nName: ${name}\nEmail: ${senderEmail}\nProject / Subject: ${subject}\n\nMessage:\n${message}`;
    return { subject, body };
  };

  const whatsappButton = document.getElementById("sendWhatsApp");
  if (whatsappButton) {
    whatsappButton.addEventListener("click", () => {
      const enquiry = getEnquiry();
      if (!enquiry) return;
      const url = `https://wa.me/923257916858?text=${encodeURIComponent(enquiry.body)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      const status = document.getElementById("formStatus");
      if (status) status.textContent = "WhatsApp opened with your message ready. Review it and press Send in WhatsApp.";
    });
  }

  const emailButton = document.getElementById("sendEmail");
  if (emailButton) {
    emailButton.addEventListener("click", () => {
      const enquiry = getEnquiry();
      if (!enquiry) return;
      // Open Gmail's web composer so visitors do not need a desktop mail app configured.
      const gmailUrl = new URL("https://mail.google.com/mail/");
      gmailUrl.searchParams.set("view", "cm");
      gmailUrl.searchParams.set("fs", "1");
      gmailUrl.searchParams.set("to", "abdulwakeelarain210@gmail.com");
      gmailUrl.searchParams.set("su", enquiry.subject);
      gmailUrl.searchParams.set("body", enquiry.body);
      window.open(gmailUrl.toString(), "_blank", "noopener,noreferrer");
      const status = document.getElementById("formStatus");
      if (status) status.textContent = "Gmail compose opened with your message ready. Review it and press Send in Gmail.";
    });
  }
}
