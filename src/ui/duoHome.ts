import './duoHome.css'

/** Les deux maillots reprennent les couleurs des curseurs de chaque camp. */
export function mountDuoHome(button:HTMLButtonElement){
  button.setAttribute('aria-haspopup','dialog')
  const shirt='<path d="M7 3 12 1Q16 6 20 1L25 3 31 10 26 14 24 12V27H8V12L6 14 1 10Z"/>'
  button.innerHTML=`<svg aria-hidden="true" viewBox="0 0 50 36">
    <g transform="translate(18 1) rotate(10 16 14)" fill="#61efff">
      ${shirt}<path d="M13 12a3 3 0 0 1 6 0c0 3-6 4-6 8h6" fill="none"/>
    </g>
    <g transform="translate(0 6) rotate(-9 16 14)" fill="#ffdc48">
      ${shirt}<path d="m13 12 4-3v11" fill="none"/>
    </g>
  </svg><span></span>`
  document.getElementById('cup')!.before(button)
}
