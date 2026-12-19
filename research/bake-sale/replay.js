// This script runs only in the separately exported comparison copy, after the calculator loads.
// Keep trial entries out of the calculator's saved plan.
Object.defineProperty(window,'localStorage',{value:null})
addEventListener('DOMContentLoaded', () => {
  const example = new URLSearchParams(location.search)
  const input = (selector,value) => {
    const el = document.querySelector(selector)
    el.value = value
    el.dispatchEvent(new Event('input',{bubbles:true}))
  }
  document.getElementById('reset').click()
  const cut = [...document.querySelectorAll('#cuts button')].find(el => el.textContent === '20')
  cut.click()
  document.getElementById('setGoal').click()
  document.getElementById('raise').click()
  input('#quickCost',8)
  input('#goalAmount',30)
  document.getElementById('edit').click()
  input('[data-field=each]', example.get('price'))
  document.getElementById('finish').click()
  input('#sell',example.get('sold'))
  window.scrollTo(0,0)
})
