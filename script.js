(() => {
  'use strict';

  const themeToggle = document.getElementById('themeToggle');
  const menuToggle = document.getElementById('menuToggle');
  const nav = document.querySelector('.desktop-nav');
  const main = document.querySelector('main');

  const pageFiles = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/services': 'services.html',
    '/services/': 'services.html',
    '/services.html': 'services.html',
    '/why-odrs': 'why-odrs.html',
    '/why-odrs/': 'why-odrs.html',
    '/why-odrs.html': 'why-odrs.html',
    '/how-it-works': 'how-it-works.html',
    '/how-it-works/': 'how-it-works.html',
    '/how-it-works.html': 'how-it-works.html',
    '/contact': 'contact.html',
    '/contact/': 'contact.html',
    '/contact.html': 'contact.html'
  };

  const cleanPaths = {
    'index.html': '/',
    'services.html': '/services',
    'why-odrs.html': '/why-odrs',
    'how-it-works.html': '/how-it-works',
    'contact.html': '/contact'
  };

  let navigationInProgress = false;
  let revealObserver = null;

  function pageFile(pathname) {
    return pageFiles[pathname] || null;
  }

  // Add Home to the shared navigation, preserving the existing links.
  if (nav && !nav.querySelector('a[href="index.html"]')) {
    const homeLink = document.createElement('a');
    homeLink.href = 'index.html';
    homeLink.textContent = 'Home';
    nav.insertBefore(homeLink, nav.firstChild);
  }

  function updateActiveNavigation(pathname = window.location.pathname) {
    if (!nav) return;
    const currentFile = pageFile(pathname) || 'index.html';

    nav.querySelectorAll('a[href]').forEach(link => {
      const target = new URL(link.href, window.location.href);
      const targetFile = pageFile(target.pathname);
      if (targetFile === currentFile) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // Keep the existing active-link underline.
  if (!document.getElementById('odrs-active-nav-style')) {
    const activeStyle = document.createElement('style');
    activeStyle.id = 'odrs-active-nav-style';
    activeStyle.textContent = `
      .desktop-nav a[aria-current="page"] {
        color: var(--red) !important;
        position: relative;
      }
      .desktop-nav a[aria-current="page"]::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -8px;
        height: 2px;
        border-radius: 2px;
        background: var(--red);
      }
    `;
    document.head.appendChild(activeStyle);
  }

  // Preserve the current login destination behavior.
  document.querySelectorAll('a[href="login.html"]').forEach(link => {
    link.href = 'https://odrs-company-io.vercel.app/';
    link.target = '_self';
  });

  function updateLogos() {
    const isDark = document.body.classList.contains('dark');
    const headerLogo = document.getElementById('headerLogo');
    const heroLogo = document.getElementById('heroLogo');
    const whyLogo = document.getElementById('whyLogo');

    if (headerLogo) headerLogo.src = isDark ? 'darkmodelogo.png' : 'logo.png';
    if (heroLogo) heroLogo.src = isDark ? 'darkmodelogo.png' : 'logo.png';
    if (whyLogo) whyLogo.src = isDark ? 'dark.png' : 'brand.png';
  }

  // Restore saved theme and retain the existing toggle behavior.
  if (localStorage.getItem('odrs-theme') === 'dark') {
    document.body.classList.add('dark');
  }
  updateLogos();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      document.body.classList.toggle('dark');
      localStorage.setItem(
        'odrs-theme',
        document.body.classList.contains('dark') ? 'dark' : 'light'
      );
      updateLogos();
    });
  }

  function closeMobileMenu() {
    if (!nav) return;
    nav.classList.remove('mobile-open');
    nav.removeAttribute('style');
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = !nav.classList.contains('mobile-open');
      nav.classList.toggle('mobile-open', open);

      if (open) {
        nav.style.display = 'flex';
        nav.style.position = 'absolute';
        nav.style.top = '68px';
        nav.style.left = '0';
        nav.style.right = '0';
        nav.style.padding = '18px 5%';
        nav.style.background = 'var(--card)';
        nav.style.flexDirection = 'column';
        nav.style.borderBottom = '1px solid var(--line)';
      } else {
        closeMobileMenu();
      }
    });
  }

  function observeRevealElements() {
    if (revealObserver) revealObserver.disconnect();

    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
      return;
    }

    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.reveal:not(.visible)').forEach(el => {
      revealObserver.observe(el);
    });
  }

  async function navigateTo(url, { fromHistory = false } = {}) {
    if (navigationInProgress) return;

    const requestedFile = pageFile(url.pathname);
    if (!requestedFile || url.origin !== window.location.origin || !main) {
      window.location.href = url.href;
      return;
    }

    if (pageFile(window.location.pathname) === requestedFile && !fromHistory) {
      closeMobileMenu();
      return;
    }

    navigationInProgress = true;
    closeMobileMenu();
    main.setAttribute('aria-busy', 'true');

    try {
      const response = await fetch('/' + requestedFile, {
        headers: { 'X-Requested-With': 'ODRS-SPA' }
      });
      if (!response.ok) throw new Error('Page request failed: ' + response.status);

      const html = await response.text();
      const nextDocument = new DOMParser().parseFromString(html, 'text/html');
      const nextMain = nextDocument.querySelector('main');
      if (!nextMain) throw new Error('The requested page does not contain a main element.');

      // Replace only page content: the shared header and its controls stay mounted.
      main.innerHTML = nextMain.innerHTML;

      if (nextDocument.title) document.title = nextDocument.title;
      const nextDescription = nextDocument.querySelector('meta[name="description"]');
      const currentDescription = document.querySelector('meta[name="description"]');
      if (nextDescription && currentDescription) {
        currentDescription.setAttribute('content', nextDescription.content);
      }

      const cleanPath = cleanPaths[requestedFile] || url.pathname;
      if (!fromHistory) {
        window.history.pushState({ odrsPage: requestedFile }, '', cleanPath);
      }

      updateActiveNavigation(cleanPath);
      updateLogos();
      observeRevealElements();

      main.classList.remove('page-transition');
      void main.offsetWidth;
      main.classList.add('page-transition');
      main.addEventListener('animationend', () => {
        main.classList.remove('page-transition');
      }, { once: true });

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('ODRS navigation failed; falling back to normal navigation.', error);
      window.location.href = url.href;
    } finally {
      main.removeAttribute('aria-busy');
      navigationInProgress = false;
    }
  }

  // Intercept only the five landing-page routes. Login, booking, contact forms,
  // WhatsApp, email and all external links keep their original behavior.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.target === '_blank' || link.hasAttribute('download')) return;

    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || !pageFile(url.pathname)) return;

    event.preventDefault();
    navigateTo(url);
  });

  // Back/Forward changes page content without reloading the shared shell.
  window.addEventListener('popstate', () => {
    const url = new URL(window.location.href);
    if (pageFile(url.pathname)) navigateTo(url, { fromHistory: true });
  });

  updateActiveNavigation();
  observeRevealElements();
})();
