(() => {
  const select = (s) => document.querySelector(s);
  const birthdate = select('.identity time');
  if (birthdate) {
    const [year, month, day] = birthdate.dateTime.split('-').map(Number);
    const age = select('#age');
    let midnightTimer;

    function updateAge() {
      const now = new Date(Date.now() + 9 * 60 * 60 * 1000); // KST (UTC+9)
      const currentYear = now.getUTCFullYear();
      const birthday = Date.UTC(currentYear, month - 1, day);
      const years = currentYear - year - (now.getTime() < birthday ? 1 : 0);
      age.textContent = `(만 ${years}세)`;

      const midnight = Date.UTC(currentYear, now.getUTCMonth(), now.getUTCDate() + 1);
      clearTimeout(midnightTimer);
      midnightTimer = setTimeout(updateAge, midnight - now.getTime());
    }

    updateAge();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) updateAge();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) updateAge();
    });
  }

  const filters = [...document.querySelectorAll('[data-field]')];
  const query = select('#query');
  const normalized = (s) => s.normalize('NFKC').toLowerCase().replace(/[\s._·–-]+/g, '');
  const descriptions = new Map(Array.from(document.querySelectorAll('.feature'), feature => [
    feature.querySelector('h3').textContent, feature.querySelector('.story').textContent,
  ]));
  const records = Array.from(document.querySelectorAll('.project-rows li'), item => {
    const name = item.querySelector('strong').textContent;
    const field = item.dataset.category;
    const summary = item.querySelector('.summary').textContent;
    const words = normalized([name, summary, field, descriptions.get(name)].join(' '));
    return { item, field, words };
  });
  let category = '전체';
  function filter(nextField) {
    category=nextField;
    const needle=normalized(query.value);
    let visible=0;
    filters.forEach(el => el.setAttribute('aria-pressed',String(el.dataset.field===category)));
    for (const {item,field,words} of records) {
      item.hidden = (field!==category && category!=='전체') || !words.includes(needle);
      if(!item.hidden)visible++;
    }
    select('#count').textContent=visible;
    select('#empty').hidden=visible!==0;
    select('#result').textContent=category+' 분야에서 프로젝트 '+visible+'개를 찾았습니다.';
  }
  filters.forEach(el => el.addEventListener('click',()=>filter(el.dataset.field)));
  query.addEventListener('input',()=>filter(category));
  select('#clear').addEventListener('click',()=>{
    query.value='';
    filter('전체');
    query.focus({preventScroll:true});
  });
  select('.jump').addEventListener('click',()=>{
    query.value='';
    filter('전체');
  });
  window.addEventListener('pageshow',()=>filter(category));
  let timer;
  const button=select('#copy'),status=select('#copy-status'),address=select('#address');
  button.addEventListener('click', async () => {
    const email=address.textContent;
    let copied=false;
    try {
      await navigator.clipboard.writeText(email);
      copied=true;
    } catch {
      const range=document.createRange();
      const selection=window.getSelection();
      range.selectNodeContents(address);
      selection.removeAllRanges();
      selection.addRange(range);
      try{copied=document.execCommand('copy')}catch{}
      if(copied)selection.removeAllRanges();
    }
    clearTimeout(timer);
    status.textContent=copied?'이메일 주소를 복사했습니다.':'선택된 주소를 직접 복사해 주세요.';
    button.classList.toggle('copied',copied);
    timer=setTimeout(()=>{
      status.textContent='';
      button.classList.remove('copied');
    },3200);
  });
})();

