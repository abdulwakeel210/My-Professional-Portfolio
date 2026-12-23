// Tayyaba Medical Center & Aiman Maternity Home — interactive enhancements
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);

  // Reveal sections as they enter the viewport.
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('visible'));
  }

  // Clinic is open 24 hours, 7 days a week.
function updateClinicStatus() {
    const status = $('#clinicStatus');

    if (!status) return;

    status.innerHTML = `
      <div class="clinic-status open">
        <span class="status-dot open"></span>
        Clinic is OPEN 24 Hours
      </div>
    `;
}

updateClinicStatus();

  // Reading progress, sticky navigation polish and back-to-top.
  const progress = $('#scrollProgress');
  const topButton = $('#backToTop');
  const nav = $('nav');
  function onScroll() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    if (progress) progress.style.width = `${percent}%`;
    if (topButton) topButton.classList.toggle('show', window.scrollY > 500);
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  topButton?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Mobile navigation.
  const menuToggle = $('#mobileMenuToggle');
  const navLinks = $('.nav-links');
  menuToggle?.addEventListener('click', () => {
    const isOpen = navLinks?.classList.toggle('mobile-open') || false;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    menuToggle.textContent = isOpen ? '✕' : '☰';
  });
  navLinks?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    navLinks.classList.remove('mobile-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    if (menuToggle) {
      menuToggle.textContent = '☰';
      menuToggle.setAttribute('aria-label', 'Open navigation');
    }
  }));

  // Appointment request opens WhatsApp. This static frontend does not store form data.
  const appointmentForm = $('#appointmentForm');
  appointmentForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (!appointmentForm.reportValidity()) return;
    const formData = new FormData(appointmentForm);
    const message = [
      'Assalam-o-Alaikum, I would like to request an appointment.',
      `Name: ${formData.get('patientName')}`,
      `Phone: ${formData.get('patientPhone')}`,
      `Department: ${formData.get('department')}`,
      `Preferred time: ${formData.get('preferredTime')}`,
      formData.get('patientMessage') ? `Message: ${formData.get('patientMessage')}` : ''
    ].filter(Boolean).join('\n');
    const whatsappUrl = `https://wa.me/923453734372?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  });
})();
