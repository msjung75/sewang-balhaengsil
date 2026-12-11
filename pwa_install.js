/* Installation is available before login. No credentials or content are read here. */
(() => {
  'use strict';
  const element = id => document.getElementById(id);
  const button = element('pwaInstallButton');
  const guide = element('pwaInstallGuide');
  const title = element('pwaInstallTitle');
  const description = element('pwaInstallDescription');
  const status = element('pwaInstallStatus');
  const instructions = element('pwaInstallInstructions');
  if (!button || !guide) return;
  const agent = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/i.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(agent);
  const samsung = /SamsungBrowser/i.test(agent);
  const embedded = /KAKAOTALK|NAVER\(|DaumApps|Instagram|FBAN|FBAV|Line\/|Telegram/i.test(agent);
  const standalone = window.matchMedia('(display-mode: standalone)');
  let deferredPrompt = null;
  let installObserved = false;
  let busy = false;
  const section = element('pwaInstall');
  const LATER_KEY = 'sw-install-later', LATER_DAYS = 14;
  const laterUntil = () => { try { return Number(localStorage.getItem(LATER_KEY)) || 0; } catch (_) { return 0; } };
  if (section && guide.parentNode) {
    const later = document.createElement('button');
    later.type = 'button'; later.className = 'pwa-install-later'; later.id = 'pwaInstallLater';
    later.textContent = `나중에 (${LATER_DAYS}일 동안 숨기기)`;
    later.addEventListener('click', () => {
      try { localStorage.setItem(LATER_KEY, String(Date.now() + LATER_DAYS * 86400000)); } catch (_) {}
      render();
    });
    guide.parentNode.appendChild(later);
  }

  function platformInstructions() {
    if (ios) {
      return '<ol><li>이 주소를 <b>Safari</b>에서 여세요. 다른 앱 안이라면 메뉴에서 Safari로 열기를 선택하세요.</li><li><b>공유</b> 버튼(네모 위로 올라가는 화살표)을 누르세요.</li><li><b>홈 화면에 추가</b>를 선택하고 <b>추가</b>를 누르세요.</li><li>홈 화면의 <b>세왕 발행실</b> 아이콘을 열어 로그인하세요.</li></ol>';
    }
    if (android) {
      return '<ol>' + (embedded ? '<li>현재 앱 메뉴에서 <b>외부 브라우저로 열기</b>를 눌러 Chrome 또는 삼성 인터넷으로 여세요.</li>' : '') +
        '<li>' + (samsung ? '<b>삼성 인터넷</b>의 메뉴(☰)' : '<b>Chrome</b>의 메뉴(⋮)') + '를 누르세요.</li>' +
        '<li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 선택하세요.' + (samsung ? ' 메뉴가 다르면 <b>페이지 추가 → 홈 화면</b>을 확인하세요.' : ' 이어서 설치 항목이 나오면 선택하세요.') + '</li>' +
        '<li>설치를 확인한 뒤 홈 화면의 <b>세왕 발행실</b> 아이콘을 여세요.</li></ol>';
    }
    return '<ol><li>휴대폰에서 이 주소를 여세요.</li><li><b>안드로이드</b>: Chrome 또는 삼성 인터넷 메뉴에서 <b>앱 설치 / 홈 화면에 추가</b>를 선택하세요.</li><li><b>아이폰</b>: Safari의 <b>공유 → 홈 화면에 추가 → 추가</b>를 선택하세요.</li></ol>';
  }

  function render() {
    const installed = standalone.matches || navigator.standalone === true;
    document.body.dataset.appInstalled = String(installed);
    if (section) section.hidden = installed || (!installObserved && laterUntil() > Date.now());
    instructions.innerHTML = platformInstructions();
    button.disabled = busy;
    button.hidden = installed || installObserved;
    title.textContent = installed ? '설치된 앱으로 사용 중' : installObserved ? '홈 화면에 설치했습니다' : '세왕 발행실을 홈 화면에';
    description.textContent = installed ? '세왕 발행실 · 기존 비밀번호로 이용합니다.' : installObserved ? '홈 화면의 세왕 발행실 아이콘을 열어 주세요.' : '앱 아이콘으로 후보와 미리보기를 바로 확인하세요.';
    button.textContent = deferredPrompt ? '앱 설치' : ios ? '아이폰 설치 방법' : android ? '휴대폰에 설치' : '설치 방법';
    if (installed) {
      status.textContent = '홈 화면에서 실행한 앱입니다.';
      guide.open = false;
    }
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    render();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installObserved = true;
    status.textContent = '설치가 완료됐습니다. 홈 화면에서 세왕 발행실을 열어 주세요.';
    render();
  });
  const changed = () => render();
  if (standalone.addEventListener) standalone.addEventListener('change', changed);
  else if (standalone.addListener) standalone.addListener(changed);
  window.addEventListener('pageshow', changed);

  button.addEventListener('click', async () => {
    if (busy) return;
    if (!deferredPrompt) {
      guide.open = true;
      status.textContent = ios ? '아래 Safari 설치 순서대로 진행해 주세요.' : '설치 창이 나오지 않으면 아래 브라우저 메뉴를 이용해 주세요.';
      guide.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null; // A browser prompt can only be used once.
    busy = true;
    render();
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') {
        status.textContent = '설치를 요청했습니다. 휴대폰의 설치 확인을 마쳐 주세요.';
      } else {
        guide.open = true;
        status.textContent = '나중에 브라우저 메뉴에서 다시 설치할 수 있습니다.';
      }
    } catch (_) {
      guide.open = true;
      status.textContent = '아래 브라우저 메뉴로 설치해 주세요.';
    } finally {
      busy = false;
      render();
    }
  });
  render();
})();
