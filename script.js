const toggle = document.querySelector('.theme-toggle');
toggle.addEventListener('click', () => {
  const light = document.body.classList.toggle('light');
  document.documentElement.style.setProperty('--bg', light ? '#fdfcfc' : '#201d1d');
  document.documentElement.style.setProperty('--text', light ? '#201d1d' : '#fdfcfc');
  document.documentElement.style.setProperty('--dim', light ? '#6d6868' : '#aaa6a6');
  document.documentElement.style.setProperty('--line', light ? '#201d1d' : '#fdfcfc');
  toggle.textContent = light ? '[dark]' : '[light]';
});
