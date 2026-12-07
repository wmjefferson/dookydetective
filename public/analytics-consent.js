(() => {
  const preferenceKey = 'analytics_consent';
  const measurementId = 'G-V3NQ37RBWY';
  const preference = window.localStorage.getItem(preferenceKey);

  const loadAnalytics = () => {
    if (window.__analyticsLoaded) return;
    window.__analyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId);
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.append(script);
  };

  if (preference === 'yes') {
    loadAnalytics();
    return;
  }

  if (preference === 'no') return;

  const showPrompt = () => {
    const prompt = document.createElement('div');
    prompt.setAttribute('role', 'dialog');
    prompt.setAttribute('aria-label', 'Analytics cookie preference');
    prompt.style.cssText = 'position:fixed;left:12px;z-index:2147483647;padding:8px 10px;background:#fff;color:#111;border:1px solid #111;font:12px/1.2 Arial,sans-serif;box-shadow:2px 2px 0 rgba(0,0,0,.12)';
    prompt.innerHTML = 'Analytic Cookies: <button type="button" data-choice="yes" style="border:0;background:none;padding:0;color:inherit;font:inherit;cursor:pointer">(Yes)</button> <button type="button" data-choice="no" style="border:0;background:none;padding:0;color:inherit;font:inherit;cursor:pointer">(No)</button>';
    prompt.addEventListener('click', (event) => {
      const choice = event.target instanceof Element ? event.target.closest('button[data-choice]')?.getAttribute('data-choice') : null;
      if (!choice) return;
      window.localStorage.setItem(preferenceKey, choice);
      if (choice === 'yes') loadAnalytics();
      prompt.textContent = 'Your preferences have been recorded';
      window.setTimeout(() => prompt.remove(), 1000);
    });
    document.body.append(prompt);
    window.setTimeout(() => {
      const footer = document.querySelector('#site-footer, footer');
      const footerHeight = footer?.getBoundingClientRect().height || 36;
      prompt.style.bottom = `${Math.round(footerHeight + 12)}px`;
    }, 0);
  };

  if (document.body) showPrompt();
  else document.addEventListener('DOMContentLoaded', showPrompt, { once: true });
})();
