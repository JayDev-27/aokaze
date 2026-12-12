export function setToggle(button, on) {
  button.setAttribute('aria-checked', String(on))
  button.querySelector('span').textContent = on ? 'On' : 'Off'
}

export function pauseMenu() {
  const menu = document.querySelector('#menu')
  // Reuse the already loaded poster, including in the self-contained build.
  menu
    .querySelector('.banner')
    .style.setProperty('--palace', 'url("' + document.querySelector('#loading video').poster + '")')
  const tabs = menu.querySelectorAll('nav button')
  function select(tab) {
    for (const item of tabs) {
      item.setAttribute('aria-pressed', String(item === tab))
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== tab
    }
    menu.querySelector('h1').textContent = tab.textContent.trim()
    menu.querySelector('#displayHint').hidden = true
    menu.querySelector('#restart').textContent = 'Restart adventure'
  }
  for (const tab of tabs) tab.onclick = () => select(tab)
  return () => select(tabs[0])
}
