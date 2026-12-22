/* serh.io — Google Analytics 4, loaded only after the visitor accepts.
   Until then nothing is requested from Google and no cookie is set. */
(function () {
  'use strict';

  var ID = 'G-WLE0S6MVP5';
  var KEY = 'analytics-consent';               /* 'yes' | 'no' */
  var live = /^(www\.)?serh\.io$/.test(location.hostname);

  var bar = document.getElementById('consent');
  var settings = document.getElementById('cookie-settings');
  var loaded = false;

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* asked again next visit */ } }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    window['ga-disable-' + ID] = false;
    if (loaded || !live) return;               /* no data from local or staging copies */
    loaded = true;
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  function stop() {
    window['ga-disable-' + ID] = true;
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      ['', '; domain=.serh.io'].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function choose(v) {
    save(v);
    if (v === 'yes') start(); else stop();
    bar.hidden = true;
  }

  var choice = saved();
  if (choice === 'yes') start();

  if (bar) {
    bar.querySelector('[data-consent="yes"]').addEventListener('click', function () { choose('yes'); });
    bar.querySelector('[data-consent="no"]').addEventListener('click', function () { choose('no'); });
    if (!choice) bar.hidden = false;
  }
  if (bar && settings) {
    settings.hidden = false;
    settings.addEventListener('click', function () {
      bar.hidden = false;
      bar.querySelector('button').focus();
    });
  }

  /* The clicks that matter: call bookings and emails. Other outbound links
     are measured by GA4 itself (enhanced measurement). */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !loaded) return;
    var where = a.closest('.close') ? 'closing' : a.closest('.bar') ? 'top bar' : a.closest('.top') ? 'opening' : 'page';
    if (a.hostname === 'calendly.com') gtag('event', 'book_call_click', { link_location: where });
    else if (a.protocol === 'mailto:') gtag('event', 'email_click', { link_location: where });
  });
})();
